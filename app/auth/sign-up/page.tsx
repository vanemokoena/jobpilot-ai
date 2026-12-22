"use client";
import { useActionState } from "react";
import { signUpWithEmail } from "./actions";
import { AuthShell } from "@/components/AuthShell";
import { Field, PasswordField } from "@/components/Fields";

export default function Page() {
  const [state, action, pending] = useActionState(signUpWithEmail, null);
  return (
    <AuthShell>
      <form action={action} className="authcard">
        <div><h1>Create your account</h1><p className="muted">It takes a minute. Your details stay private to you.</p></div>
        <Field label="Full name" icon="user" name="name" required autoComplete="name" placeholder="Your name" />
        <Field label="Email" icon="mail" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
        <PasswordField autoComplete="new-password" />
        {state?.error && <p className="err" role="alert">{state.error}</p>}
        <button className="btn big" disabled={pending}>{pending ? "Please wait…" : "Create account"}</button>
        <p className="muted">Already registered? <a href="/auth/sign-in">Sign in</a> · <a href="/">Back to dashboard</a></p>
      </form>
    </AuthShell>
  );
}
