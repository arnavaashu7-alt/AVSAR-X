import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { bookingCreateSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { inspectBookingVelocity, inspectSelfBooking } from "@/lib/fraud";
import { notifyUser, writeAuditLog } from "@/lib/audit";
import { signWebhookPayload } from "@/lib/crypto";
import crypto from "crypto";

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const bookings = await prisma.booking.findMany({
    where: { userId: auth.user.id },
    include: {
      campaign: {
        include: {
          product: {
            select: {
              id: true,
              slug: true,
              title: true,
              category: true,
              galleryJson: true,
              estimatedDelivery: true,
              isDemoData: true,
            },
          },
          milestones: { orderBy: { createdAt: "asc" } },
        },
      },
      payments: { orderBy: { createdAt: "desc" } },
      refunds: { orderBy: { createdAt: "desc" } },
      review: { select: { id: true, rating: true, comment: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const notifications = await prisma.notification.findMany({
    where: { userId: auth.user.id },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  const savedProducts = await prisma.savedProduct.findMany({
    where: { userId: auth.user.id },
    include: {
      product: {
        include: { campaign: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const complaints = await prisma.complaint.findMany({
    where: { userId: auth.user.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ bookings, notifications, savedProducts, complaints });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const ip = getClientIp(req);
  const rl = checkRateLimit(`booking:${auth.user.id}:${ip}`, 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many booking requests. Please wait a moment." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = bookingCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid booking input" }, { status: 400 });
  }

  const d = parsed.data;

  // Idempotency check: prevent duplicate booking/charge on retries or double-clicks
  const existingBooking = await prisma.booking.findUnique({
    where: { idempotencyKey: d.idempotencyKey },
    include: { payments: true },
  });
  if (existingBooking) {
    return NextResponse.json({
      duplicate: true,
      booking: existingBooking,
      payment: existingBooking.payments[0] ?? null,
      message: "Idempotent replay: returning existing booking record.",
    });
  }

  // Never allow founders to artificially boost their own campaign bookings
  const isSelf = await inspectSelfBooking(auth.user.id, d.campaignId);
  if (isSelf) {
    return NextResponse.json(
      { error: "Founders cannot pre-book their own campaigns. Attempt has been logged for review." },
      { status: 403 }
    );
  }

  await inspectBookingVelocity(auth.user.id, d.campaignId);

  const campaign = await prisma.campaign.findUnique({
    where: { id: d.campaignId },
    include: { product: true },
  });

  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }

  if (campaign.status !== "LIVE") {
    return NextResponse.json(
      { error: `Pre-bookings are only open for LIVE campaigns (current status: ${campaign.status}).` },
      { status: 400 }
    );
  }

  if (new Date(campaign.endDate).getTime() <= Date.now()) {
    return NextResponse.json({ error: "This campaign deadline has passed." }, { status: 400 });
  }

  if (campaign.maxCapacity && campaign.confirmedBookings + d.quantity > campaign.maxCapacity) {
    return NextResponse.json({ error: "Requested quantity exceeds remaining campaign capacity." }, { status: 400 });
  }

  // Server-side price calculation — NEVER trust frontend prices!
  const unitPriceInr = campaign.priceInr;
  const totalAmountInr = unitPriceInr * d.quantity;
  const suffix = crypto.randomBytes(4).toString("hex").toUpperCase();
  const bookingCode = `AVX-${suffix}`;
  const receiptNumber = `RCPT-SBX-${suffix}`;
  const providerOrderId = `ord_sbx_${crypto.randomBytes(6).toString("hex")}`;
  const providerPaymentId = `pay_sbx_${crypto.randomBytes(6).toString("hex")}`;

  const shippingAddressJson = JSON.stringify({
    name: d.shippingName,
    phone: d.shippingPhone,
    line1: d.shippingLine1,
    city: d.shippingCity,
    state: d.shippingState,
    pincode: d.shippingPincode,
  });

  // Create booking + initiated payment atomically
  const created = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.create({
      data: {
        bookingCode,
        campaignId: campaign.id,
        userId: auth.user.id,
        quantity: d.quantity,
        unitPriceInr,
        totalAmountInr,
        idempotencyKey: d.idempotencyKey,
        status: "PENDING_PAYMENT",
        shippingAddressJson,
      },
    });

    const payment = await tx.payment.create({
      data: {
        bookingId: booking.id,
        provider: "AVSARX_SANDBOX_PG",
        providerOrderId,
        providerPaymentId: d.simulateOutcome === "SUCCESS" ? providerPaymentId : null,
        idempotencyKey: `pay:${d.idempotencyKey}`,
        method: d.method,
        amountInr: totalAmountInr,
        status: "INITIATED",
        isSandbox: true,
        webhookVerified: false,
        receiptNumber,
        rawMetaJson: JSON.stringify({
          note: "Sandbox simulation — no real funds charged.",
          requestedOutcome: d.simulateOutcome,
        }),
      },
    });

    return { booking, payment };
  });

  // Simulate signed server-to-server payment partner webhook verification
  const webhookPayload = JSON.stringify({
    event: d.simulateOutcome === "SUCCESS" ? "payment.captured" : "payment.failed",
    providerOrderId: created.payment.providerOrderId,
    providerPaymentId,
    amountInr: totalAmountInr,
    isSandbox: true,
  });
  const signature = signWebhookPayload(webhookPayload);

  // Process the verified webhook transition atomically (mirrors /api/payments/webhook)
  const finalResult = await prisma.$transaction(async (tx) => {
    if (d.simulateOutcome === "SUCCESS") {
      const updatedPayment = await tx.payment.update({
        where: { id: created.payment.id },
        data: {
          status: "SUCCESS",
          webhookVerified: true,
          providerPaymentId,
          rawMetaJson: JSON.stringify({
            sandbox: true,
            signaturePrefix: signature.slice(0, 12),
            verifiedAt: new Date().toISOString(),
          }),
        },
      });
      const updatedBooking = await tx.booking.update({
        where: { id: created.booking.id },
        data: { status: "CONFIRMED" },
      });
      const updatedCampaign = await tx.campaign.update({
        where: { id: campaign.id },
        data: { confirmedBookings: { increment: d.quantity } },
      });
      return { booking: updatedBooking, payment: updatedPayment, confirmedBookings: updatedCampaign.confirmedBookings };
    } else {
      const updatedPayment = await tx.payment.update({
        where: { id: created.payment.id },
        data: {
          status: "FAILED",
          webhookVerified: true,
          rawMetaJson: JSON.stringify({
            sandbox: true,
            reason: "Simulated payment decline in sandbox.",
          }),
        },
      });
      const updatedBooking = await tx.booking.update({
        where: { id: created.booking.id },
        data: { status: "PAYMENT_FAILED" },
      });
      return { booking: updatedBooking, payment: updatedPayment, confirmedBookings: campaign.confirmedBookings };
    }
  });

  await writeAuditLog({
    actorId: auth.user.id,
    actorRole: auth.user.role,
    action: d.simulateOutcome === "SUCCESS" ? "BOOKING_CONFIRMED_SANDBOX" : "BOOKING_PAYMENT_FAILED_SANDBOX",
    resource: "Booking",
    resourceId: finalResult.booking.id,
    ipAddress: ip,
    details: {
      bookingCode,
      campaignId: campaign.id,
      amountInr: totalAmountInr,
      method: d.method,
      isSandbox: true,
    },
  });

  await notifyUser({
    userId: auth.user.id,
    title: d.simulateOutcome === "SUCCESS" ? "Pre-Booking Confirmed (Sandbox)" : "Payment Failed (Sandbox)",
    message:
      d.simulateOutcome === "SUCCESS"
        ? `Booking ${bookingCode} for ${campaign.product.title} (${d.quantity} unit) confirmed in sandbox mode. Receipt: ${receiptNumber}.`
        : `Sandbox payment for ${campaign.product.title} (${bookingCode}) failed. Confirmed booking count was NOT incremented.`,
    type: d.simulateOutcome === "SUCCESS" ? "SUCCESS" : "WARNING",
    link: "/dashboard",
  });

  return NextResponse.json(
    {
      ...finalResult,
      message:
        d.simulateOutcome === "SUCCESS"
          ? "Sandbox pre-booking confirmed via signed webhook verification. No real money charged."
          : "Sandbox payment failure simulated. No booking count added.",
    },
    { status: d.simulateOutcome === "SUCCESS" ? 201 : 402 }
  );
}
