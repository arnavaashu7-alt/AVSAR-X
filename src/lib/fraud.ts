import { prisma } from "./prisma";

/**
 * Rule-based fraud signal logger.
 * IMPORTANT: Never automatically bans or accuses users. Always routes flags
 * into the Admin Fraud Review queue for documented human review.
 */
export async function flagPotentialFraud(params: {
  entityType: "USER" | "FOUNDER" | "BOOKING" | "PAYMENT" | "REVIEW" | "PRODUCT" | "CAMPAIGN";
  entityId: string;
  ruleCode: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  summary: string;
}) {
  try {
    const existing = await prisma.fraudAlert.findFirst({
      where: {
        entityType: params.entityType,
        entityId: params.entityId,
        ruleCode: params.ruleCode,
        status: { in: ["OPEN", "UNDER_REVIEW"] },
      },
    });
    if (existing) return existing;

    return await prisma.fraudAlert.create({
      data: {
        entityType: params.entityType,
        entityId: params.entityId,
        ruleCode: params.ruleCode,
        severity: params.severity,
        summary: params.summary,
        status: "OPEN",
      },
    });
  } catch (err) {
    console.error("Fraud alert check error:", err);
    return null;
  }
}

export async function inspectBookingVelocity(userId: string, campaignId: string) {
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
  const recentCount = await prisma.booking.count({
    where: {
      userId,
      campaignId,
      createdAt: { gte: tenMinutesAgo },
    },
  });

  if (recentCount >= 3) {
    await flagPotentialFraud({
      entityType: "BOOKING",
      entityId: `${userId}:${campaignId}`,
      ruleCode: "HIGH_BOOKING_VELOCITY",
      severity: "MEDIUM",
      summary: `${recentCount} booking attempts on campaign ${campaignId} by the same account within 10 minutes. Queue for human review.`,
    });
  }
}

export async function inspectSelfBooking(userId: string, campaignId: string) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: { product: { include: { founder: true } } },
  });
  if (campaign && campaign.product.founder.userId === userId) {
    await flagPotentialFraud({
      entityType: "CAMPAIGN",
      entityId: campaignId,
      ruleCode: "FOUNDER_SELF_BOOKING_ATTEMPT",
      severity: "HIGH",
      summary: `Founder account ${userId} attempted to pre-book their own campaign ${campaignId} (possible artificial booking generation).`,
    });
    return true;
  }
  return false;
}
