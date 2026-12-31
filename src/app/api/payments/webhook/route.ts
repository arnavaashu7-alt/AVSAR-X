import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyWebhookSignature } from "@/lib/crypto";
import { writeAuditLog } from "@/lib/audit";

/**
 * Signed server-side payment & refund partner webhook receiver.
 * Verifies HMAC-SHA256 signature (`x-avsarx-signature`) before updating payment/refund status.
 * Fully idempotent against replayed webhook deliveries.
 */
export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-avsarx-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    await writeAuditLog({
      actorRole: "WEBHOOK",
      action: "WEBHOOK_SIGNATURE_INVALID",
      resource: "PaymentWebhook",
      details: { hasSignature: Boolean(signature) },
    });
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let payload: {
    event?: string;
    providerOrderId?: string;
    providerPaymentId?: string;
    providerRefundId?: string;
    refundId?: string;
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Malformed JSON" }, { status: 400 });
  }

  if (payload.event === "payment.captured" && payload.providerOrderId) {
    const payment = await prisma.payment.findUnique({
      where: { providerOrderId: payload.providerOrderId },
      include: { booking: true },
    });
    if (!payment) return NextResponse.json({ error: "Payment order not found" }, { status: 404 });
    if (payment.status === "SUCCESS" || payment.status === "RECONCILED") {
      return NextResponse.json({ ok: true, idempotent: true });
    }

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "SUCCESS",
          webhookVerified: true,
          providerPaymentId: payload.providerPaymentId || payment.providerPaymentId,
        },
      }),
      prisma.booking.update({
        where: { id: payment.bookingId },
        data: { status: "CONFIRMED" },
      }),
      prisma.campaign.update({
        where: { id: payment.booking.campaignId },
        data: { confirmedBookings: { increment: payment.booking.quantity } },
      }),
    ]);

    return NextResponse.json({ ok: true, processed: "payment.captured" });
  }

  if (payload.event === "refund.completed" && payload.refundId) {
    const refund = await prisma.refund.findUnique({
      where: { id: payload.refundId },
      include: { booking: true },
    });
    if (!refund) return NextResponse.json({ error: "Refund not found" }, { status: 404 });
    if (refund.status === "COMPLETED") {
      return NextResponse.json({ ok: true, idempotent: true });
    }

    await prisma.$transaction([
      prisma.refund.update({
        where: { id: refund.id },
        data: {
          status: "COMPLETED",
          providerRefundId: payload.providerRefundId || refund.providerRefundId,
          processedAt: new Date(),
        },
      }),
      prisma.booking.update({
        where: { id: refund.bookingId },
        data: { status: "REFUNDED" },
      }),
    ]);

    return NextResponse.json({ ok: true, processed: "refund.completed" });
  }

  return NextResponse.json({ ok: true, ignored: true });
}
