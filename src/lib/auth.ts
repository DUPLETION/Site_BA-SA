import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE = "lms_session";
export const DEFAULT_USER_EMAIL = "student@local.dev";

/**
 * Single-user friendly auth helper.
 * - SINGLE_USER_MODE=true (default for this project): always resolve/create the default local user.
 * - Otherwise: read a simple session cookie containing the userId.
 *
 * This keeps the DB simple (SQLite) and avoids OAuth complexity while still
 * allowing a real login form when single-user mode is disabled.
 */
export async function getCurrentUser() {
  const singleUser = process.env.SINGLE_USER_MODE !== "false";

  if (singleUser) {
    return getOrCreateDefaultUser();
  }

  const cookieStore = await cookies();
  const userId = cookieStore.get(SESSION_COOKIE)?.value;
  if (!userId) return null;

  return prisma.user.findUnique({ where: { id: userId } });
}

export async function getOrCreateDefaultUser() {
  const existing = await prisma.user.findUnique({
    where: { email: DEFAULT_USER_EMAIL },
  });
  if (existing) return existing;

  const passwordHash = await bcrypt.hash("student123", 10);
  return prisma.user.create({
    data: {
      email: DEFAULT_USER_EMAIL,
      name: "Студент",
      passwordHash,
    },
  });
}

export async function verifyPassword(password: string, passwordHash: string | null) {
  if (!passwordHash) return false;
  return bcrypt.compare(password, passwordHash);
}

export function isSingleUserMode() {
  return process.env.SINGLE_USER_MODE !== "false";
}
