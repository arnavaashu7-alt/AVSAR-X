import { z } from "zod";
import { CATEGORIES, MAX_COMMISSION_PCT, MIN_COMMISSION_PCT } from "./constants";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address").max(160),
  phone: z.string().trim().regex(/^[0-9+\-\s]{8,15}$/, "Enter a valid phone number").optional().or(z.literal("")),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  role: z.enum(["CUSTOMER", "FOUNDER"]).default("CUSTOMER"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const founderKycSchema = z.object({
  bio: z.string().trim().min(20, "Bio should be at least 20 characters").max(1000),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  linkedinUrl: z.string().trim().url("Enter a valid URL").optional().or(z.literal("")),
  identityMethod: z.enum(["OFFLINE_AADHAAR_XML", "DIGILOCKER_PARTNER", "ALTERNATIVE_ID"]),
  idReference: z.string().trim().min(4, "Reference ID required (no biometrics or raw full Aadhaar)").max(40),
  consentGiven: z.literal(true, {
    errorMap: () => ({ message: "Explicit DPDP consent is required before submitting KYC" }),
  }),
  legalName: z.string().trim().min(2).max(120),
  entityType: z.enum(["SOLE_PROPRIETORSHIP", "LLP", "PRIVATE_LIMITED", "OPC", "PARTNERSHIP"]),
  pan: z.string().trim().toUpperCase().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Enter a valid 10-character PAN (e.g., ABCDE1234F)"),
  cinOrRegNo: z.string().trim().max(40).optional().or(z.literal("")),
  gstRequired: z.boolean().default(false),
  gstNumber: z.string().trim().toUpperCase().max(20).optional().or(z.literal("")),
  address: z.string().trim().min(5).max(200),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit Indian pincode"),
  ownershipDetails: z.string().trim().min(5).max(400),
  bankHolderName: z.string().trim().min(2).max(100),
  bankAccountNumber: z.string().trim().regex(/^[0-9]{9,18}$/, "Enter a valid bank account number (9–18 digits)"),
  bankIfsc: z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter a valid 11-character IFSC code"),
});

export const productCreateSchema = z.object({
  title: z.string().trim().min(4, "Title must be at least 4 characters").max(100),
  tagline: z.string().trim().min(10).max(160),
  description: z.string().trim().min(30).max(4000),
  category: z.enum(CATEGORIES),
  priceInr: z.number().int().min(199).max(500000),
  minBookingTarget: z.number().int().min(5).max(50000),
  maxCapacity: z.number().int().min(5).max(100000).optional().nullable(),
  durationDays: z.number().int().min(7).max(120).default(45),
  estimatedDelivery: z.string().trim().min(3).max(60),
  prototypeNotes: z.string().trim().min(10).max(1500),
  demoVideoUrl: z.string().trim().url().optional().or(z.literal("")),
  manufacturingPlan: z.string().trim().min(10).max(2000),
  refundPolicy: z.string().trim().min(10).max(1000),
  cancellationPolicy: z.string().trim().min(10).max(1000),
  specs: z.array(z.object({ label: z.string().trim().min(1), value: z.string().trim().min(1) })).max(20).optional(),
});

export const adminPostEditSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  tagline: z.string().trim().min(5).max(180).optional(),
  description: z.string().trim().min(10).max(5000).optional(),
  category: z.enum(CATEGORIES).optional(),
  estimatedDelivery: z.string().trim().min(2).max(60).optional(),
  productStatus: z.enum(["DRAFT", "UNDER_VERIFICATION", "APPROVED", "REJECTED", "SUSPENDED"]).optional(),
  campaignStatus: z.enum([
    "DRAFT", "UNDER_VERIFICATION", "APPROVED", "LIVE", "SUCCESSFUL", "UNSUCCESSFUL",
    "REFUND_PROCESSING", "MANUFACTURING", "SHIPPED", "DELIVERED", "SUSPENDED", "CANCELLED",
  ]).optional(),
  priceInr: z.number().int().min(100).max(1000000).optional(),
  minBookingTarget: z.number().int().min(1).max(100000).optional(),
  isFeatured: z.boolean().optional(),
  reason: z.string().trim().min(5, "Documented reason required for audit trail").max(500),
});

export const bookingCreateSchema = z.object({
  campaignId: z.string().min(1),
  quantity: z.number().int().min(1).max(5).default(1),
  method: z.enum(["UPI", "CARD", "NETBANKING"]),
  idempotencyKey: z.string().min(8).max(120),
  simulateOutcome: z.enum(["SUCCESS", "FAILED"]).default("SUCCESS"),
  shippingName: z.string().trim().min(2).max(80),
  shippingPhone: z.string().trim().min(8).max(15),
  shippingLine1: z.string().trim().min(5).max(200),
  shippingCity: z.string().trim().min(2).max(60),
  shippingState: z.string().trim().min(2).max(60),
  shippingPincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Valid 6-digit pincode required"),
});

export const reviewCreateSchema = z.object({
  productId: z.string().min(1),
  bookingId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(10, "Review must be at least 10 characters").max(1200),
});

export const complaintCreateSchema = z.object({
  targetType: z.enum(["PRODUCT", "CAMPAIGN", "BOOKING", "PAYMENT", "FOUNDER", "PLATFORM"]),
  targetId: z.string().optional(),
  subject: z.string().trim().min(5).max(120),
  description: z.string().trim().min(15).max(2000),
});

export const commissionSettingSchema = z.object({
  commissionRatePct: z.number().min(MIN_COMMISSION_PCT).max(MAX_COMMISSION_PCT),
  reason: z.string().trim().min(5).max(300),
});

export const milestoneUpdateSchema = z.object({
  stage: z.enum([
    "PREPARATION", "MATERIAL_PROCUREMENT", "PRODUCTION_STARTED",
    "QUALITY_INSPECTION", "PACKAGING", "SHIPPING", "DELIVERY",
  ]),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(5).max(1000),
  evidenceNotes: z.string().trim().max(1000).optional().default(""),
  trackingNumber: z.string().trim().max(80).optional().or(z.literal("")),
  carrier: z.string().trim().max(80).optional().or(z.literal("")),
  status: z.enum(["UPCOMING", "IN_PROGRESS", "COMPLETED"]),
});
