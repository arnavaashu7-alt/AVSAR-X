import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { calculateCommissionBreakdown } from "@/lib/commission";
import { DEFAULT_COMMISSION_PCT } from "@/lib/constants";

export async function GET() {
  const auth = await requireRole(["FOUNDER", "ADMIN", "SUPERADMIN"]);
  if ("error" in auth) return auth.error;

  const profile = await prisma.founderProfile.findUnique({
    where: { userId: auth.user.id },
    include: {
      businesses: {
        select: {
          id: true,
          legalName: true,
          entityType: true,
          panMasked: true,
          gstRequired: true,
          gstNumber: true,
          city: true,
          state: true,
          bankHolderName: true,
          bankAccountMasked: true,
          bankIfsc: true,
          verificationStatus: true,
          reviewerNotes: true,
          verifiedAt: true,
        },
        orderBy: { createdAt: "desc" },
      },
      products: {
        include: {
          campaign: {
            include: {
              milestones: { orderBy: { createdAt: "asc" } },
              bookings: {
                where: { status: "CONFIRMED" },
                select: { id: true, quantity: true, totalAmountInr: true, createdAt: true },
              },
            },
          },
          reviews: {
            where: { moderationStatus: "VISIBLE" },
            include: { user: { select: { name: true } } },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  const setting = await prisma.platformSetting.findUnique({ where: { key: "commission_rate_pct" } });
  const ratePct = setting ? parseFloat(setting.value) || DEFAULT_COMMISSION_PCT : DEFAULT_COMMISSION_PCT;

  const privateDocs = await prisma.privateDocument.findMany({
    where: { ownerId: auth.user.id },
    select: { id: true, originalName: true, category: true, sizeBytes: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });

  const enrichedProducts = (profile?.products ?? []).map((p) => {
    const c = p.campaign;
    const grossConfirmedInr = c ? c.confirmedBookings * c.priceInr : 0;
    const breakdown = calculateCommissionBreakdown(grossConfirmedInr, c?.commissionRatePct ?? ratePct);
    return { ...p, commissionBreakdown: breakdown };
  });

  const totalGross = enrichedProducts.reduce(
    (sum, p) => sum + p.commissionBreakdown.grossCampaignValueInr,
    0
  );
  const totalConfirmedUnits = enrichedProducts.reduce(
    (sum, p) => sum + (p.campaign?.confirmedBookings ?? 0),
    0
  );

  return NextResponse.json({
    profile: profile
      ? {
          id: profile.id,
          bio: profile.bio,
          city: profile.city,
          state: profile.state,
          identityMethod: profile.identityMethod,
          identityStatus: profile.identityStatus,
          idLast4: profile.idLast4,
          overallStatus: profile.overallStatus,
          reviewerNotes: profile.reviewerNotes,
          verifiedAt: profile.verifiedAt,
          businesses: profile.businesses,
        }
      : null,
    products: enrichedProducts,
    privateDocs,
    commissionRatePct: ratePct,
    analytics: {
      totalProducts: enrichedProducts.length,
      totalConfirmedUnits,
      totalGrossConfirmedInr: totalGross,
      projectedOverallBreakdown: calculateCommissionBreakdown(totalGross, ratePct),
    },
  });
}
