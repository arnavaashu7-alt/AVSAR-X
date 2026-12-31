"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ShieldCheck,
  PlusCircle,
  Package,
  Truck,
  Upload,
  Loader2,
  BarChart3,
} from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { StatusPill } from "@/components/StatusPill";
import { useApp } from "@/components/AppProvider";
import { CATEGORIES, MILESTONE_STAGES } from "@/lib/constants";
import { formatInr, type CommissionBreakdown } from "@/lib/commission";

type FounderData = {
  profile: {
    id: string;
    bio: string;
    city: string;
    state: string;
    identityMethod: string;
    identityStatus: string;
    idLast4: string | null;
    overallStatus: string;
    reviewerNotes: string | null;
    businesses: Array<{
      id: string;
      legalName: string;
      entityType: string;
      panMasked: string | null;
      gstRequired: boolean;
      gstNumber: string | null;
      bankAccountMasked: string | null;
      verificationStatus: string;
    }>;
  } | null;
  products: Array<{
    id: string;
    slug: string;
    title: string;
    category: string;
    status: string;
    campaign: {
      id: string;
      priceInr: number;
      minBookingTarget: number;
      confirmedBookings: number;
      status: string;
      milestones: Array<{ id: string; stage: string; title: string; status: string; evidenceNotes: string; trackingNumber: string | null }>;
    } | null;
    commissionBreakdown: CommissionBreakdown;
  }>;
  privateDocs: Array<{ id: string; originalName: string; category: string; sizeBytes: number; createdAt: string }>;
  commissionRatePct: number;
  analytics: {
    totalProducts: number;
    totalConfirmedUnits: number;
    totalGrossConfirmedInr: number;
    projectedOverallBreakdown: CommissionBreakdown;
  };
};

