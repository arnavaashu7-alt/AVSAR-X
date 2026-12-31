import { prisma } from "@/lib/prisma";
import { HomeClient } from "@/components/HomeClient";
import type { MarketplaceItem } from "@/components/CampaignCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featuredProducts, liveCount, verifiedFounderCount, bookingAgg, setting] =
    await Promise.all([
      prisma.product.findMany({
        where: { status: "APPROVED", campaign: { isFeatured: true } },
        include: {
          campaign: true,
          founder: { include: { user: { select: { name: true } } } },
          business: { select: { legalName: true, city: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.campaign.count({ where: { status: { in: ["LIVE", "SUCCESSFUL"] } } }),
      prisma.founderProfile.count({ where: { overallStatus: "VERIFIED" } }),
      prisma.booking.aggregate({
        where: { status: "CONFIRMED" },
        _sum: { quantity: true, totalAmountInr: true },
      }),
      prisma.platformSetting.findUnique({ where: { key: "commission_rate_pct" } }),
    ]);

  const productIds = featuredProducts.map((p) => p.id);
  const badgesRaw = await prisma.verificationRecord.findMany({
    where: { targetId: { in: productIds }, status: "APPROVED" },
    select: { targetId: true, badgeType: true },
  });
  const badgeMap = new Map<string, string[]>();
  for (const b of badgesRaw) {
    const arr = badgeMap.get(b.targetId) ?? [];
    if (!arr.includes(b.badgeType)) arr.push(b.badgeType);
    badgeMap.set(b.targetId, arr);
  }

  const featured: MarketplaceItem[] = featuredProducts
    .filter((p) => p.campaign)
    .map((p) => {
      const c = p.campaign!;
      const progressPct =
        c.minBookingTarget > 0
          ? Math.min(100, Math.round((c.confirmedBookings / c.minBookingTarget) * 100))
          : 0;
      const daysLeft = Math.max(0, Math.ceil((c.endDate.getTime() - Date.now()) / 86400000));
      let gallery: string[] = [];
      try {
        gallery = JSON.parse(p.galleryJson);
      } catch {}
      return {
        id: p.id,
        slug: p.slug,
        title: p.title,
        tagline: p.tagline,
        category: p.category,
        startupName: p.business?.legalName || `${p.founder.user.name} Studio`,
        city: p.business?.city || p.founder.city || "India",
        image: gallery[0] || "/products/smart-tech.svg",
        productStatus: p.status,
        isDemoData: p.isDemoData,
        estimatedDelivery: p.estimatedDelivery,
        badges: badgeMap.get(p.id) ?? [],
        campaign: {
          id: c.id,
          priceInr: c.priceInr,
          minBookingTarget: c.minBookingTarget,
          maxCapacity: c.maxCapacity,
          confirmedBookings: c.confirmedBookings,
          progressPct,
          daysLeft,
          endDate: c.endDate.toISOString(),
          status: c.status,
          isFeatured: c.isFeatured,
        },
      };
    });

  return (
    <HomeClient
      featured={featured}
      stats={{
        activeCampaigns: liveCount,
        verifiedFounders: verifiedFounderCount,
        confirmedUnits: bookingAgg._sum.quantity ?? 0,
        commissionPct: setting?.value ?? "6.5",
      }}
    />
  );
}
