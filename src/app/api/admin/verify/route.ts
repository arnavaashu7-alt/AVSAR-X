import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { notifyUser, writeAdminAction, writeAuditLog } from "@/lib/audit";
import { BADGE_TYPES } from "@/lib/constants";

const VALID_BADGES = new Set<string>(BADGE_TYPES.map((b) => b.key));

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  let body: {
    action?: "FOUNDER_STATUS" | "BUSINESS_STATUS" | "PRODUCT_STATUS" | "BADGE_TOGGLE" | "USER_STATUS";
    targetId?: string;
    status?: string;
    badgeType?: string;
    reason?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const reason = (body.reason || "").trim();
  if (reason.length < 5) {
    return NextResponse.json({ error: "A documented reason (min 5 chars) is required for every admin action." }, { status: 400 });
  }

  if (!body.targetId || !body.action) {
    return NextResponse.json({ error: "action and targetId are required" }, { status: 400 });
  }

  if (body.action === "FOUNDER_STATUS") {
    const allowed = ["VERIFIED", "REJECTED", "SUSPENDED", "UNDER_REVIEW"];
    if (!body.status || !allowed.includes(body.status)) {
      return NextResponse.json({ error: "Invalid founder status" }, { status: 400 });
    }
    const fp = await prisma.founderProfile.findUnique({ where: { id: body.targetId } });
    if (!fp) return NextResponse.json({ error: "Founder profile not found" }, { status: 404 });

    const updated = await prisma.founderProfile.update({
      where: { id: fp.id },
      data: {
        overallStatus: body.status,
        identityStatus: body.status === "VERIFIED" ? "APPROVED" : body.status === "REJECTED" ? "REJECTED" : fp.identityStatus,
        reviewerNotes: reason,
        verifiedAt: body.status === "VERIFIED" ? new Date() : null,
      },
    });

    await writeAdminAction({
      actorId: auth.user.id,
      actionType: "FOUNDER_STATUS_CHANGE",
      targetType: "FounderProfile",
      targetId: fp.id,
      reason,
      before: { overallStatus: fp.overallStatus },
      after: { overallStatus: body.status },
    });
    await writeAuditLog({
      actorId: auth.user.id,
      actorRole: auth.user.role,
      action: "FOUNDER_VERIFICATION_UPDATED",
      resource: "FounderProfile",
      resourceId: fp.id,
      details: { status: body.status, reason },
    });
    await notifyUser({
      userId: fp.userId,
      title: `Founder KYC Status: ${body.status}`,
      message: `Review note: ${reason}`,
      type: body.status === "VERIFIED" ? "SUCCESS" : "WARNING",
      link: "/founder",
    });

    return NextResponse.json({ founder: updated });
  }

  if (body.action === "BUSINESS_STATUS") {
    const allowed = ["APPROVED", "REJECTED", "PENDING"];
    if (!body.status || !allowed.includes(body.status)) {
      return NextResponse.json({ error: "Invalid business status" }, { status: 400 });
    }
    const biz = await prisma.business.findUnique({ where: { id: body.targetId }, include: { founder: true } });
    if (!biz) return NextResponse.json({ error: "Business not found" }, { status: 404 });

    const updated = await prisma.business.update({
      where: { id: biz.id },
      data: {
        verificationStatus: body.status,
        reviewerNotes: reason,
        verifiedAt: body.status === "APPROVED" ? new Date() : null,
      },
    });

    await writeAdminAction({
      actorId: auth.user.id,
      actionType: "BUSINESS_STATUS_CHANGE",
      targetType: "Business",
      targetId: biz.id,
      reason,
      before: { verificationStatus: biz.verificationStatus },
      after: { verificationStatus: body.status },
    });
    return NextResponse.json({ business: updated });
  }

  if (body.action === "PRODUCT_STATUS") {
    const allowed = ["APPROVED", "REJECTED", "SUSPENDED", "UNDER_VERIFICATION"];
    if (!body.status || !allowed.includes(body.status)) {
      return NextResponse.json({ error: "Invalid product status" }, { status: 400 });
    }
    const product = await prisma.product.findUnique({
      where: { id: body.targetId },
      include: { campaign: true, founder: true },
    });
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    const nextCampaignStatus =
      body.status === "APPROVED"
        ? "LIVE"
        : body.status === "SUSPENDED"
        ? "SUSPENDED"
        : body.status === "REJECTED"
        ? "CANCELLED"
        : "UNDER_VERIFICATION";

    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.product.update({
        where: { id: product.id },
        data: { status: body.status },
      });
      if (product.campaign) {
        await tx.campaign.update({
          where: { id: product.campaign.id },
          data: {
            status: nextCampaignStatus,
            termsLockedAt: nextCampaignStatus === "LIVE" ? new Date() : product.campaign.termsLockedAt,
          },
        });
      }
      return p;
    });

    await writeAdminAction({
      actorId: auth.user.id,
      actionType: "PRODUCT_APPROVAL_DECISION",
      targetType: "Product",
      targetId: product.id,
      reason,
      before: { productStatus: product.status, campaignStatus: product.campaign?.status },
      after: { productStatus: body.status, campaignStatus: nextCampaignStatus },
    });
    await notifyUser({
      userId: product.founder.userId,
      title: `Product ${body.status}: ${product.title}`,
      message: `Campaign moved to ${nextCampaignStatus}. Reviewer note: ${reason}`,
      type: body.status === "APPROVED" ? "SUCCESS" : "WARNING",
      link: `/products/${product.slug}`,
    });

    return NextResponse.json({ product: updated });
  }

  if (body.action === "BADGE_TOGGLE") {
    if (!body.badgeType || !VALID_BADGES.has(body.badgeType)) {
      return NextResponse.json({ error: "Invalid verification badge type" }, { status: 400 });
    }
    const nextStatus = body.status === "REVOKED" || body.status === "REJECTED" ? body.status : "APPROVED";

    const existing = await prisma.verificationRecord.findFirst({
      where: { targetId: body.targetId, badgeType: body.badgeType },
    });

    const record = existing
      ? await prisma.verificationRecord.update({
          where: { id: existing.id },
          data: {
            status: nextStatus,
            reason,
            reviewerId: auth.user.id,
            reviewedAt: new Date(),
          },
        })
      : await prisma.verificationRecord.create({
          data: {
            targetType:
              body.badgeType === "FOUNDER_VERIFIED"
                ? "FOUNDER"
                : body.badgeType === "BUSINESS_VERIFIED"
                ? "BUSINESS"
                : body.badgeType === "PROTOTYPE_INSPECTED"
                ? "PROTOTYPE"
                : body.badgeType === "MANUFACTURING_REVIEWED"
                ? "MANUFACTURING"
                : "DELIVERY",
            targetId: body.targetId,
            badgeType: body.badgeType,
            status: nextStatus,
            reason,
            reviewerId: auth.user.id,
            reviewedAt: new Date(),
          },
        });

    await writeAdminAction({
      actorId: auth.user.id,
      actionType: "VERIFICATION_BADGE_UPDATE",
      targetType: "VerificationRecord",
      targetId: record.id,
      reason,
      after: { targetId: body.targetId, badgeType: body.badgeType, status: nextStatus },
    });

    return NextResponse.json({ record });
  }

  if (body.action === "USER_STATUS") {
    const allowed = ["ACTIVE", "SUSPENDED"];
    if (!body.status || !allowed.includes(body.status)) {
      return NextResponse.json({ error: "Invalid user status" }, { status: 400 });
    }
    const targetUser = await prisma.user.findUnique({ where: { id: body.targetId } });
    if (!targetUser) return NextResponse.json({ error: "User not found" }, { status: 404 });
    if (targetUser.role === "SUPERADMIN") {
      return NextResponse.json({ error: "Superadmin account cannot be suspended." }, { status: 403 });
    }

    const updated = await prisma.user.update({
      where: { id: targetUser.id },
      data: { status: body.status },
      select: { id: true, email: true, status: true, role: true },
    });

    if (body.status === "SUSPENDED") {
      await prisma.session.deleteMany({ where: { userId: targetUser.id } });
    }

    await writeAdminAction({
      actorId: auth.user.id,
      actionType: "USER_STATUS_CHANGE",
      targetType: "User",
      targetId: targetUser.id,
      reason,
      before: { status: targetUser.status },
      after: { status: body.status },
    });

    return NextResponse.json({ user: updated });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
