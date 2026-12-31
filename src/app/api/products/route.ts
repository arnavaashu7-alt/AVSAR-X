import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { productCreateSchema } from "@/lib/validators";
import { writeAuditLog } from "@/lib/audit";
import { DEFAULT_COMMISSION_PCT, isAdminRole } from "@/lib/constants";

function slugify(title: string) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 56);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${base}-${rand}`;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || "";
  const sort = searchParams.get("sort") || "popular";
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const featured = searchParams.get("featured") === "true";
  const includePending = searchParams.get("includePending") === "true";

  const allowedStatuses = includePending
    ? ["APPROVED", "UNDER_VERIFICATION"]
    : ["APPROVED"];

  const products = await prisma.product.findMany({
    where: {
      status: { in: allowedStatuses },
      ...(category && category !== "All" ? { category } : {}),
      campaign: featured ? { isFeatured: true } : { isNot: null },
    },
    include: {
      campaign: true,
      founder: {
        include: {
          user: { select: { name: true } },
        },
      },
      business: {
        select: { legalName: true, city: true, state: true, verificationStatus: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const productIds = products.map((p) => p.id);
  const badgesRaw = await prisma.verificationRecord.findMany({
    where: {
      targetId: { in: productIds },
      status: "APPROVED",
    },
    select: { targetId: true, badgeType: true },
  });

  const badgeMap = new Map<string, string[]>();
  for (const b of badgesRaw) {
    const arr = badgeMap.get(b.targetId) ?? [];
    if (!arr.includes(b.badgeType)) arr.push(b.badgeType);
    badgeMap.set(b.targetId, arr);
  }

  let items = products
    .filter((p) => p.campaign !== null)
    .map((p) => {
      const c = p.campaign!;
      const progressPct =
        c.minBookingTarget > 0
          ? Math.min(100, Math.round((c.confirmedBookings / c.minBookingTarget) * 100))
          : 0;
      const daysLeft = Math.max(
        0,
        Math.ceil((new Date(c.endDate).getTime() - Date.now()) / 86400000)
      );
      let gallery: string[] = [];
      try {
        gallery = JSON.parse(p.galleryJson);
      } catch {
        gallery = [];
      }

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
        createdAt: p.createdAt.toISOString(),
      };
    });

  if (q) {
    items = items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.tagline.toLowerCase().includes(q) ||
        i.startupName.toLowerCase().includes(q) ||
        i.city.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q)
    );
  }

  switch (sort) {
    case "ending":
      items.sort((a, b) => a.campaign.daysLeft - b.campaign.daysLeft);
      break;
    case "priceLow":
      items.sort((a, b) => a.campaign.priceInr - b.campaign.priceInr);
      break;
    case "progress":
      items.sort((a, b) => b.campaign.progressPct - a.campaign.progressPct);
      break;
    case "recent":
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    case "popular":
    default:
      items.sort((a, b) => b.campaign.confirmedBookings - a.campaign.confirmedBookings);
      break;
  }

  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const auth = await requireRole(["FOUNDER", "ADMIN", "SUPERADMIN"]);
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = productCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }

  let founderProfile = await prisma.founderProfile.findUnique({
    where: { userId: auth.user.id },
    include: { businesses: { take: 1, orderBy: { createdAt: "desc" } } },
  });

  if (!founderProfile && isAdminRole(auth.user.role)) {
    founderProfile = await prisma.founderProfile.create({
      data: { userId: auth.user.id, bio: "Platform team created draft listing.", city: "India", state: "IN" },
      include: { businesses: true },
    });
  }

  if (!founderProfile) {
    return NextResponse.json(
      { error: "Please complete your founder profile and KYC details before submitting a product." },
      { status: 400 }
    );
  }

  const categoryImageMap: Record<string, string> = {
    "Eco & Solar": "/products/eco-solar.svg",
    "Smart Technology": "/products/smart-tech.svg",
    "Home & Kitchen": "/products/home-kitchen.svg",
    Lifestyle: "/products/lifestyle.svg",
    Electronics: "/products/electronics.svg",
    "Daily Utility": "/products/daily-utility.svg",
  };

  const setting = await prisma.platformSetting.findUnique({ where: { key: "commission_rate_pct" } });
  const commissionRate = setting ? parseFloat(setting.value) || DEFAULT_COMMISSION_PCT : DEFAULT_COMMISSION_PCT;

  const d = parsed.data;
  const now = new Date();
  const endDate = new Date(now.getTime() + d.durationDays * 86400000);

  const created = await prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        slug: slugify(d.title),
        founderId: founderProfile!.id,
        businessId: founderProfile!.businesses[0]?.id ?? null,
        title: d.title,
        tagline: d.tagline,
        description: d.description,
        category: d.category,
        specsJson: JSON.stringify(d.specs ?? []),
        galleryJson: JSON.stringify([categoryImageMap[d.category] || "/products/smart-tech.svg"]),
        prototypeNotes: d.prototypeNotes,
        demoVideoUrl: d.demoVideoUrl || null,
        manufacturingPlan: d.manufacturingPlan,
        estimatedDelivery: d.estimatedDelivery,
        isDemoData: false,
        status: "UNDER_VERIFICATION",
      },
    });

    const campaign = await tx.campaign.create({
      data: {
        productId: product.id,
        priceInr: d.priceInr,
        minBookingTarget: d.minBookingTarget,
        maxCapacity: d.maxCapacity ?? null,
        confirmedBookings: 0,
        startDate: now,
        endDate,
        status: "UNDER_VERIFICATION",
        refundPolicy: d.refundPolicy,
        cancellationPolicy: d.cancellationPolicy,
        commissionRatePct: commissionRate,
      },
    });

    // Seed milestone checklist
    const stageLabels: Array<[string, string]> = [
      ["PREPARATION", "Manufacturing Preparation"],
      ["MATERIAL_PROCUREMENT", "Material Procurement"],
      ["PRODUCTION_STARTED", "Production Started"],
      ["QUALITY_INSPECTION", "Quality Inspection"],
      ["PACKAGING", "Packaging"],
      ["SHIPPING", "Shipping"],
      ["DELIVERY", "Delivery"],
    ];

    for (const [stage, title] of stageLabels) {
      await tx.manufacturingMilestone.create({
        data: {
          campaignId: campaign.id,
          stage,
          title,
          description: `${title} for ${d.title}.`,
          status: "UPCOMING",
          updatedById: auth.user.id,
        },
      });
    }

    return { product, campaign };
  });

  await writeAuditLog({
    actorId: auth.user.id,
    actorRole: auth.user.role,
    action: "PRODUCT_SUBMITTED_FOR_VERIFICATION",
    resource: "Product",
    resourceId: created.product.id,
    details: { title: d.title, priceInr: d.priceInr, target: d.minBookingTarget },
  });

  return NextResponse.json(created, { status: 201 });
}
