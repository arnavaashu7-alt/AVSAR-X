import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { commissionSettingSchema } from "@/lib/validators";
import { writeAdminAction, writeAuditLog } from "@/lib/audit";

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = commissionSettingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Commission must be between 5% and 8%" }, { status: 400 });
  }

  const prev = await prisma.platformSetting.findUnique({ where: { key: "commission_rate_pct" } });
  const nextVal = String(Math.round(parsed.data.commissionRatePct * 100) / 100);

  const setting = await prisma.platformSetting.upsert({
    where: { key: "commission_rate_pct" },
    update: { value: nextVal, updatedById: auth.user.id },
    create: { key: "commission_rate_pct", value: nextVal, updatedById: auth.user.id },
  });

  await writeAdminAction({
    actorId: auth.user.id,
    actionType: "COMMISSION_RATE_UPDATE",
    targetType: "PlatformSetting",
    targetId: "commission_rate_pct",
    reason: parsed.data.reason,
    before: { commissionRatePct: prev?.value ?? "6.5" },
    after: { commissionRatePct: nextVal },
  });

  await writeAuditLog({
    actorId: auth.user.id,
    actorRole: auth.user.role,
    action: "COMMISSION_UPDATED",
    resource: "PlatformSetting",
    resourceId: "commission_rate_pct",
    details: { value: nextVal, reason: parsed.data.reason },
  });

  return NextResponse.json({ setting });
}
