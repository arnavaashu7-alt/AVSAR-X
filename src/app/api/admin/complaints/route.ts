import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { notifyUser, writeAdminAction } from "@/lib/audit";

export async function PATCH(req: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  let body: { complaintId?: string; status?: string; resolutionNotes?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.complaintId || !["INVESTIGATING", "RESOLVED", "DISMISSED"].includes(body.status || "")) {
    return NextResponse.json({ error: "Valid complaintId and status required" }, { status: 400 });
  }

  const notes = (body.resolutionNotes || "").trim();
  if (notes.length < 5) {
    return NextResponse.json({ error: "Resolution notes required." }, { status: 400 });
  }

  const updated = await prisma.complaint.update({
    where: { id: body.complaintId },
    data: {
      status: body.status!,
      assignedToId: auth.user.id,
      resolutionNotes: notes,
    },
  });

  await writeAdminAction({
    actorId: auth.user.id,
    actionType: "COMPLAINT_UPDATED",
    targetType: "Complaint",
    targetId: updated.id,
    reason: notes,
    after: { status: body.status },
  });

  await notifyUser({
    userId: updated.userId,
    title: `Ticket ${updated.ticketCode}: ${body.status}`,
    message: notes,
    type: body.status === "RESOLVED" ? "SUCCESS" : "INFO",
    link: "/dashboard",
  });

  return NextResponse.json({ complaint: updated });
}
