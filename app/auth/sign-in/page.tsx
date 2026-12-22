"use client";
import { useActionState } from "react";
import { signInWithEmail } from "./actions";
import { AuthShell } from "@/components/AuthShell";
import { Field, PasswordField } from "@/components/Fields";

export default function Page() {
  const [state, action, pending] = useActionState(signInWithEmail, null);
  return (
    <AuthShell>
      <form action={action} className="authcard">
        <div><h1>Welcome back</h1><p className="muted">Sign in to generate tailored CVs and cover letters.</p></div>
        
        <Field label="Email" icon="mail" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
        <PasswordField autoComplete="current-password" />
        {state?.error && <p className="err" role="alert">{state.error}</p>}
        <button className="btn big" disabled={pending}>{pending ? "Please wait…" : "Sign in"}</button>
        <p className="muted">New here? <a href="/auth/sign-up">Create an account</a> · <a href="/">Back to dashboard</a></p>
      </form>
    </AuthShell>
  );
}
