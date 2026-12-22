"use client";
import { useState } from "react";
import { Icon } from "./Icon";

export function Field({ label, icon, ...p }: { label: string; icon: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="fld">{label}
      <span className="inp"><Icon n={icon} size={16} /><input {...p} /></span>
    </label>
  );
}

export function PasswordField({ autoComplete }: { autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <label className="fld">Password
      <span className="inp">
        <Icon n="lock" size={16} />
        <input name="password" type={show ? "text" : "password"} required minLength={8} autoComplete={autoComplete} placeholder="At least 8 characters" />
        <button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}><Icon n={show ? "eyeoff" : "eye"} size={18} /></button>
      </span>
    </label>
  );
}
