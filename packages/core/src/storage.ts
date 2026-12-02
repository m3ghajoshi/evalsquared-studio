import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/** S3-compatible storage: Cloudflare R2 in production, MinIO locally. */
function client(publicEndpoint = false) {
  return new S3Client({
    region: process.env.S3_REGION ?? "auto",
    endpoint: publicEndpoint ? process.env.S3_PUBLIC_ENDPOINT ?? process.env.S3_ENDPOINT : process.env.S3_ENDPOINT,
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "",
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
    },
  });
}
const bucket = () => process.env.S3_BUCKET ?? "studio";

export const keyFor = (episodeId: string, fileName: string) =>
  `episodes/${episodeId}/${Date.now()}-${fileName.replace(/[^\w.\-]+/g, "_")}`;

/** URL the browser PUTs a recording or file to directly. */
export async function uploadUrl(key: string, mime: string, expiresIn = 3600) {
  return getSignedUrl(client(true), new PutObjectCommand({ Bucket: bucket(), Key: key, ContentType: mime }), { expiresIn });
}

/** URL the browser (or a <video>) reads from. */
export async function downloadUrl(key: string, expiresIn = 3600) {
  return getSignedUrl(client(true), new GetObjectCommand({ Bucket: bucket(), Key: key }), { expiresIn });
}

export async function putBytes(key: string, body: Uint8Array, mime: string) {
  await client().send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body: body, ContentType: mime }));
}

export async function getBytes(key: string): Promise<Uint8Array> {
  const res = await client().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
  if (!res.Body) throw new Error(`empty object ${key}`);
  return new Uint8Array(await res.Body.transformToByteArray());
}
