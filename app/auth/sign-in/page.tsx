"use client";
import { useActionState } from "react";
import { signInWithEmail } from "./actions";

export default function Page() {
  const [state, action, pending] = useActionState(signInWithEmail, null);
  return (
    <main className="authpage">
      <form action={action} className="card authcard">
        <h1>Sign in</h1>
        
        <label htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="email" />
        <label htmlFor="password">Password</label><input id="password" name="password" type="password" required minLength={8} autoComplete="current-password" />
        {state?.error && <p className="err" role="alert">{state.error}</p>}
        <button className="btn" disabled={pending}>{pending ? "Please wait…" : "Sign in"}</button>
        <p className="muted"><a href="/auth/sign-up">Create an account</a> · <a href="/">Back to dashboard</a></p>
      </form>
    </main>
  );
}
