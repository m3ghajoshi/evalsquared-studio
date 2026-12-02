import { signIn } from "@/auth";

export default function SignIn() {
  return (
    <main className="signin">
      <h1>EvalSquared Studio</h1>
      <p className="muted">Write, record, animate and ship, with your own skills.</p>
      <form
        action={async () => {
          "use server";
          await signIn("google", { redirectTo: "/" });
        }}
      >
        <button className="btn">Continue with Google</button>
      </form>
    </main>
  );
}
