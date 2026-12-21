"use client";
import { useActionState } from "react";
import { signUpWithEmail } from "./actions";

export default function Page() {
  const [state, action, pending] = useActionState(signUpWithEmail, null);
  return (
    <main className="authpage">
      <form action={action} className="card authcard">
        <h1>Create account</h1>
        <label htmlFor="name">Name</label><input id="name" name="name" required autoComplete="name" />
        <label htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="email" />
        <label htmlFor="password">Password</label><input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
        {state?.error && <p className="err" role="alert">{state.error}</p>}
        <button className="btn" disabled={pending}>{pending ? "Please wait…" : "Create account"}</button>
        <p className="muted"><a href="/auth/sign-in">I already have an account</a> · <a href="/">Back to dashboard</a></p>
      </form>
    </main>
  );
}
