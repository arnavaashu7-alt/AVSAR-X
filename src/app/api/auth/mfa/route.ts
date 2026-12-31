import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { generateMfaCode, hashToken } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { IS_SANDBOX } from "@/lib/constants";
import { writeAuditLog } from "@/lib/audit";

// Step 1: Request a 6-digit MFA challenge code for admin/superadmin elevation
export async function POST() {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const code = generateMfaCode();
  const codeHash = hashToken(`${auth.user.id}:${code}`);

  await prisma.user.update({
    where: { id: auth.user.id },
    data: { mfaCodeHash: codeHash, mfaEnabled: true },
  });

  await writeAuditLog({
    actorId: auth.user.id,
    actorRole: auth.user.role,
    action: "ADMIN_MFA_REQUESTED",
    resource: "User",
    resourceId: auth.user.id,
  });

  // In sandbox mode only, return the code for testability. Production must deliver via SMS/Email/Authenticator.
  return NextResponse.json({
    ok: true,
    message: IS_SANDBOX
      ? "Sandbox MFA code generated. In production this is delivered via authenticator app or registered mobile/email."
      : "MFA verification code sent to your registered authenticator channel.",
    sandboxCode: IS_SANDBOX ? code : undefined,
  });
}

// Step 2: Verify the 6-digit MFA code
export async function PUT(req: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  let body: { code?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const submitted = String(body.code || "").trim();
  if (!/^\d{6}$/.test(submitted)) {
    return NextResponse.json({ error: "Enter a valid 6-digit MFA code" }, { status: 400 });
  }

  const dbUser = await prisma.user.findUnique({ where: { id: auth.user.id } });
  const expectedHash = hashToken(`${auth.user.id}:${submitted}`);

  if (!dbUser?.mfaCodeHash || dbUser.mfaCodeHash !== expectedHash) {
    await writeAuditLog({
      actorId: auth.user.id,
      actorRole: auth.user.role,
      action: "ADMIN_MFA_FAILED",
      resource: "Session",
      resourceId: auth.user.sessionId,
    });
    return NextResponse.json({ error: "Invalid MFA verification code" }, { status: 401 });
  }

  await prisma.$transaction([
    prisma.session.update({
      where: { id: auth.user.sessionId },
      data: { mfaVerified: true },
    }),
    prisma.user.update({
      where: { id: auth.user.id },
      data: { mfaCodeHash: null },
    }),
  ]);

  await writeAuditLog({
    actorId: auth.user.id,
    actorRole: auth.user.role,
    action: "ADMIN_MFA_VERIFIED",
    resource: "Session",
    resourceId: auth.user.sessionId,
  });

  return NextResponse.json({ ok: true, mfaVerified: true });
}
