import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { DEFAULT_COMMISSION_PCT } from "@/lib/constants";

export async function GET() {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const [
    totalUsers,
    totalFounders,
    pendingFounders,
    pendingProducts,
    activeCampaigns,
    successfulCampaigns,
    failedCampaigns,
    confirmedBookingAgg,
    payments,
    refunds,
    complaints,
    fraudAlerts,
    auditLogs,
    users,
    founders,
    products,
    commissionSetting,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.founderProfile.count(),
    prisma.founderProfile.count({ where: { overallStatus: "UNDER_REVIEW" } }),
    prisma.product.count({ where: { status: "UNDER_VERIFICATION" } }),
    prisma.campaign.count({ where: { status: "LIVE" } }),
    prisma.campaign.count({ where: { status: "SUCCESSFUL" } }),
    prisma.campaign.count({ where: { status: "UNSUCCESSFUL" } }),
    prisma.booking.aggregate({
      where: { status: "CONFIRMED" },
      _sum: { totalAmountInr: true, quantity: true },
      _count: { id: true },
    }),
    prisma.payment.findMany({
      include: {
        booking: {
          select: {
            bookingCode: true,
            user: { select: { email: true, name: true } },
            campaign: { select: { product: { select: { title: true } } } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.refund.findMany({
      include: {
        booking: { select: { bookingCode: true, user: { select: { email: true } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.complaint.findMany({
      include: { author: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.fraudAlert.findMany({
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 40,
    }),
    prisma.auditLog.findMany({
      include: { actor: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        mfaEnabled: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.founderProfile.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, status: true } },
        businesses: {
          select: {
            id: true,
            legalName: true,
            entityType: true,
            panMasked: true,
            gstRequired: true,
            gstNumber: true,
            bankAccountMasked: true,
            verificationStatus: true,
            city: true,
            state: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.product.findMany({
      include: {
        campaign: true,
        founder: { include: { user: { select: { name: true, email: true } } } },
        business: { select: { legalName: true } },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.platformSetting.findUnique({ where: { key: "commission_rate_pct" } }),
  ]);

  const productIds = products.map((p) => p.id);
  const verifications = await prisma.verificationRecord.findMany({
    where: { targetId: { in: productIds } },
    select: { id: true, targetId: true, badgeType: true, status: true, reason: true },
  });

  const badgeMap = new Map<string, typeof verifications>();
  for (const v of verifications) {
    const arr = badgeMap.get(v.targetId) ?? [];
    arr.push(v);
    badgeMap.set(v.targetId, arr);
  }

  return NextResponse.json({
    metrics: {
      totalUsers,
      totalFounders,
      pendingFounders,
      pendingProducts,
      activeCampaigns,
      successfulCampaigns,
      failedCampaigns,
      confirmedBookingsCount: confirmedBookingAgg._count.id,
      confirmedUnits: confirmedBookingAgg._sum.quantity ?? 0,
      grossConfirmedInr: confirmedBookingAgg._sum.totalAmountInr ?? 0,
    },
    commissionRatePct: commissionSetting ? parseFloat(commissionSetting.value) || DEFAULT_COMMISSION_PCT : DEFAULT_COMMISSION_PCT,
    users,
    founders,
    products: products.map((p) => ({
      ...p,
      badges: badgeMap.get(p.id) ?? [],
    })),
    payments,
    refunds,
    complaints,
    fraudAlerts,
    auditLogs,
  });
}
