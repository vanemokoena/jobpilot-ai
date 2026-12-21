import { createNeonAuth } from "@neon/auth/next/server";

export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
});

export async function currentUser() {
  const { data } = await auth.getSession();
  const u = data?.user;
  return u ? { id: String(u.id), name: String(u.name ?? ""), email: String(u.email ?? "") } : null;
}
