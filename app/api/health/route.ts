import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export function GET() {
  return NextResponse.json({
    status: "ok",
    intakeConfigured: Boolean(process.env.INTAKE_API_URL && process.env.INTAKE_API_KEY),
    time: new Date().toISOString(),
  });
}
