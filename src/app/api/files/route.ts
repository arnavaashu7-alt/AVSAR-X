import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { savePrivateFile } from "@/lib/storage";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";

const VALID_CATEGORIES = new Set([
  "KYC_ID", "BUSINESS_REG", "PAN", "GST", "BANK_PROOF", "PROTOTYPE", "MILESTONE_EVIDENCE",
]);

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const formData = await req.formData();
  const file = formData.get("file");
  const category = String(formData.get("category") || "KYC_ID");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }
  if (!VALID_CATEGORIES.has(category)) {
    return NextResponse.json({ error: "Invalid document category" }, { status: 400 });
  }

  try {
    const saved = await savePrivateFile(file);
    const record = await prisma.privateDocument.create({
      data: {
        ownerId: auth.user.id,
        storageKey: saved.storageKey,
        originalName: saved.originalName,
        mimeType: saved.mimeType,
        sizeBytes: saved.sizeBytes,
        category,
        accessScope: "OWNER_AND_ADMIN",
      },
      select: { id: true, originalName: true, category: true, sizeBytes: true, createdAt: true },
    });

    await writeAuditLog({
      actorId: auth.user.id,
      actorRole: auth.user.role,
      action: "PRIVATE_DOCUMENT_UPLOADED",
      resource: "PrivateDocument",
      resourceId: record.id,
      details: { category, sizeBytes: saved.sizeBytes },
    });

    return NextResponse.json({ document: record }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 400 }
    );
  }
}
