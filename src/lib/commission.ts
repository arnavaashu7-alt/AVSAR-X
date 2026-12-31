import {
  DEFAULT_COMMISSION_PCT,
  GST_RATE_PCT,
  MAX_COMMISSION_PCT,
  MIN_COMMISSION_PCT,
  PAYMENT_GATEWAY_FEE_PCT,
} from "./constants";

export interface CommissionBreakdown {
  grossCampaignValueInr: number;
  commissionRatePct: number;
  avsarxCommissionInr: number;
  gstOnCommissionInr: number;
  paymentProcessingFeeInr: number;
  gstOnPaymentFeeInr: number;
  totalDeductionsInr: number;
  netPayableToStartupInr: number;
}

export function clampCommissionRate(rate: number): number {
  if (!Number.isFinite(rate)) return DEFAULT_COMMISSION_PCT;
  return Math.min(MAX_COMMISSION_PCT, Math.max(MIN_COMMISSION_PCT, Math.round(rate * 100) / 100));
}

export function calculateCommissionBreakdown(
  grossAmountInr: number,
  commissionRatePct = DEFAULT_COMMISSION_PCT
): CommissionBreakdown {
  const gross = Math.max(0, Math.round(grossAmountInr));
  const rate = clampCommissionRate(commissionRatePct);

  const avsarxCommissionInr = Math.round((gross * rate) / 100);
  const gstOnCommissionInr = Math.round((avsarxCommissionInr * GST_RATE_PCT) / 100);

  const paymentProcessingFeeInr = Math.round((gross * PAYMENT_GATEWAY_FEE_PCT) / 100);
  const gstOnPaymentFeeInr = Math.round((paymentProcessingFeeInr * GST_RATE_PCT) / 100);

  const totalDeductionsInr =
    avsarxCommissionInr + gstOnCommissionInr + paymentProcessingFeeInr + gstOnPaymentFeeInr;
  const netPayableToStartupInr = Math.max(0, gross - totalDeductionsInr);

  return {
    grossCampaignValueInr: gross,
    commissionRatePct: rate,
    avsarxCommissionInr,
    gstOnCommissionInr,
    paymentProcessingFeeInr,
    gstOnPaymentFeeInr,
    totalDeductionsInr,
    netPayableToStartupInr,
  };
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
