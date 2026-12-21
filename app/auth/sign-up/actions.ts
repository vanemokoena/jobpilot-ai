"use server";
import { auth } from "@/lib/auth/server";
import { redirect } from "next/navigation";

export async function signUpWithEmail(_prev: { error: string } | null, formData: FormData) {
  if (!formData.get("email") || !formData.get("password")) return { error: "Enter your email and password." };
  const { error } = await auth.signUp.email({ email: String(formData.get("email")), name: String(formData.get("name")), password: String(formData.get("password")) });
  if (error) return { error: error.message || "Something went wrong. Try again." };
  redirect("/");
}
