import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { adminPostEditSchema } from "@/lib/validators";
import { notifyUser, writeAdminAction, writeAuditLog } from "@/lib/audit";

/**
 * SUPERADMIN ONLY (arnavaashu7@gmail.com)
 * Can overall edit/override any product or campaign post across any account,
 * with full before/after audit trail and customer-visible change disclosure.
 */
export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin();
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = adminPostEditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid edit payload" }, { status: 400 });
  }

  const existing = await prisma.product.findUnique({
    where: { id },
    include: { campaign: true, founder: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Product post not found" }, { status: 404 });
  }

  const d = parsed.data;
  const before = {
    title: existing.title,
    tagline: existing.tagline,
    description: existing.description,
    category: existing.category,
    estimatedDelivery: existing.estimatedDelivery,
    status: existing.status,
    priceInr: existing.campaign?.priceInr,
    minBookingTarget: existing.campaign?.minBookingTarget,
    campaignStatus: existing.campaign?.status,
    isFeatured: existing.campaign?.isFeatured,
  };

  let changeLog: Array<{ at: string; actor: string; reason: string }> = [];
  if (existing.campaign) {
    try {
      changeLog = JSON.parse(existing.campaign.changeLogJson);
    } catch {}
    changeLog.push({
      at: new Date().toISOString(),
      actor: auth.user.email,
      reason: d.reason,
    });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const product = await tx.product.update({
      where: { id: existing.id },
      data: {
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.tagline !== undefined ? { tagline: d.tagline } : {}),
        ...(d.description !== undefined ? { description: d.description } : {}),
        ...(d.category !== undefined ? { category: d.category } : {}),
        ...(d.estimatedDelivery !== undefined ? { estimatedDelivery: d.estimatedDelivery } : {}),
        ...(d.productStatus !== undefined ? { status: d.productStatus } : {}),
        adminEditNote: `Updated by Superadmin (${new Date().toISOString().slice(0, 10)}): ${d.reason}`,
      },
    });

    let campaign = existing.campaign;
    if (existing.campaign) {
      campaign = await tx.campaign.update({
        where: { id: existing.campaign.id },
        data: {
          ...(d.priceInr !== undefined ? { priceInr: d.priceInr } : {}),
          ...(d.minBookingTarget !== undefined ? { minBookingTarget: d.minBookingTarget } : {}),
          ...(d.campaignStatus !== undefined ? { status: d.campaignStatus } : {}),
          ...(d.isFeatured !== undefined ? { isFeatured: d.isFeatured } : {}),
          changeLogJson: JSON.stringify(changeLog),
        },
      });
    }

    return { product, campaign };
  });

  await writeAdminAction({
    actorId: auth.user.id,
    actionType: "SUPERADMIN_POST_OVERRIDE_EDIT",
    targetType: "Product",
    targetId: existing.id,
    reason: d.reason,
    before,
    after: d,
  });

  await writeAuditLog({
    actorId: auth.user.id,
    actorRole: auth.user.role,
    action: "POST_EDITED_BY_SUPERADMIN",
    resource: "Product",
    resourceId: existing.id,
    details: { reason: d.reason, changedFields: Object.keys(d).filter((k) => k !== "reason") },
  });

  await notifyUser({
    userId: existing.founder.userId,
    title: `Listing Updated by Superadmin: ${updated.product.title}`,
    message: `Reason: ${d.reason}`,
    type: "INFO",
    link: `/products/${existing.slug}`,
  });

  return NextResponse.json(updated);
}
