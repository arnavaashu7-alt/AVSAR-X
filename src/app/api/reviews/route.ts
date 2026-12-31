import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { reviewCreateSchema } from "@/lib/validators";
import { writeAuditLog } from "@/lib/audit";

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = reviewCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }

  const booking = await prisma.booking.findUnique({
    where: { id: parsed.data.bookingId },
    include: { campaign: true, review: true },
  });

  if (!booking || booking.userId !== auth.user.id || booking.campaign.productId !== parsed.data.productId) {
    return NextResponse.json({ error: "Only customers with a verified booking for this product can review it." }, { status: 403 });
  }

  if (booking.status !== "CONFIRMED") {
    return NextResponse.json({ error: "Only confirmed bookings are eligible to submit reviews." }, { status: 400 });
  }

  if (booking.review) {
    return NextResponse.json({ error: "A review has already been submitted for this booking." }, { status: 409 });
  }

  const review = await prisma.review.create({
    data: {
      productId: parsed.data.productId,
      userId: auth.user.id,
      bookingId: booking.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      moderationStatus: "VISIBLE",
    },
  });

  await writeAuditLog({
    actorId: auth.user.id,
    actorRole: auth.user.role,
    action: "VERIFIED_REVIEW_SUBMITTED",
    resource: "Review",
    resourceId: review.id,
  });

  return NextResponse.json({ review }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  let body: { reviewId?: string; founderReply?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.reviewId || !body.founderReply || body.founderReply.trim().length < 3) {
    return NextResponse.json({ error: "Valid reply required" }, { status: 400 });
  }

  const review = await prisma.review.findUnique({
    where: { id: body.reviewId },
    include: { product: { include: { founder: true } } },
  });
  if (!review) return NextResponse.json({ error: "Review not found" }, { status: 404 });

  const isOwner = review.product.founder.userId === auth.user.id;
  if (!isOwner && auth.user.role !== "ADMIN" && auth.user.role !== "SUPERADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updated = await prisma.review.update({
    where: { id: review.id },
    data: { founderReply: body.founderReply.trim().slice(0, 800), founderRepliedAt: new Date() },
  });

  return NextResponse.json({ review: updated });
}
