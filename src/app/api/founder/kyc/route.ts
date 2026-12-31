import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { founderKycSchema } from "@/lib/validators";
import { encryptSensitive, maskAccountNumber, maskPan } from "@/lib/crypto";
import { writeAuditLog } from "@/lib/audit";

export async function GET() {
  const auth = await requireRole(["FOUNDER", "ADMIN", "SUPERADMIN"]);
  if ("error" in auth) return auth.error;

  const profile = await prisma.founderProfile.findUnique({
    where: { userId: auth.user.id },
    include: { businesses: { orderBy: { createdAt: "desc" } } },
  });

  return NextResponse.json({ profile });
}

export async function POST(req: Request) {
  const auth = await requireRole(["CUSTOMER", "FOUNDER", "ADMIN", "SUPERADMIN"]);
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = founderKycSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid KYC input" }, { status: 400 });
  }

  const d = parsed.data;
  if (d.gstRequired && (!d.gstNumber || d.gstNumber.length < 15)) {
    return NextResponse.json({ error: "Enter a valid 15-character GSTIN when GST registration is marked applicable." }, { status: 400 });
  }

  // Upgrade customer smoothly to founder ONLY if not already admin/superadmin
  if (auth.user.role === "CUSTOMER") {
    await prisma.user.update({ where: { id: auth.user.id }, data: { role: "FOUNDER" } });
  }

  const profile = await prisma.founderProfile.upsert({
    where: { userId: auth.user.id },
    update: {
      bio: d.bio,
      city: d.city,
      state: d.state,
      linkedinUrl: d.linkedinUrl || null,
      kycConsentAt: new Date(),
      identityMethod: d.identityMethod,
      identityStatus: "PENDING",
      encryptedIdRef: encryptSensitive(d.idReference),
      idLast4: d.idReference.slice(-4),
      overallStatus: "UNDER_REVIEW",
    },
    create: {
      userId: auth.user.id,
      bio: d.bio,
      city: d.city,
      state: d.state,
      linkedinUrl: d.linkedinUrl || null,
      kycConsentAt: new Date(),
      identityMethod: d.identityMethod,
      identityStatus: "PENDING",
      encryptedIdRef: encryptSensitive(d.idReference),
      idLast4: d.idReference.slice(-4),
      overallStatus: "UNDER_REVIEW",
    },
  });

  const business = await prisma.business.create({
    data: {
      founderId: profile.id,
      legalName: d.legalName,
      entityType: d.entityType,
      panEncrypted: encryptSensitive(d.pan),
      panMasked: maskPan(d.pan),
      cinOrRegNo: d.cinOrRegNo || null,
      gstRequired: d.gstRequired,
      gstNumber: d.gstRequired ? d.gstNumber || null : null,
      address: d.address,
      city: d.city,
      state: d.state,
      pincode: d.pincode,
      ownershipDetails: d.ownershipDetails,
      bankHolderName: d.bankHolderName,
      bankAccountMasked: maskAccountNumber(d.bankAccountNumber),
      bankIfsc: d.bankIfsc,
      verificationStatus: "PENDING",
    },
  });

  await writeAuditLog({
    actorId: auth.user.id,
    actorRole: auth.user.role,
    action: "FOUNDER_KYC_SUBMITTED",
    resource: "FounderProfile",
    resourceId: profile.id,
    details: { identityMethod: d.identityMethod, entityType: d.entityType, gstRequired: d.gstRequired },
  });

  return NextResponse.json({
    profile: {
      id: profile.id,
      overallStatus: profile.overallStatus,
      identityStatus: profile.identityStatus,
      idLast4: profile.idLast4,
    },
    business: {
      id: business.id,
      legalName: business.legalName,
      panMasked: business.panMasked,
      bankAccountMasked: business.bankAccountMasked,
      verificationStatus: business.verificationStatus,
    },
    message: "KYC & business profile submitted securely (encrypted). Awaiting human admin verification.",
  }, { status: 201 });
}
