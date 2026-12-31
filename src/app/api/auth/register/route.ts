import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validators";
import { hashPassword } from "@/lib/crypto";
import { attachSessionCookie, createSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { writeAuditLog } from "@/lib/audit";
import { getSuperAdminEmail } from "@/lib/constants";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`register:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many registration attempts. Try again shortly." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
  }

  // Only allow SUPERADMIN bootstrap if email strictly matches configured SUPERADMIN_EMAIL
  // and account did not already exist. Normal users can only register CUSTOMER or FOUNDER.
  const assignedRole = email === getSuperAdminEmail() ? "SUPERADMIN" : parsed.data.role;
  const palette = ["#22d3ee", "#a3e635", "#f59e0b", "#38bdf8", "#34d399"];
  const avatarColor = palette[Math.floor(Math.random() * palette.length)];

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email,
      phone: parsed.data.phone || null,
      passwordHash: hashPassword(parsed.data.password),
      role: assignedRole,
      status: "ACTIVE",
      mfaEnabled: assignedRole === "SUPERADMIN",
      avatarColor,
    },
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
  });

  if (assignedRole === "FOUNDER") {
    await prisma.founderProfile.create({
      data: { userId: user.id, emailVerified: false, mobileVerified: false },
    });
  }

  const { token, expiresAt } = await createSession(user.id, {
    userAgent: req.headers.get("user-agent"),
    ipAddress: ip,
    mfaVerified: false,
  });

  await writeAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "USER_REGISTERED",
    resource: "User",
    resourceId: user.id,
    ipAddress: ip,
    details: { role: user.role },
  });

  const res = NextResponse.json({ user: { ...user, mfaVerified: false } }, { status: 201 });
  attachSessionCookie(res, token, expiresAt);
  return res;
}
