import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import { generateSecureToken, hashToken } from "./crypto";
import { getSuperAdminEmail, isAdminRole, isSuperAdminRole } from "./constants";

export const SESSION_COOKIE_NAME = "avsarx_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: string;
  status: string;
  mfaEnabled: boolean;
  locale: string;
  avatarColor: string;
  mfaVerified: boolean;
  sessionId: string;
};

export async function createSession(
  userId: string,
  opts?: { userAgent?: string | null; ipAddress?: string | null; mfaVerified?: boolean }
): Promise<{ token: string; expiresAt: Date }> {
  const token = generateSecureToken(32);
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      mfaVerified: opts?.mfaVerified ?? false,
      expiresAt,
      userAgent: opts?.userAgent?.slice(0, 250) ?? null,
      ipAddress: opts?.ipAddress?.slice(0, 64) ?? null,
    },
  });

  return { token, expiresAt };
}

export function attachSessionCookie(res: NextResponse, token: string, expiresAt: Date) {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
          role: true,
          status: true,
          mfaEnabled: true,
          locale: true,
          avatarColor: true,
        },
      },
    },
  });

  if (!session || session.expiresAt <= new Date() || session.user.status === "SUSPENDED") {
    return null;
  }

  // Enforce configured superadmin email consistency server-side
  const effectiveRole =
    session.user.email.toLowerCase() === getSuperAdminEmail() ? "SUPERADMIN" : session.user.role;

  return {
    ...session.user,
    role: effectiveRole,
    mfaVerified: session.mfaVerified,
    sessionId: session.id,
  };
}

export async function requireAuth(): Promise<{ user: AuthUser } | { error: NextResponse }> {
  const user = await getSessionUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Authentication required" }, { status: 401 }) };
  }
  return { user };
}

export async function requireRole(
  allowedRoles: string[]
): Promise<{ user: AuthUser } | { error: NextResponse }> {
  const res = await requireAuth();
  if ("error" in res) return res;
  if (!allowedRoles.includes(res.user.role)) {
    return { error: NextResponse.json({ error: "Forbidden: insufficient permissions" }, { status: 403 }) };
  }
  return res;
}

export async function requireAdmin(): Promise<{ user: AuthUser } | { error: NextResponse }> {
  const res = await requireAuth();
  if ("error" in res) return res;
  if (!isAdminRole(res.user.role)) {
    return { error: NextResponse.json({ error: "Administrator access required" }, { status: 403 }) };
  }
  return res;
}

export async function requireSuperAdmin(): Promise<{ user: AuthUser } | { error: NextResponse }> {
  const res = await requireAuth();
  if ("error" in res) return res;
  if (!isSuperAdminRole(res.user.role)) {
    return { error: NextResponse.json({ error: "Superadmin privileges required" }, { status: 403 }) };
  }
  return res;
}
