import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { getSuperAdminEmail } from "@/lib/constants";
import { notifyUser, writeAdminAction, writeAuditLog } from "@/lib/audit";

/**
 * SUPERADMIN ONLY (arnavaashu7@gmail.com)
 * Promotes or demotes accounts to/from ADMIN role.
 */
export async function PATCH(req: Request) {
  const auth = await requireSuperAdmin();
  if ("error" in auth) return auth.error;

  let body: { userId?: string; newRole?: string; reason?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.userId || !body.newRole || !["CUSTOMER", "FOUNDER", "ADMIN"].includes(body.newRole)) {
    return NextResponse.json(
      { error: "Valid userId and newRole (CUSTOMER | FOUNDER | ADMIN) are required." },
      { status: 400 }
    );
  }

  const reason = (body.reason || "").trim();
  if (reason.length < 5) {
    return NextResponse.json({ error: "Provide a documented reason (min 5 chars) for role changes." }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id: body.userId } });
  if (!target) {
    return NextResponse.json({ error: "Target user not found" }, { status: 404 });
  }

  if (target.email.toLowerCase() === getSuperAdminEmail()) {
    return NextResponse.json(
      { error: "Primary Superadmin account role cannot be downgraded." },
      { status: 403 }
    );
  }

  const updated = await prisma.user.update({
    where: { id: target.id },
    data: {
      role: body.newRole,
      mfaEnabled: body.newRole === "ADMIN" ? true : target.mfaEnabled,
    },
    select: { id: true, name: true, email: true, role: true, status: true },
  });

  await writeAdminAction({
    actorId: auth.user.id,
    actionType: "SUPERADMIN_ROLE_CHANGE",
    targetType: "User",
    targetId: target.id,
    reason,
    before: { role: target.role },
    after: { role: body.newRole },
  });

  await writeAuditLog({
    actorId: auth.user.id,
    actorRole: auth.user.role,
    action: "ROLE_UPDATED_BY_SUPERADMIN",
    resource: "User",
    resourceId: target.id,
    details: { email: target.email, from: target.role, to: body.newRole, reason },
  });

  await notifyUser({
    userId: target.id,
    title: `Account Role Updated to ${body.newRole}`,
    message: `Updated by Superadmin. Reason: ${reason}`,
    type: "INFO",
    link: body.newRole === "ADMIN" ? "/admin" : "/dashboard",
  });

  return NextResponse.json({ user: updated });
}
