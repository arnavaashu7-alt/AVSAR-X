import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { calculateCommissionBreakdown } from "@/lib/commission";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const user = await getSessionUser();

  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      campaign: {
        include: {
          milestones: { orderBy: { createdAt: "asc" } },
        },
      },
      founder: {
        include: {
          user: { select: { name: true, email: true } },
        },
      },
      business: {
        select: {
          legalName: true,
          entityType: true,
          city: true,
          state: true,
          gstRequired: true,
          verificationStatus: true,
          verifiedAt: true,
        },
      },
      reviews: {
        where: { moderationStatus: "VISIBLE" },
        include: { user: { select: { name: true, avatarColor: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!product || !product.campaign) {
    return NextResponse.json({ error: "Product campaign not found" }, { status: 404 });
  }

  const verifications = await prisma.verificationRecord.findMany({
    where: { targetId: product.id },
    select: {
      id: true,
      badgeType: true,
      status: true,
      evidenceNotes: true,
      reviewedAt: true,
    },
    orderBy: { createdAt: "asc" },
  });

  const priorDeliveries = await prisma.campaign.count({
    where: {
      product: { founderId: product.founderId },
      status: "DELIVERED",
    },
  });

  const priorCampaigns = await prisma.campaign.count({
    where: {
      product: { founderId: product.founderId },
      status: { notIn: ["DRAFT", "UNDER_VERIFICATION"] },
    },
  });

  const reportedIssues = await prisma.complaint.count({
    where: { targetType: "PRODUCT", targetId: product.id },
  });

  let saved = false;
  let eligibleBookingId: string | null = null;
  if (user) {
    const bm = await prisma.savedProduct.findUnique({
      where: { userId_productId: { userId: user.id, productId: product.id } },
    });
    saved = !!bm;

    const bk = await prisma.booking.findFirst({
      where: {
        userId: user.id,
        campaignId: product.campaign.id,
        status: "CONFIRMED",
        review: null,
      },
      select: { id: true },
    });
    eligibleBookingId = bk?.id ?? null;
  }

  let specs: Array<{ label: string; value: string }> = [];
  let gallery: string[] = [];
  try {
    specs = JSON.parse(product.specsJson);
  } catch {}
  try {
    gallery = JSON.parse(product.galleryJson);
  } catch {}

  const c = product.campaign;
  const progressPct =
    c.minBookingTarget > 0
      ? Math.min(100, Math.round((c.confirmedBookings / c.minBookingTarget) * 100))
      : 0;
  const daysLeft = Math.max(0, Math.ceil((new Date(c.endDate).getTime() - Date.now()) / 86400000));

  return NextResponse.json({
    product: {
      id: product.id,
      slug: product.slug,
      title: product.title,
      tagline: product.tagline,
      description: product.description,
      category: product.category,
      specs,
      gallery,
      prototypeNotes: product.prototypeNotes,
      demoVideoUrl: product.demoVideoUrl,
      manufacturingPlan: product.manufacturingPlan,
      estimatedDelivery: product.estimatedDelivery,
      isDemoData: product.isDemoData,
      status: product.status,
      adminEditNote: product.adminEditNote,
    },
    campaign: {
      id: c.id,
      priceInr: c.priceInr,
      minBookingTarget: c.minBookingTarget,
      maxCapacity: c.maxCapacity,
      confirmedBookings: c.confirmedBookings,
      progressPct,
      daysLeft,
      startDate: c.startDate.toISOString(),
      endDate: c.endDate.toISOString(),
      status: c.status,
      refundPolicy: c.refundPolicy,
      cancellationPolicy: c.cancellationPolicy,
      termsLockedAt: c.termsLockedAt?.toISOString() ?? null,
      commissionRatePct: c.commissionRatePct,
      projectedBreakdown: calculateCommissionBreakdown(
        c.priceInr * c.minBookingTarget,
        c.commissionRatePct
      ),
      milestones: c.milestones,
    },
    trustProfile: {
      founderName: product.founder.user.name,
      founderCity: product.founder.city,
      founderState: product.founder.state,
      founderBio: product.founder.bio,
      identityStatus: product.founder.identityStatus,
      identityMethod: product.founder.identityMethod,
      overallStatus: product.founder.overallStatus,
      verifiedAt: product.founder.verifiedAt?.toISOString() ?? null,
      business: product.business,
      badges: verifications,
      priorCampaigns,
      priorDeliveries,
      reportedIssues,
    },
    reviews: product.reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      authorName: r.user.name,
      authorColor: r.user.avatarColor,
      founderReply: r.founderReply,
      founderRepliedAt: r.founderRepliedAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
    })),
    saved,
    eligibleBookingId,
  });
}
