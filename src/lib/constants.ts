export const PLATFORM_NAME = "Avsar-X";
export const PLATFORM_TAGLINE = "Invest in Verified Opportunities — Where Ideas Prove Demand.";
export const PLATFORM_POSITIONING = "Discover and Pre-Book Verified Products";
export const SUPERADMIN_EMAIL_DEFAULT = "arnavaashu7@gmail.com";

export const CATEGORIES = [
  "Smart Technology",
  "Home & Kitchen",
  "Eco & Solar",
  "Daily Utility",
  "Electronics",
  "Lifestyle",
] as const;

export type ProductCategory = (typeof CATEGORIES)[number];

export const ROLES = ["CUSTOMER", "FOUNDER", "ADMIN", "SUPERADMIN"] as const;
export type UserRole = (typeof ROLES)[number];

export const CAMPAIGN_STATUSES = [
  "DRAFT",
  "UNDER_VERIFICATION",
  "APPROVED",
  "LIVE",
  "SUCCESSFUL",
  "UNSUCCESSFUL",
  "REFUND_PROCESSING",
  "MANUFACTURING",
  "SHIPPED",
  "DELIVERED",
  "SUSPENDED",
  "CANCELLED",
] as const;

export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const BADGE_TYPES = [
  {
    key: "FOUNDER_VERIFIED",
    label: "Founder Verified",
    labelHi: "Founder Verified",
    description: "Identity verified via compliant partner/offline documentation and mobile/email check.",
  },
  {
    key: "BUSINESS_VERIFIED",
    label: "Business Verified",
    labelHi: "Business Verified",
    description: "PAN, registration certificate, address, and GST (where legally applicable) reviewed.",
  },
  {
    key: "PROTOTYPE_INSPECTED",
    label: "Prototype Inspected",
    labelHi: "Prototype Inspected",
    description: "Working prototype photos, demo video, and specification sheets reviewed by Avsar-X.",
  },
  {
    key: "MANUFACTURING_REVIEWED",
    label: "Manufacturing Plan Reviewed",
    labelHi: "Manufacturing Plan Reviewed",
    description: "Supplier quotes, BOM readiness, and production schedule audited before launch.",
  },
  {
    key: "DELIVERY_HISTORY",
    label: "Delivery History Established",
    labelHi: "Delivery History Established",
    description: "Startup has completed at least one verified prior pre-booking delivery cycle.",
  },
] as const;

export type BadgeKey = (typeof BADGE_TYPES)[number]["key"];

export const MILESTONE_STAGES = [
  { key: "PREPARATION", label: "Manufacturing Preparation" },
  { key: "MATERIAL_PROCUREMENT", label: "Material Procurement" },
  { key: "PRODUCTION_STARTED", label: "Production Started" },
  { key: "QUALITY_INSPECTION", label: "Quality Inspection" },
  { key: "PACKAGING", label: "Packaging" },
  { key: "SHIPPING", label: "Shipping" },
  { key: "DELIVERY", label: "Delivery" },
] as const;

export const DEFAULT_COMMISSION_PCT = 6.5;
export const MIN_COMMISSION_PCT = 5.0;
export const MAX_COMMISSION_PCT = 8.0;
export const PAYMENT_GATEWAY_FEE_PCT = 2.0; // Estimated sandbox PG fee, disclosed
export const GST_RATE_PCT = 18.0;

export const IS_SANDBOX = (process.env.APP_MODE ?? process.env.NEXT_PUBLIC_APP_MODE ?? "sandbox") !== "production";

export function isAdminRole(role?: string | null): boolean {
  return role === "ADMIN" || role === "SUPERADMIN";
}

export function isSuperAdminRole(role?: string | null): boolean {
  return role === "SUPERADMIN";
}

export function getSuperAdminEmail(): string {
  return (process.env.SUPERADMIN_EMAIL || SUPERADMIN_EMAIL_DEFAULT).trim().toLowerCase();
}