export default function FounderDashboardPage() {
  const { user, refreshUser } = useApp();
  const [tab, setTab] = useState("overview");
  const [data, setData] = useState<FounderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // KYC form
  const [kyc, setKyc] = useState({
    bio: "",
    city: "Pune",
    state: "Maharashtra",
    linkedinUrl: "",
    identityMethod: "DIGILOCKER_PARTNER",
    idReference: "",
    consentGiven: false,
    legalName: "",
    entityType: "PRIVATE_LIMITED",
    pan: "",
    cinOrRegNo: "",
    gstRequired: false,
    gstNumber: "",
    address: "",
    pincode: "411001",
    ownershipDetails: "",
    bankHolderName: "",
    bankAccountNumber: "",
    bankIfsc: "HDFC0001234",
  });

  // New product form
  const [prod, setProd] = useState({
    title: "",
    tagline: "",
    description: "",
    category: "Smart Technology",
    priceInr: 2499,
    minBookingTarget: 50,
    durationDays: 45,
    estimatedDelivery: "Q3 2027",
    prototypeNotes: "",
    manufacturingPlan: "",
    refundPolicy: "Full refund initiated via approved payment-partner flow if booking target is not reached.",
    cancellationPolicy: "Free cancellation prior to campaign success declaration/lock.",
  });

  // Milestone form
  const [msCampaignId, setMsCampaignId] = useState("");
  const [msStage, setMsStage] = useState("PRODUCTION_STARTED");
  const [msTitle, setMsTitle] = useState("Pilot Batch Update");
  const [msDesc, setMsDesc] = useState("");
  const [msEvidence, setMsEvidence] = useState("");
  const [msTracking, setMsTracking] = useState("");
  const [msCarrier, setMsCarrier] = useState("");
  const [msStatus, setMsStatus] = useState("IN_PROGRESS");

  // Upload state
  const [uploadCat, setUploadCat] = useState("PROTOTYPE");

  const load = useCallback(async () => {
    const res = await fetch("/api/founder/dashboard", { cache: "no-store" });
    if (res.ok) {
      const json: FounderData = await res.json();
      setData(json);
      if (json.products[0]?.campaign?.id && !msCampaignId) {
        setMsCampaignId(json.products[0].campaign.id);
      }
    }
    setLoading(false);
  }, [msCampaignId]);

  useEffect(() => {
    if (user && (user.role === "FOUNDER" || user.role === "ADMIN" || user.role === "SUPERADMIN")) {
      load();
    } else {
      setLoading(false);
    }
  }, [user, load]);

  const submitKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/founder/kyc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(kyc),
    });
    const json = await res.json();
    if (res.ok) {
      setMsg({ type: "ok", text: json.message });
      await refreshUser();
      await load();
    } else {
      setMsg({ type: "err", text: json.error || "KYC submission failed" });
    }
  };

  const submitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...prod,
        priceInr: Number(prod.priceInr),
        minBookingTarget: Number(prod.minBookingTarget),
        durationDays: Number(prod.durationDays),
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setMsg({ type: "ok", text: `Product "${json.product.title}" submitted for admin verification!` });
      setProd({ ...prod, title: "", tagline: "", description: "", prototypeNotes: "", manufacturingPlan: "" });
      setTab("campaigns");
      await load();
    } else {
      setMsg({ type: "err", text: json.error || "Submission failed" });
    }
  };

  const submitMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/founder/milestones", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        campaignId: msCampaignId,
        stage: msStage,
        title: msTitle,
        description: msDesc,
        evidenceNotes: msEvidence,
        trackingNumber: msTracking,
        carrier: msCarrier,
        status: msStatus,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setMsg({ type: "ok", text: "Milestone updated & confirmed backers notified." });
      setMsDesc("");
      setMsEvidence("");
      await load();
    } else {
      setMsg({ type: "err", text: json.error || "Failed to update milestone." });
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsg(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("category", uploadCat);
    const res = await fetch("/api/files", { method: "POST", body: fd });
    const json = await res.json();
    if (res.ok) {
      setMsg({ type: "ok", text: `Encrypted vault upload saved: ${json.document.originalName}` });
      await load();
    } else {
      setMsg({ type: "err", text: json.error || "Upload failed" });
    }
    e.target.value = "";
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Sign in to access the Founder Console</h1>
        <Link href="/auth/login" className="inline-flex rounded-full bg-cta px-6 py-2.5 text-sm font-bold text-cta-ink">
          Login / Register as Founder
        </Link>
      </div>
    );
  }

  return (
    <DashboardShell
      title="Founder Console"
      subtitle="Complete compliant KYC, submit verified prototypes, track commission breakdown, and publish manufacturing milestones."
      roleLabel={`ROLE: ${user.role}`}
      activeTab={tab}
      onSelectTab={setTab}
      tabs={[
        { id: "overview", label: "Analytics & Payouts", icon: <BarChart3 className="h-4 w-4" /> },
        { id: "kyc", label: "KYC & Business", icon: <ShieldCheck className="h-4 w-4" /> },
        { id: "submit", label: "List New Product", icon: <PlusCircle className="h-4 w-4" /> },
        { id: "campaigns", label: "My Campaigns", badge: data?.products.length, icon: <Package className="h-4 w-4" /> },
        { id: "milestones", label: "Milestones", icon: <Truck className="h-4 w-4" /> },
        { id: "vault", label: "Private Vault", badge: data?.privateDocs.length, icon: <Upload className="h-4 w-4" /> },
      ]}
    >
      {msg && (
        <div
          className={`mb-4 rounded-xl border px-4 py-2.5 text-xs ${
            msg.type === "ok"
              ? "border-success/40 bg-success/10 text-success"
              : "border-danger/40 bg-danger/10 text-danger"
          }`}
        >
          {msg.text}
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin text-accent" /> Loading Founder Console...
        </div>
      ) : tab === "overview" ? (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              { label: "KYC Status", val: data?.profile?.overallStatus ?? "NOT SUBMITTED" },
              { label: "Submitted Products", val: String(data?.analytics.totalProducts ?? 0) },
              { label: "Confirmed Units", val: String(data?.analytics.totalConfirmedUnits ?? 0) },
              { label: "Commission Rate", val: `${data?.commissionRatePct ?? 6.5}%` },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-line bg-bg/60 p-4">
                <p className="font-mono text-[10px] uppercase text-muted">{k.label}</p>
                <p className="mt-1.5 font-mono text-lg font-bold text-ink">{k.val}</p>
              </div>
            ))}
          </div>

          {data?.analytics.projectedOverallBreakdown && (
            <div className="rounded-xl border border-line bg-bg/60 p-5 space-y-2 text-xs font-mono">
              <h3 className="font-display text-base font-bold text-ink mb-2">
                Server-Side Commission Breakdown (Confirmed Sandbox Bookings)
              </h3>
              <div className="flex justify-between"><span className="text-muted">Gross Confirmed Value</span><span>{formatInr(data.analytics.projectedOverallBreakdown.grossCampaignValueInr)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Avsar-X Commission ({data.analytics.projectedOverallBreakdown.commissionRatePct}%)</span><span className="text-accent-warm">- {formatInr(data.analytics.projectedOverallBreakdown.avsarxCommissionInr)}</span></div>
              <div className="flex justify-between"><span className="text-muted">GST on Commission (18%)</span><span>- {formatInr(data.analytics.projectedOverallBreakdown.gstOnCommissionInr)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Payment Processing Fee (est. 2% + 18% GST)</span><span>- {formatInr(data.analytics.projectedOverallBreakdown.paymentProcessingFeeInr + data.analytics.projectedOverallBreakdown.gstOnPaymentFeeInr)}</span></div>
              <div className="flex justify-between border-t border-line pt-2 text-sm font-bold text-cta">
                <span>Projected Net Payable to Startup</span>
                <span>{formatInr(data.analytics.projectedOverallBreakdown.netPayableToStartupInr)}</span>
              </div>
            </div>
          )}
        </div>
      ) : tab === "kyc" ? (
        <div className="space-y-6">
          {data?.profile && (
            <div className="rounded-xl border border-accent/30 bg-bg/60 p-4 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-ink">Current Verification Status</span>
                <StatusPill status={data.profile.overallStatus} />
              </div>
              <p className="text-muted">
                Identity: {data.profile.identityMethod} (ref ****{data.profile.idLast4 ?? "----"}) · {data.profile.identityStatus}
              </p>
              {data.profile.reviewerNotes && <p className="text-accent">Reviewer Note: {data.profile.reviewerNotes}</p>}
              {data.profile.businesses.map((b) => (
                <div key={b.id} className="mt-2 rounded-lg border border-line bg-surface p-3 flex flex-wrap justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink">{b.legalName} ({b.entityType})</p>
                    <p className="font-mono text-[11px] text-muted">
                      PAN: {b.panMasked} · Bank: {b.bankAccountMasked} · GST: {b.gstRequired ? b.gstNumber : "Not required"}
                    </p>
                  </div>
                  <StatusPill status={b.verificationStatus} />
                </div>
              ))}
            </div>
          )}

          <form onSubmit={submitKyc} className="space-y-4 rounded-xl border border-line bg-bg/60 p-5 text-xs">
            <h2 className="font-display text-base font-bold text-ink">
              Submit / Update Multi-Stage Founder KYC &amp; Business Details
            </h2>
            <p className="text-muted">
              No biometrics and no raw full Aadhaar numbers are collected or stored. Reference IDs &amp; PAN are encrypted with AES-256-GCM.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <input required placeholder="City" value={kyc.city} onChange={(e) => setKyc({ ...kyc, city: e.target.value })} className="rounded-lg border border-line bg-surface px-3 py-2 text-ink" />
              <input required placeholder="State" value={kyc.state} onChange={(e) => setKyc({ ...kyc, state: e.target.value })} className="rounded-lg border border-line bg-surface px-3 py-2 text-ink" />
              <select value={kyc.identityMethod} onChange={(e) => setKyc({ ...kyc, identityMethod: e.target.value })} className="rounded-lg border border-line bg-surface px-3 py-2 text-ink">
                <option value="DIGILOCKER_PARTNER">Authorised DigiLocker / Partner Ref</option>
                <option value="OFFLINE_AADHAAR_XML">Compliant Offline Aadhaar XML Ref</option>
                <option value="ALTERNATIVE_ID">Alternative Govt. ID (Passport/DL/Voter)</option>
              </select>
              <input required placeholder="Verification Reference ID (no full Aadhaar)" value={kyc.idReference} onChange={(e) => setKyc({ ...kyc, idReference: e.target.value })} className="rounded-lg border border-line bg-surface px-3 py-2 text-ink" />
            </div>
            <textarea required rows={2} placeholder="Founder bio & hardware background (min 20 chars)" value={kyc.bio} onChange={(e) => setKyc({ ...kyc, bio: e.target.value })} className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-ink" />

            <div className="grid gap-3 sm:grid-cols-2 pt-2 border-t border-line">
              <input required placeholder="Legal Business Name" value={kyc.legalName} onChange={(e) => setKyc({ ...kyc, legalName: e.target.value })} className="rounded-lg border border-line bg-surface px-3 py-2 text-ink" />
              <select value={kyc.entityType} onChange={(e) => setKyc({ ...kyc, entityType: e.target.value })} className="rounded-lg border border-line bg-surface px-3 py-2 text-ink">
                <option value="PRIVATE_LIMITED">Private Limited</option>
                <option value="LLP">LLP</option>
                <option value="OPC">One Person Company (OPC)</option>
                <option value="PARTNERSHIP">Partnership</option>
                <option value="SOLE_PROPRIETORSHIP">Sole Proprietorship</option>
              </select>
              <input required placeholder="Business / Founder PAN (e.g. ABCDE1234F)" value={kyc.pan} onChange={(e) => setKyc({ ...kyc, pan: e.target.value.toUpperCase() })} className="rounded-lg border border-line bg-surface px-3 py-2 text-ink font-mono" />
              <input placeholder="CIN / Registration No. (optional)" value={kyc.cinOrRegNo} onChange={(e) => setKyc({ ...kyc, cinOrRegNo: e.target.value })} className="rounded-lg border border-line bg-surface px-3 py-2 text-ink" />
              <input required placeholder="Registered Business Address" value={kyc.address} onChange={(e) => setKyc({ ...kyc, address: e.target.value })} className="rounded-lg border border-line bg-surface px-3 py-2 text-ink" />
              <input required placeholder="6-digit Pincode" value={kyc.pincode} onChange={(e) => setKyc({ ...kyc, pincode: e.target.value })} className="rounded-lg border border-line bg-surface px-3 py-2 text-ink font-mono" />
              <input required placeholder="Bank Account Holder Name" value={kyc.bankHolderName} onChange={(e) => setKyc({ ...kyc, bankHolderName: e.target.value })} className="rounded-lg border border-line bg-surface px-3 py-2 text-ink" />
              <input required placeholder="Bank Account Number (9–18 digits)" value={kyc.bankAccountNumber} onChange={(e) => setKyc({ ...kyc, bankAccountNumber: e.target.value })} className="rounded-lg border border-line bg-surface px-3 py-2 text-ink font-mono" />
              <input required placeholder="IFSC Code (e.g. HDFC0001234)" value={kyc.bankIfsc} onChange={(e) => setKyc({ ...kyc, bankIfsc: e.target.value.toUpperCase() })} className="rounded-lg border border-line bg-surface px-3 py-2 text-ink font-mono" />
              <input required placeholder="Ownership details (names & %)" value={kyc.ownershipDetails} onChange={(e) => setKyc({ ...kyc, ownershipDetails: e.target.value })} className="rounded-lg border border-line bg-surface px-3 py-2 text-ink" />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-ink cursor-pointer">
                <input type="checkbox" checked={kyc.gstRequired} onChange={(e) => setKyc({ ...kyc, gstRequired: e.target.checked })} className="accent-accent" />
                GST registration legally applicable to this entity
              </label>
              {kyc.gstRequired && (
                <input placeholder="15-char GSTIN" value={kyc.gstNumber} onChange={(e) => setKyc({ ...kyc, gstNumber: e.target.value.toUpperCase() })} className="rounded-lg border border-line bg-surface px-3 py-1.5 font-mono text-ink" />
              )}
            </div>

            <label className="flex items-start gap-2 rounded-lg border border-accent/30 bg-accent/5 p-3 text-ink cursor-pointer">
              <input type="checkbox" required checked={kyc.consentGiven} onChange={(e) => setKyc({ ...kyc, consentGiven: e.target.checked })} className="mt-0.5 accent-accent" />
              <span>
                I give explicit DPDP consent to Avsar-X to review these verification references solely for founder onboarding, fraud prevention, and marketplace accountability.
              </span>
            </label>

            <button type="submit" className="cta-sweep-btn rounded-full bg-cta px-6 py-2.5 text-sm font-bold text-cta-ink">
              Submit Encrypted KYC for Human Review
            </button>
          </form>
        </div>
      ) : tab === "submit" ? (
        <form onSubmit={submitProduct} className="space-y-4 text-xs">
          <h2 className="font-display text-lg font-bold text-ink">Submit Product for Verification</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input required placeholder="Product Title" value={prod.title} onChange={(e) => setProd({ ...prod, title: e.target.value })} className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink" />
            <select value={prod.category} onChange={(e) => setProd({ ...prod, category: e.target.value })} className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input required placeholder="One-line tagline" value={prod.tagline} onChange={(e) => setProd({ ...prod, tagline: e.target.value })} className="sm:col-span-2 rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink" />
            <input type="number" min={199} required placeholder="Pre-book price (INR)" value={prod.priceInr} onChange={(e) => setProd({ ...prod, priceInr: Number(e.target.value) })} className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink font-mono" />
            <input type="number" min={5} required placeholder="Minimum booking target" value={prod.minBookingTarget} onChange={(e) => setProd({ ...prod, minBookingTarget: Number(e.target.value) })} className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink font-mono" />
            <input type="number" min={7} max={120} required placeholder="Campaign days" value={prod.durationDays} onChange={(e) => setProd({ ...prod, durationDays: Number(e.target.value) })} className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink font-mono" />
            <input required placeholder="Estimated Delivery (e.g. Q3 2027)" value={prod.estimatedDelivery} onChange={(e) => setProd({ ...prod, estimatedDelivery: e.target.value })} className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink" />
          </div>
          <textarea required rows={3} placeholder="Full product description (min 30 chars)" value={prod.description} onChange={(e) => setProd({ ...prod, description: e.target.value })} className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink" />
          <textarea required rows={2} placeholder="Prototype readiness & testing notes" value={prod.prototypeNotes} onChange={(e) => setProd({ ...prod, prototypeNotes: e.target.value })} className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink" />
          <textarea required rows={2} placeholder="Manufacturing plan & supplier readiness" value={prod.manufacturingPlan} onChange={(e) => setProd({ ...prod, manufacturingPlan: e.target.value })} className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink" />
          <button type="submit" className="cta-sweep-btn rounded-full bg-cta px-6 py-2.5 text-sm font-bold text-cta-ink">
            Submit Listing to Verification Queue
          </button>
        </form>
      ) : tab === "campaigns" ? (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold">My Product Campaigns</h2>
          {data?.products.length === 0 ? (
            <p className="text-sm text-muted">No products submitted yet.</p>
          ) : (
            data?.products.map((p) => (
              <div key={p.id} className="rounded-xl border border-line bg-bg/60 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <Link href={`/products/${p.slug}`} className="font-display text-base font-bold text-ink hover:text-accent">{p.title}</Link>
                  <p className="font-mono text-xs text-muted mt-0.5">
                    {p.category} · {p.campaign ? `${formatInr(p.campaign.priceInr)} · ${p.campaign.confirmedBookings}/${p.campaign.minBookingTarget} units` : "Draft"}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <StatusPill status={p.status} />
                  {p.campaign && <StatusPill status={p.campaign.status} />}
                </div>
              </div>
            ))
          )}
        </div>
      ) : tab === "milestones" ? (
        <form onSubmit={submitMilestone} className="space-y-4 text-xs">
          <h2 className="font-display text-lg font-bold text-ink">Update Manufacturing Milestone</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <select required value={msCampaignId} onChange={(e) => setMsCampaignId(e.target.value)} className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink">
              <option value="">Select campaign...</option>
              {data?.products.map((p) => p.campaign && (
                <option key={p.campaign.id} value={p.campaign.id}>{p.title}</option>
              ))}
            </select>
            <select value={msStage} onChange={(e) => setMsStage(e.target.value)} className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink">
              {MILESTONE_STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
            <input required placeholder="Update title" value={msTitle} onChange={(e) => setMsTitle(e.target.value)} className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink" />
            <select value={msStatus} onChange={(e) => setMsStatus(e.target.value)} className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink">
              <option value="UPCOMING">UPCOMING</option>
              <option value="IN_PROGRESS">IN PROGRESS</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
            <input placeholder="Carrier (optional)" value={msCarrier} onChange={(e) => setMsCarrier(e.target.value)} className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink" />
            <input placeholder="Tracking number (optional)" value={msTracking} onChange={(e) => setMsTracking(e.target.value)} className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink font-mono" />
          </div>
          <textarea required rows={2} placeholder="Update description for confirmed backers" value={msDesc} onChange={(e) => setMsDesc(e.target.value)} className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink" />
          <input placeholder="Evidence notes (e.g. QA batch #4 report uploaded to vault)" value={msEvidence} onChange={(e) => setMsEvidence(e.target.value)} className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink" />
          <button type="submit" disabled={!msCampaignId} className="rounded-full bg-accent px-6 py-2.5 text-sm font-bold text-bg disabled:opacity-50">
            Publish Milestone &amp; Notify Backers
          </button>
        </form>
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl border border-line bg-bg/60 p-4 space-y-3">
            <h2 className="font-display text-base font-bold">Private Encrypted Document Vault</h2>
            <p className="text-xs text-muted">
              Files are stored outside <code>public/</code> and served strictly to you and authorized review administrators via RBAC-checked routes.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <select value={uploadCat} onChange={(e) => setUploadCat(e.target.value)} className="rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink">
                <option value="PROTOTYPE">Prototype Photo/PDF</option>
                <option value="KYC_ID">ID Document Ref</option>
                <option value="BUSINESS_REG">Business Registration</option>
                <option value="PAN">PAN Document</option>
                <option value="GST">GST Certificate</option>
                <option value="BANK_PROOF">Bank Ownership Proof</option>
                <option value="MILESTONE_EVIDENCE">Manufacturing Evidence</option>
              </select>
              <label className="inline-flex items-center gap-2 rounded-lg border border-accent/40 bg-accent/10 px-4 py-2 text-xs font-semibold text-accent cursor-pointer hover:bg-accent/20">
                <Upload className="h-3.5 w-3.5" />
                Upload PDF / JPG / PNG / WebP (max 5MB)
                <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={handleUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="space-y-2">
            {data?.privateDocs.map((doc) => (
              <div key={doc.id} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-bg/60 px-4 py-2.5 text-xs">
                <div>
                  <p className="font-medium text-ink">{doc.originalName}</p>
                  <p className="font-mono text-[10px] text-muted">{doc.category} · {(doc.sizeBytes / 1024).toFixed(1)} KB</p>
                </div>
                <a href={`/api/files/${doc.id}`} target="_blank" rel="noreferrer" className="text-accent hover:underline font-mono">
                  Open Private
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
