"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldCheck,
  Star,
  AlertTriangle,
  Lock,
  MessageSquare,
} from "lucide-react";
import { VerificationBadge } from "@/components/VerificationBadge";
import { StatusPill } from "@/components/StatusPill";
import { formatInr } from "@/lib/commission";
import { useApp } from "@/components/AppProvider";

type DetailPayload = {
  product: {
    id: string;
    slug: string;
    title: string;
    tagline: string;
    description: string;
    category: string;
    specs: Array<{ label: string; value: string }>;
    gallery: string[];
    prototypeNotes: string;
    demoVideoUrl: string | null;
    manufacturingPlan: string;
    estimatedDelivery: string;
    isDemoData: boolean;
    status: string;
    adminEditNote: string | null;
  };
  campaign: {
    id: string;
    priceInr: number;
    minBookingTarget: number;
    maxCapacity: number | null;
    confirmedBookings: number;
    progressPct: number;
    daysLeft: number;
    startDate: string;
    endDate: string;
    status: string;
    refundPolicy: string;
    cancellationPolicy: string;
    termsLockedAt: string | null;
    commissionRatePct: number;
    milestones: Array<{
      id: string;
      stage: string;
      title: string;
      description: string;
      evidenceNotes: string;
      trackingNumber: string | null;
      carrier: string | null;
      status: string;
      completedAt: string | null;
    }>;
  };
  trustProfile: {
    founderName: string;
    founderCity: string;
    founderState: string;
    founderBio: string;
    identityStatus: string;
    identityMethod: string;
    overallStatus: string;
    verifiedAt: string | null;
    business: {
      legalName: string;
      entityType: string;
      city: string;
      state: string;
      gstRequired: boolean;
      verificationStatus: string;
      verifiedAt: string | null;
    } | null;
    badges: Array<{ id: string; badgeType: string; status: string; evidenceNotes: string; reviewedAt: string | null }>;
    priorCampaigns: number;
    priorDeliveries: number;
    reportedIssues: number;
  };
  reviews: Array<{
    id: string;
    rating: number;
    comment: string;
    authorName: string;
    authorColor: string;
    founderReply: string | null;
    founderRepliedAt: string | null;
    createdAt: string;
  }>;
  saved: boolean;
  eligibleBookingId: string | null;
};

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const { user, t } = useApp();
  const [data, setData] = useState<DetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [saved, setSaved] = useState(false);

  // Pre-booking sandbox form
  const [quantity, setQuantity] = useState(1);
  const [method, setMethod] = useState<"UPI" | "CARD" | "NETBANKING">("UPI");
  const [simulateOutcome, setSimulateOutcome] = useState<"SUCCESS" | "FAILED">("SUCCESS");
  const [shippingName, setShippingName] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [shippingLine1, setShippingLine1] = useState("");
  const [shippingCity, setShippingCity] = useState("Bengaluru");
  const [shippingState, setShippingState] = useState("Karnataka");
  const [shippingPincode, setShippingPincode] = useState("560001");
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingMsg, setBookingMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/products/${params.slug}`, { cache: "no-store" });
    if (res.ok) {
      const json: DetailPayload = await res.json();
      setData(json);
      setSaved(json.saved);
    } else {
      setData(null);
    }
    setLoading(false);
  }, [params.slug]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (user) {
      setShippingName((v) => v || user.name);
      setShippingPhone((v) => v || user.phone || "9876543210");
    }
  }, [user]);

  const toggleSave = async () => {
    if (!user || !data) return;
    const res = await fetch(`/api/products/${data.product.slug}/save`, { method: "POST" });
    if (res.ok) {
      const json = await res.json();
      setSaved(json.saved);
    }
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setBookingBusy(true);
    setBookingMsg(null);
    const idempotencyKey = `ui-${data.campaign.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: data.campaign.id,
          quantity,
          method,
          idempotencyKey,
          simulateOutcome,
          shippingName,
          shippingPhone,
          shippingLine1,
          shippingCity,
          shippingState,
          shippingPincode,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setBookingMsg({
          type: "ok",
          text: `${json.message} Booking Code: ${json.booking?.bookingCode} | Receipt: ${json.payment?.receiptNumber}`,
        });
        await load();
      } else {
        setBookingMsg({ type: "err", text: json.message || json.error || "Booking failed." });
        await load();
      }
    } catch {
      setBookingMsg({ type: "err", text: "Network error while creating sandbox booking." });
    } finally {
      setBookingBusy(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.eligibleBookingId) return;
    setReviewMsg(null);
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: data.product.id,
        bookingId: data.eligibleBookingId,
        rating,
        comment,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setReviewMsg("Verified booking review posted!");
      setComment("");
      await load();
    } else {
      setReviewMsg(json.error || "Unable to post review.");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-28 text-sm text-muted gap-2">
        <Loader2 className="h-5 w-5 animate-spin text-accent" /> Loading campaign...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold">Campaign not found</h1>
        <Link href="/explore" className="mt-4 inline-block text-sm text-accent hover:underline">
          ← Return to Explore Products
        </Link>
      </div>
    );
  }

  const { product, campaign, trustProfile, reviews } = data;
  const approvedBadges = trustProfile.badges.filter((b) => b.status === "APPROVED");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-accent transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("detail.back")}
        </Link>
        <div className="flex items-center gap-2">
          {product.isDemoData && (
            <span className="rounded-full border border-accent-warm/40 bg-accent-warm/10 px-2.5 py-0.5 font-mono text-[10px] text-accent-warm">
              DEMO DATA
            </span>
          )}
          <StatusPill status={campaign.status} />
        </div>
      </div>

      {product.adminEditNote && (
        <div className="mb-6 rounded-xl border border-accent/35 bg-accent/10 px-4 py-3 text-xs text-accent flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{product.adminEditNote}</span>
        </div>
      )}

      {/* Split-Pane Layout + Sticky Right Action Rail */}
      <div className="grid gap-8 lg:grid-cols-[1.45fr_0.95fr] lg:items-start">
        {/* LEFT MAIN COLUMN */}
        <div className="space-y-8 min-w-0">
          {/* Gallery */}
          <div className="space-y-3">
            <div className="overflow-hidden rounded-2xl border border-line bg-surface aspect-[16/10]">
              <img
                src={product.gallery[activeImage] || "/products/smart-tech.svg"}
                alt={product.title}
                className="h-full w-full object-cover"
              />
            </div>
            {product.gallery.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {product.gallery.map((img, i) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border ${
                      activeImage === i ? "border-accent" : "border-line opacity-65 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt={`${product.title} ${i + 1}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title & Description */}
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-accent">
              {product.category} · {trustProfile.business?.legalName || trustProfile.founderName}
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              {product.title}
            </h1>
            <p className="mt-2 text-base text-muted">{product.tagline}</p>

            {approvedBadges.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {approvedBadges.map((b) => (
                  <VerificationBadge key={b.id} badgeType={b.badgeType} />
                ))}
              </div>
            )}

            <p className="mt-6 text-sm leading-relaxed text-ink/90 whitespace-pre-line">
              {product.description}
            </p>
          </div>

          {/* Specifications */}
          <div className="rounded-2xl border border-line bg-surface p-6">
            <h2 className="font-display text-lg font-bold mb-4">{t("detail.specs")}</h2>
            {product.specs.length === 0 ? (
              <p className="text-sm text-muted">Specifications will be updated post-verification.</p>
            ) : (
              <dl className="grid gap-3 sm:grid-cols-2">
                {product.specs.map((s) => (
                  <div key={s.label} className="rounded-xl border border-line bg-bg/60 p-3">
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-muted">
                      {s.label}
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-ink">{s.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="mt-4 border-t border-line pt-4 grid gap-3 sm:grid-cols-2 text-xs text-muted">
              <div>
                <span className="font-mono uppercase text-[10px] text-accent">Prototype Notes</span>
                <p className="mt-1">{product.prototypeNotes}</p>
              </div>
              <div>
                <span className="font-mono uppercase text-[10px] text-accent">Manufacturing Plan</span>
                <p className="mt-1">{product.manufacturingPlan}</p>
              </div>
            </div>
          </div>

          {/* Avsar-X Trust Profile */}
          <div className="rounded-2xl border border-accent/30 bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-accent" />
                <h2 className="font-display text-lg font-bold">{t("detail.founderTrust")}</h2>
              </div>
              <StatusPill status={trustProfile.overallStatus} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 text-sm">
              <div className="rounded-xl border border-line bg-bg/60 p-4">
                <p className="font-mono text-[10px] uppercase text-muted">Founder</p>
                <p className="mt-1 font-semibold text-ink">{trustProfile.founderName}</p>
                <p className="text-xs text-muted">{trustProfile.founderCity}, {trustProfile.founderState}</p>
                <p className="mt-2 text-xs text-muted leading-relaxed">{trustProfile.founderBio}</p>
              </div>
              <div className="rounded-xl border border-line bg-bg/60 p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted">Business Entity</span>
                  <span className="font-medium text-ink">{trustProfile.business?.legalName || "Pending"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Identity Method</span>
                  <span className="font-mono text-ink">{trustProfile.identityMethod}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">GST Applicable</span>
                  <span className="text-ink">{trustProfile.business?.gstRequired ? "Yes" : "Not required (threshold)"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Prior Campaigns / Delivered</span>
                  <span className="font-mono text-ink">{trustProfile.priorCampaigns} / {trustProfile.priorDeliveries}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Reported Issues</span>
                  <span className="font-mono text-ink">{trustProfile.reportedIssues}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Verification Date</span>
                  <span className="font-mono text-ink">
                    {trustProfile.verifiedAt ? trustProfile.verifiedAt.slice(0, 10) : "Pending"}
                  </span>
                </div>
              </div>
            </div>
            <p className="mt-4 text-[11px] text-muted">
              Transparency note: Avsar-X does not publish synthetic trust scores. Verification confirms reviewed documentation at the time of inspection and does not guarantee delivery.
            </p>
          </div>

          {/* Manufacturing Milestones */}
          <div className="rounded-2xl border border-line bg-surface p-6">
            <h2 className="font-display text-lg font-bold mb-4">{t("detail.milestones")}</h2>
            <div className="space-y-3">
              {campaign.milestones.map((m, idx) => (
                <div
                  key={m.id}
                  className="flex gap-3 rounded-xl border border-line bg-bg/60 p-3.5"
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                      m.status === "COMPLETED"
                        ? "bg-success/20 text-success"
                        : m.status === "IN_PROGRESS"
                        ? "bg-accent/20 text-accent"
                        : "bg-surface-2 text-muted"
                    }`}
                  >
                    {m.status === "COMPLETED" ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-ink">{m.title}</h3>
                      <StatusPill status={m.status} />
                    </div>
                    <p className="mt-1 text-xs text-muted">{m.description}</p>
                    {m.evidenceNotes && (
                      <p className="mt-1 font-mono text-[11px] text-accent">Evidence: {m.evidenceNotes}</p>
                    )}
                    {m.trackingNumber && (
                      <p className="mt-1 font-mono text-[11px] text-cta">
                        Tracking: {m.carrier ? `${m.carrier} · ` : ""}{m.trackingNumber}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Policies */}
          <div className="rounded-2xl border border-line bg-surface p-6 space-y-4">
            <h2 className="font-display text-lg font-bold">{t("detail.policies")}</h2>
            <div className="grid gap-4 sm:grid-cols-2 text-sm text-muted">
              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-accent mb-1">
                  Refund Policy
                </h3>
                <p className="text-xs leading-relaxed">{campaign.refundPolicy}</p>
              </div>
              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-accent mb-1">
                  Cancellation Policy
                </h3>
                <p className="text-xs leading-relaxed">{campaign.cancellationPolicy}</p>
              </div>
            </div>
          </div>

          {/* Verified Reviews */}
          <div className="rounded-2xl border border-line bg-surface p-6">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="h-5 w-5 text-accent" />
              <h2 className="font-display text-lg font-bold">{t("detail.reviews")}</h2>
              <span className="font-mono text-xs text-muted">({reviews.length})</span>
            </div>

            {data.eligibleBookingId && (
              <form onSubmit={handleReviewSubmit} className="mb-6 rounded-xl border border-accent/30 bg-bg/60 p-4 space-y-3">
                <p className="text-xs font-semibold text-accent">
                  You have a verified booking — share honest feedback:
                </p>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className={`p-1 ${n <= rating ? "text-accent-warm" : "text-muted"}`}
                    >
                      <Star className="h-5 w-5 fill-current" />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Write your verified-booking feedback (min 10 chars)..."
                  className="w-full rounded-lg border border-line bg-surface p-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-accent px-4 py-2 text-xs font-bold text-bg"
                >
                  Submit Verified Review
                </button>
                {reviewMsg && <p className="text-xs text-cta">{reviewMsg}</p>}
              </form>
            )}

            {reviews.length === 0 ? (
              <p className="text-sm text-muted">No verified-booking reviews yet.</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((r) => (
                  <div key={r.id} className="rounded-xl border border-line bg-bg/60 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold text-bg"
                          style={{ backgroundColor: r.authorColor }}
                        >
                          {r.authorName[0]?.toUpperCase()}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-ink">{r.authorName}</p>
                          <p className="font-mono text-[10px] text-success">Verified Booking</p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-0.5 text-accent-warm font-mono text-xs">
                        <Star className="h-3.5 w-3.5 fill-current" /> {r.rating}/5
                      </span>
                    </div>
                    <p className="mt-2.5 text-sm text-ink/90">{r.comment}</p>
                    {r.founderReply && (
                      <div className="mt-3 rounded-lg border-l-2 border-accent bg-surface px-3 py-2 text-xs">
                        <span className="font-mono text-[10px] uppercase text-accent">Founder Reply</span>
                        <p className="mt-1 text-muted">{r.founderReply}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT STICKY PRE-BOOKING RAIL */}
        <aside className="lg:sticky lg:top-24 space-y-4">
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                  Pre-Booking Price
                </p>
                <p className="mt-1 font-mono text-3xl font-bold text-ink">
                  {formatInr(campaign.priceInr)}
                </p>
              </div>
              {user && (
                <button
                  type="button"
                  onClick={toggleSave}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                    saved
                      ? "border-accent bg-accent/15 text-accent"
                      : "border-line text-muted hover:text-ink"
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {saved ? t("detail.saved") : t("detail.save")}
                </button>
              )}
            </div>

            <div className="mt-5 space-y-2">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-accent to-cta"
                  style={{ width: `${Math.min(100, Math.max(campaign.confirmedBookings > 0 ? 4 : 0, campaign.progressPct))}%` }}
                />
              </div>
              <div className="flex justify-between font-mono text-xs">
                <span>
                  <strong className="text-cta">{campaign.confirmedBookings}</strong> /{" "}
                  {campaign.minBookingTarget} confirmed
                </span>
                <span className="text-muted">{campaign.progressPct}%</span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-line bg-bg/60 p-3 text-xs">
              <div>
                <p className="font-mono text-[10px] uppercase text-muted">Time Left</p>
                <p className="mt-1 inline-flex items-center gap-1 font-semibold text-ink">
                  <Clock className="h-3.5 w-3.5 text-accent" />
                  {campaign.daysLeft > 0 ? `${campaign.daysLeft} days` : "Ended"}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase text-muted">Est. Delivery</p>
                <p className="mt-1 font-semibold text-ink">{product.estimatedDelivery}</p>
              </div>
            </div>

            {campaign.termsLockedAt && (
              <p className="mt-3 flex items-center gap-1.5 font-mono text-[10px] text-muted">
                <Lock className="h-3 w-3 text-accent" />
                Terms locked on {campaign.termsLockedAt.slice(0, 10)} (commission: {campaign.commissionRatePct}%)
              </p>
            )}

            <div className="mt-5 border-t border-line pt-5">
              {campaign.status !== "LIVE" ? (
                <div className="rounded-xl border border-accent-warm/30 bg-accent-warm/10 p-4 text-xs text-accent-warm">
                  Pre-bookings are currently closed for this campaign (status:{" "}
                  <strong>{campaign.status.replace(/_/g, " ")}</strong>).
                </div>
              ) : !user ? (
                <Link
                  href="/auth/login"
                  className="cta-sweep-btn flex w-full items-center justify-center rounded-full bg-cta px-5 py-3 text-sm font-bold text-cta-ink"
                >
                  {t("detail.loginToBook")}
                </Link>
              ) : (
                <form onSubmit={handleBook} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block text-xs">
                      <span className="text-muted">{t("detail.quantity")}</span>
                      <select
                        value={quantity}
                        onChange={(e) => setQuantity(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-line bg-bg px-2.5 py-2 text-sm text-ink"
                      >
                        {[1, 2, 3, 4, 5].map((q) => (
                          <option key={q} value={q}>{q} unit{q > 1 ? "s" : ""}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs">
                      <span className="text-muted">{t("detail.paymentMethod")}</span>
                      <select
                        value={method}
                        onChange={(e) => setMethod(e.target.value as "UPI" | "CARD" | "NETBANKING")}
                        className="mt-1 w-full rounded-lg border border-line bg-bg px-2.5 py-2 text-sm text-ink"
                      >
                        <option value="UPI">UPI</option>
                        <option value="CARD">Card</option>
                        <option value="NETBANKING">Net Banking</option>
                      </select>
                    </label>
                  </div>

                  <div className="space-y-2 text-xs">
                    <input
                      required
                      placeholder="Full recipient name"
                      value={shippingName}
                      onChange={(e) => setShippingName(e.target.value)}
                      className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-ink"
                    />
                    <input
                      required
                      placeholder="Mobile number"
                      value={shippingPhone}
                      onChange={(e) => setShippingPhone(e.target.value)}
                      className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-ink"
                    />
                    <input
                      required
                      placeholder="Delivery address line"
                      value={shippingLine1}
                      onChange={(e) => setShippingLine1(e.target.value)}
                      className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-ink"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        required
                        placeholder="City"
                        value={shippingCity}
                        onChange={(e) => setShippingCity(e.target.value)}
                        className="rounded-lg border border-line bg-bg px-2.5 py-2 text-ink"
                      />
                      <input
                        required
                        placeholder="State"
                        value={shippingState}
                        onChange={(e) => setShippingState(e.target.value)}
                        className="rounded-lg border border-line bg-bg px-2.5 py-2 text-ink"
                      />
                      <input
                        required
                        placeholder="Pincode"
                        value={shippingPincode}
                        onChange={(e) => setShippingPincode(e.target.value)}
                        className="rounded-lg border border-line bg-bg px-2.5 py-2 text-ink"
                      />
                    </div>
                  </div>

                  <label className="block rounded-lg border border-accent-warm/30 bg-accent-warm/10 p-2.5 text-[11px] text-accent-warm">
                    <span className="font-mono uppercase">Sandbox Payment Simulation</span>
                    <select
                      value={simulateOutcome}
                      onChange={(e) => setSimulateOutcome(e.target.value as "SUCCESS" | "FAILED")}
                      className="mt-1 w-full rounded border border-accent-warm/30 bg-bg px-2 py-1 text-xs text-ink"
                    >
                      <option value="SUCCESS">Simulate Successful Webhook Capture</option>
                      <option value="FAILED">Simulate Failed Payment (Count Stays Unchanged)</option>
                    </select>
                  </label>

                  <div className="flex items-center justify-between text-sm font-semibold pt-1">
                    <span className="text-muted">{t("detail.totalPayable")}</span>
                    <span className="font-mono text-ink">{formatInr(campaign.priceInr * quantity)}</span>
                  </div>

                  <button
                    type="submit"
                    disabled={bookingBusy}
                    className="cta-sweep-btn flex w-full items-center justify-center gap-2 rounded-full bg-cta px-5 py-3 text-sm font-bold text-cta-ink disabled:opacity-60"
                  >
                    {bookingBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                    {t("detail.prebookCta")}
                  </button>

                  {bookingMsg && (
                    <div
                      className={`rounded-lg border p-3 text-xs ${
                        bookingMsg.type === "ok"
                          ? "border-success/40 bg-success/10 text-success"
                          : "border-danger/40 bg-danger/10 text-danger"
                      }`}
                    >
                      {bookingMsg.text}
                    </div>
                  )}
                </form>
              )}
            </div>
          </div>

          <p className="px-2 text-[11px] leading-relaxed text-muted">
            Disclaimer: Pre-booking validates demand for a physical product. Prices and booking counts are enforced server-side. No real money is processed in sandbox mode.
          </p>
        </aside>
      </div>
    </div>
  );
}
