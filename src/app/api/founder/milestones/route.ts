import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { milestoneUpdateSchema } from "@/lib/validators";
import { isAdminRole } from "@/lib/constants";
import { notifyUser, writeAuditLog } from "@/lib/audit";

export async function POST(req: Request) {
  const auth = await requireRole(["FOUNDER", "ADMIN", "SUPERADMIN"]);
  if ("error" in auth) return auth.error;

  let body: { campaignId?: string } & Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.campaignId) {
    return NextResponse.json({ error: "campaignId is required" }, { status: 400 });
  }

  const parsed = milestoneUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid milestone data" }, { status: 400 });
  }

  const campaign = await prisma.campaign.findUnique({
    where: { id: body.campaignId },
    include: {
      product: { include: { founder: true } },
      bookings: { where: { status: "CONFIRMED" }, select: { userId: true } },
    },
  });

  if (!campaign) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  if (campaign.product.founder.userId !== auth.user.id && !isAdminRole(auth.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const d = parsed.data;
  const existing = await prisma.manufacturingMilestone.findFirst({
    where: { campaignId: campaign.id, stage: d.stage },
  });

  const milestone = existing
    ? await prisma.manufacturingMilestone.update({
        where: { id: existing.id },
        data: {
          title: d.title,
          description: d.description,
          evidenceNotes: d.evidenceNotes,
          trackingNumber: d.trackingNumber || null,
          carrier: d.carrier || null,
          status: d.status,
          completedAt: d.status === "COMPLETED" ? new Date() : null,
          updatedById: auth.user.id,
        },
      })
    : await prisma.manufacturingMilestone.create({
        data: {
          campaignId: campaign.id,
          stage: d.stage,
          title: d.title,
          description: d.description,
          evidenceNotes: d.evidenceNotes,
          trackingNumber: d.trackingNumber || null,
          carrier: d.carrier || null,
          status: d.status,
          completedAt: d.status === "COMPLETED" ? new Date() : null,
          updatedById: auth.user.id,
        },
      });

  // Notify unique confirmed backers of milestone update
  const uniqueBackers = Array.from(new Set(campaign.bookings.map((b) => b.userId)));
  for (const uid of uniqueBackers) {
    await notifyUser({
      userId: uid,
      title: `Milestone Update: ${campaign.product.title}`,
      message: `${d.title} is now marked ${d.status}.${d.trackingNumber ? ` Tracking: ${d.trackingNumber}` : ""}`,
      type: "INFO",
      link: `/products/${campaign.product.slug}`,
    });
  }

  await writeAuditLog({
    actorId: auth.user.id,
    actorRole: auth.user.role,
    action: "MILESTONE_UPDATED",
    resource: "ManufacturingMilestone",
    resourceId: milestone.id,
    details: { campaignId: campaign.id, stage: d.stage, status: d.status },
  });

  return NextResponse.json({ milestone });
}
