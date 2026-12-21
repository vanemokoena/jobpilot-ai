"use server";
import { auth } from "@/lib/auth/server";
import { redirect } from "next/navigation";

export async function signInWithEmail(_prev: { error: string } | null, formData: FormData) {
  if (!formData.get("email") || !formData.get("password")) return { error: "Enter your email and password." };
  const { error } = await auth.signIn.email({ email: String(formData.get("email")), password: String(formData.get("password")) });
  if (error) return { error: error.message || "Something went wrong. Try again." };
  redirect("/");
}
