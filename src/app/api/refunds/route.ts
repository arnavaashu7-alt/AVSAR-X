import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { isAdminRole } from "@/lib/constants";
import { notifyUser, writeAuditLog } from "@/lib/audit";
import crypto from "crypto";

// Initiate a refund request (Customer for eligible live booking, or Admin for unsuccessful campaign)
export async function POST(req: Request) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  let body: { bookingId?: string; reason?: string; completeViaSandbox?: boolean; refundId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // Admin sandbox confirmation of provider refund completion
  if (body.completeViaSandbox && body.refundId) {
    if (!isAdminRole(auth.user.role)) {
      return NextResponse.json({ error: "Admin access required to confirm refund settlement" }, { status: 403 });
    }
    const existing = await prisma.refund.findUnique({
      where: { id: body.refundId },
      include: { booking: true },
    });
    if (!existing) return NextResponse.json({ error: "Refund not found" }, { status: 404 });
    if (existing.status === "COMPLETED") return NextResponse.json({ refund: existing, idempotent: true });

    const providerRefundId = `rfnd_sbx_${crypto.randomBytes(5).toString("hex")}`;
    const updated = await prisma.$transaction(async (tx) => {
      const rf = await tx.refund.update({
        where: { id: existing.id },
        data: { status: "COMPLETED", providerRefundId, processedAt: new Date() },
      });
      await tx.booking.update({
        where: { id: existing.bookingId },
        data: { status: "REFUNDED" },
      });
      return rf;
    });

    await notifyUser({
      userId: existing.booking.userId,
      title: "Sandbox Refund Completed",
      message: `Refund ${providerRefundId} for booking ${existing.booking.bookingCode} confirmed by sandbox provider.`,
      type: "SUCCESS",
      link: "/dashboard",
    });

    await writeAuditLog({
      actorId: auth.user.id,
      actorRole: auth.user.role,
      action: "REFUND_COMPLETED_SANDBOX",
      resource: "Refund",
      resourceId: existing.id,
      details: { providerRefundId, amountInr: existing.amountInr },
    });

    return NextResponse.json({ refund: updated });
  }

  if (!body.bookingId) {
    return NextResponse.json({ error: "bookingId is required" }, { status: 400 });
  }

  const booking = await prisma.booking.findUnique({
    where: { id: body.bookingId },
    include: { payments: { where: { status: { in: ["SUCCESS", "RECONCILED"] } }, take: 1 }, campaign: true },
  });

  if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  if (booking.userId !== auth.user.id && !isAdminRole(auth.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (booking.status !== "CONFIRMED") {
    return NextResponse.json({ error: `Booking status ${booking.status} is not eligible for refund initiation` }, { status: 400 });
  }
  if (!["LIVE", "UNSUCCESSFUL", "CANCELLED", "REFUND_PROCESSING"].includes(booking.campaign.status) && !isAdminRole(auth.user.role)) {
    return NextResponse.json({ error: "Campaign has already moved past free cancellation stage. Please raise a support ticket." }, { status: 400 });
  }

  const payment = booking.payments[0];
  if (!payment) {
    return NextResponse.json({ error: "No verified payment found for this booking" }, { status: 400 });
  }

  const idempotencyKey = `refund:${booking.id}`;
  const existingRefund = await prisma.refund.findUnique({ where: { idempotencyKey } });
  if (existingRefund) {
    return NextResponse.json({ refund: existingRefund, duplicate: true });
  }

  const created = await prisma.$transaction(async (tx) => {
    const rf = await tx.refund.create({
      data: {
        bookingId: booking.id,
        paymentId: payment.id,
        amountInr: booking.totalAmountInr,
        reason: (body.reason || "Customer requested cancellation before campaign lock").slice(0, 400),
        idempotencyKey,
        status: "PROCESSING",
        requestedBy: auth.user.id,
      },
    });
    await tx.booking.update({
      where: { id: booking.id },
      data: { status: "REFUND_PROCESSING" },
    });
    // Decrement confirmedBookings atomically so public count reflects only active verified bookings
    await tx.campaign.update({
      where: { id: booking.campaignId },
      data: { confirmedBookings: { decrement: booking.quantity } },
    });
    return rf;
  });

  await writeAuditLog({
    actorId: auth.user.id,
    actorRole: auth.user.role,
    action: "REFUND_INITIATED",
    resource: "Refund",
    resourceId: created.id,
    details: { bookingCode: booking.bookingCode, amountInr: booking.totalAmountInr },
  });

  return NextResponse.json({
    refund: created,
    message: "Refund initiated and awaiting payment-provider confirmation (never marked complete prematurely).",
  }, { status: 201 });
}
