import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import {
  hashPassword,
  verifyPassword,
  encryptSensitive,
  decryptSensitive,
  signWebhookPayload,
  verifyWebhookSignature,
  maskPan,
  maskAccountNumber,
} from "../src/lib/crypto";
import { calculateCommissionBreakdown } from "../src/lib/commission";

const prisma = new PrismaClient();

async function main() {
  console.log("Running Avsar-X V2 integrity & security checks...");

  // 1. Password hashing (scrypt + timing-safe compare)
  const hash = hashPassword("StrongPass@2027");
  assert.equal(verifyPassword("StrongPass@2027", hash), true, "Password should verify");
  assert.equal(verifyPassword("WrongPass@2027", hash), false, "Wrong password must fail");

  // 2. AES-256-GCM KYC encryption
  const secretPan = "AABCS1234F";
  const enc = encryptSensitive(secretPan);
  assert.notEqual(enc, secretPan, "Encrypted payload must not match plaintext");
  assert.equal(decryptSensitive(enc), secretPan, "Decryption must recover original PAN");
  assert.equal(maskPan(secretPan), "AA****234F");
  assert.equal(maskAccountNumber("50200012348891"), "XXXX-XXXX-8891");

  // 3. HMAC-SHA256 webhook verification
  const payload = JSON.stringify({ event: "payment.captured", amountInr: 6499 });
  const sig = signWebhookPayload(payload);
  assert.equal(verifyWebhookSignature(payload, sig), true, "Valid signature must pass");
  assert.equal(verifyWebhookSignature(payload, "deadbeef"), false, "Invalid signature must fail");

  // 4. Server-side commission math (default 6.5%, bounds 5–8%)
  const br = calculateCommissionBreakdown(100000, 6.5);
  assert.equal(br.avsarxCommissionInr, 6500);
  assert.equal(br.gstOnCommissionInr, 1170);
  assert.equal(br.paymentProcessingFeeInr, 2000);
  assert.equal(br.gstOnPaymentFeeInr, 360);
  assert.equal(br.netPayableToStartupInr, 89970);

  const clampedHigh = calculateCommissionBreakdown(100000, 20);
  assert.equal(clampedHigh.commissionRatePct, 8);
  const clampedLow = calculateCommissionBreakdown(100000, 1);
  assert.equal(clampedLow.commissionRatePct, 5);

  // 5. DB integrity: Superadmin exists & confirmedBookings match verified bookings
  const superAdmin = await prisma.user.findUnique({ where: { email: "arnavaashu7@gmail.com" } });
  assert.ok(superAdmin, "Superadmin arnavaashu7@gmail.com must exist");
  assert.equal(superAdmin.role, "SUPERADMIN", "Must hold SUPERADMIN role");

  const campaigns = await prisma.campaign.findMany({
    include: { bookings: { where: { status: "CONFIRMED" } } },
  });
  for (const c of campaigns) {
    const actualSum = c.bookings.reduce((s, b) => s + b.quantity, 0);
    assert.equal(
      c.confirmedBookings,
      actualSum,
      `Campaign ${c.id} confirmedBookings (${c.confirmedBookings}) must equal sum of CONFIRMED bookings (${actualSum})`
    );
  }

  console.log(`ALL CHECKS PASSED (${campaigns.length} campaigns reconciled, crypto/webhook/commission/RBAC verified).`);
}

main()
  .catch((e) => {
    console.error("Verification failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
