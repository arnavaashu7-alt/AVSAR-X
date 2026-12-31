import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validators";
import { verifyPassword } from "@/lib/crypto";
import { attachSessionCookie, createSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { writeAuditLog } from "@/lib/audit";
import { getSuperAdminEmail } from "@/lib/constants";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`login:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many login attempts. Please wait a minute." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    await writeAuditLog({
      actorRole: "ANONYMOUS",
      action: "LOGIN_FAILED",
      resource: "User",
      ipAddress: ip,
      details: { email },
    });
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  if (user.status === "SUSPENDED") {
    return NextResponse.json(
      { error: "This account is suspended. Contact grievance redressal for review." },
      { status: 403 }
    );
  }

  const effectiveRole = email === getSuperAdminEmail() ? "SUPERADMIN" : user.role;
  if (effectiveRole !== user.role) {
    await prisma.user.update({ where: { id: user.id }, data: { role: "SUPERADMIN" } });
  }

  const { token, expiresAt } = await createSession(user.id, {
    userAgent: req.headers.get("user-agent"),
    ipAddress: ip,
    mfaVerified: false,
  });

  await writeAuditLog({
    actorId: user.id,
    actorRole: effectiveRole,
    action: "LOGIN_SUCCESS",
    resource: "Session",
    ipAddress: ip,
  });

  const safeUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: effectiveRole,
    status: user.status,
    mfaEnabled: user.mfaEnabled,
    locale: user.locale,
    avatarColor: user.avatarColor,
    mfaVerified: false,
  };

  const res = NextResponse.json({ user: safeUser });
  attachSessionCookie(res, token, expiresAt);
  return res;
}
