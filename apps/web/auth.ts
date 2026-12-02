import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { redirect } from "next/navigation";
import { resolve } from "node:path";
import { upsertUser } from "@studio/core";

process.env.SKILLS_DIR ??= resolve(process.cwd(), "../../skills");

// Google sign-in. Later, add the youtube.upload scope here to publish from the app
// (that scope needs Google's app verification before other people can use it).
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  callbacks: {
    async signIn({ user }) {
      if (!user.email) return false;
      await upsertUser(user.email, user.name);
      return true;
    },
  },
});

/** The signed-in creator's row, or a redirect to sign-in. */
export async function requireUser() {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) redirect("/signin");
  return upsertUser(email, session.user?.name);
}
