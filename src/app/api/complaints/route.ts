import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { complaintCreateSchema } from "@/lib/validators";
import { isAdminRole } from "@/lib/constants";
import { writeAuditLog } from "@/lib/audit";
import crypto from "crypto";

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const complaints = await prisma.complaint.findMany({
    where: isAdminRole(auth.user.role) ? undefined : { userId: auth.user.id },
    include: { author: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ complaints });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = complaintCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }

  const ticketCode = `TKT-AVX-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const complaint = await prisma.complaint.create({
    data: {
      ticketCode,
      userId: auth.user.id,
      targetType: parsed.data.targetType,
      targetId: parsed.data.targetId || null,
      subject: parsed.data.subject,
      description: parsed.data.description,
      status: "OPEN",
    },
  });

  await writeAuditLog({
    actorId: auth.user.id,
    actorRole: auth.user.role,
    action: "COMPLAINT_CREATED",
    resource: "Complaint",
    resourceId: complaint.id,
    details: { ticketCode, targetType: parsed.data.targetType },
  });

  return NextResponse.json({ complaint }, { status: 201 });
}
