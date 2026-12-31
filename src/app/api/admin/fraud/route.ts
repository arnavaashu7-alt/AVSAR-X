import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { writeAdminAction } from "@/lib/audit";

export async function PATCH(req: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  let body: { alertId?: string; status?: string; resolutionNotes?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.alertId || !["UNDER_REVIEW", "DISMISSED", "ACTIONED"].includes(body.status || "")) {
    return NextResponse.json({ error: "Valid alertId and status required" }, { status: 400 });
  }

  const notes = (body.resolutionNotes || "").trim();
  if (notes.length < 5) {
    return NextResponse.json({ error: "Documented human review notes are required." }, { status: 400 });
  }

  const updated = await prisma.fraudAlert.update({
    where: { id: body.alertId },
    data: {
      status: body.status!,
      reviewerId: auth.user.id,
      resolutionNotes: notes,
    },
  });

  await writeAdminAction({
    actorId: auth.user.id,
    actionType: "FRAUD_ALERT_REVIEW",
    targetType: "FraudAlert",
    targetId: updated.id,
    reason: notes,
    after: { status: body.status },
  });

  return NextResponse.json({ alert: updated });
}
