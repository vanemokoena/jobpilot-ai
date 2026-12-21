import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth/server";
import { db } from "@/lib/db";

export const STATUSES = ["Documents prepared", "Applied", "Assessment", "Interview", "Offer", "Rejected", "Withdrawn"];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { id } = await params;
  const status = (await req.json().catch(() => null))?.status;
  if (!STATUSES.includes(status) || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  await db()`update pilot_applications set status = ${status}, updated_at = now() where id = ${id} and user_id = ${user.id}`;
  return NextResponse.json({ ok: true });
}
