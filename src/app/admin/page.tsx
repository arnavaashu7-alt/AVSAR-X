"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  ShieldCheck,
  Users,
  AlertTriangle,
  CreditCard,
  FileText,
  Settings,
  LifeBuoy,
  Package,
  Loader2,
  Edit3,
  Crown,
  X,
  KeyRound,
} from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { StatusPill } from "@/components/StatusPill";
import { useApp } from "@/components/AppProvider";
import { BADGE_TYPES, CATEGORIES, isAdminRole, isSuperAdminRole } from "@/lib/constants";
import { formatInr } from "@/lib/commission";

type AdminProduct = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: string;
  estimatedDelivery: string;
  status: string;
  founder: { user: { name: string; email: string } };
  business: { legalName: string } | null;
  campaign: {
    id: string;
    priceInr: number;
    minBookingTarget: number;
    confirmedBookings: number;
    status: string;
    isFeatured: boolean;
  } | null;
  badges: Array<{ id: string; badgeType: string; status: string }>;
};

type AdminOverview = {
  metrics: {
    totalUsers: number;
    totalFounders: number;
    pendingFounders: number;
    pendingProducts: number;
    activeCampaigns: number;
    successfulCampaigns: number;
    failedCampaigns: number;
    confirmedBookingsCount: number;
    confirmedUnits: number;
    grossConfirmedInr: number;
  };
  commissionRatePct: number;
  users: Array<{ id: string; name: string; email: string; role: string; status: string; mfaEnabled: boolean }>;
  founders: Array<{
    id: string;
    overallStatus: string;
    identityMethod: string;
    idLast4: string | null;
    user: { id: string; name: string; email: string; status: string };
    businesses: Array<{ id: string; legalName: string; panMasked: string | null; gstRequired: boolean; gstNumber: string | null; verificationStatus: string }>;
  }>;
  products: AdminProduct[];
  payments: Array<{ id: string; receiptNumber: string; method: string; amountInr: number; status: string; isSandbox: boolean; booking: { bookingCode: string; user: { email: string } } }>;
  refunds: Array<{ id: string; amountInr: number; status: string; reason: string; providerRefundId: string | null; booking: { bookingCode: string } }>;
  complaints: Array<{ id: string; ticketCode: string; subject: string; status: string; description: string; resolutionNotes: string | null; author: { email: string } }>;
  fraudAlerts: Array<{ id: string; entityType: string; ruleCode: string; severity: string; summary: string; status: string; resolutionNotes: string | null }>;
  auditLogs: Array<{ id: string; action: string; resource: string; actorRole: string; createdAt: string; detailsJson: string; actor: { email: string } | null }>;
};

export default function AdminDashboardPage() {
  const { user, refreshUser } = useApp();
  const [tab, setTab] = useState("overview");
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [actionReason, setActionReason] = useState("Verified via Avsar-X admin checklist review");

  // MFA
  const [mfaCode, setMfaCode] = useState("");
  const [sandboxMfa, setSandboxMfa] = useState<string | null>(null);

  // Commission
  const [commRate, setCommRate] = useState("6.5");

  // Superadmin post override edit modal
  const [editingPost, setEditingPost] = useState<AdminProduct | null>(null);
  const [editForm, setEditForm] = useState({
    title: "",
    tagline: "",
    description: "",
    category: "Smart Technology",
    estimatedDelivery: "",
    productStatus: "APPROVED",
    campaignStatus: "LIVE",
    priceInr: 1000,
    minBookingTarget: 10,
    isFeatured: false,
    reason: "",
  });

  const isSuper = isSuperAdminRole(user?.role);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.ok) {
      const json: AdminOverview = await res.json();
      setData(json);
      setCommRate(String(json.commissionRatePct));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (user && isAdminRole(user.role)) load();
    else setLoading(false);
  }, [user, load]);

  const requestMfa = async () => {
    const res = await fetch("/api/auth/mfa", { method: "POST" });
    const json = await res.json();
    if (res.ok) {
      setSandboxMfa(json.sandboxCode ?? null);
      setMsg({ type: "ok", text: json.message });
    }
  };

  const verifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/mfa", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: mfaCode }),
    });
    const json = await res.json();
    if (res.ok) {
      setMsg({ type: "ok", text: "Admin MFA verified for this session." });
      setMfaCode("");
      await refreshUser();
    } else {
      setMsg({ type: "err", text: json.error || "MFA verification failed" });
    }
  };

  const runVerifyAction = async (payload: {
    action: string;
    targetId: string;
    status: string;
    badgeType?: string;
  }) => {
    setMsg(null);
    const res = await fetch("/api/admin/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, reason: actionReason }),
    });
    const json = await res.json();
    setMsg(res.ok ? { type: "ok", text: "Action recorded in AuditLog & AdminAction." } : { type: "err", text: json.error });
    await load();
  };

  const changeUserRole = async (userId: string, newRole: string) => {
    setMsg(null);
    const res = await fetch("/api/admin/users/role", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, newRole, reason: actionReason }),
    });
    const json = await res.json();
    setMsg(res.ok ? { type: "ok", text: `Updated role to ${newRole} (Superadmin audit logged).` } : { type: "err", text: json.error });
    await load();
  };

  const openEditPost = (p: AdminProduct) => {
    setEditingPost(p);
    setEditForm({
      title: p.title,
      tagline: p.tagline,
      description: p.description,
      category: p.category,
      estimatedDelivery: p.estimatedDelivery,
      productStatus: p.status,
      campaignStatus: p.campaign?.status || "DRAFT",
      priceInr: p.campaign?.priceInr || 1000,
      minBookingTarget: p.campaign?.minBookingTarget || 10,
      isFeatured: p.campaign?.isFeatured ?? false,
      reason: "",
    });
  };

  const saveEditPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPost) return;
    setMsg(null);
    const res = await fetch(`/api/admin/posts/${editingPost.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...editForm,
        priceInr: Number(editForm.priceInr),
        minBookingTarget: Number(editForm.minBookingTarget),
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setMsg({ type: "ok", text: "Post override-edited by Superadmin with customer-visible audit disclosure." });
      setEditingPost(null);
      await load();
    } else {
      setMsg({ type: "err", text: json.error || "Failed to edit post" });
    }
  };

  const reviewFraud = async (alertId: string, status: string) => {
    const res = await fetch("/api/admin/fraud", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alertId, status, resolutionNotes: actionReason }),
    });
    const json = await res.json();
    setMsg(res.ok ? { type: "ok", text: `Fraud alert marked ${status}.` } : { type: "err", text: json.error });
    await load();
  };

  const updateComplaint = async (complaintId: string, status: string) => {
    const res = await fetch("/api/admin/complaints", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ complaintId, status, resolutionNotes: actionReason }),
    });
    const json = await res.json();
    setMsg(res.ok ? { type: "ok", text: `Ticket marked ${status}.` } : { type: "err", text: json.error });
    await load();
  };

  const completeRefundSandbox = async (refundId: string) => {
    const res = await fetch("/api/refunds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refundId, completeViaSandbox: true }),
    });
    const json = await res.json();
    setMsg(res.ok ? { type: "ok", text: "Sandbox refund confirmed by simulated provider." } : { type: "err", text: json.error });
    await load();
  };

  const saveCommission = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commissionRatePct: Number(commRate), reason: actionReason }),
    });
    const json = await res.json();
    setMsg(res.ok ? { type: "ok", text: `Commission updated to ${commRate}%` } : { type: "err", text: json.error });
    await load();
  };

  if (!user || !isAdminRole(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Administrator Access Required</h1>
        <p className="text-sm text-muted">
          Sign in with an Admin or Superadmin account (<code>arnavaashu7@gmail.com</code>).
        </p>
        <Link href="/auth/login" className="inline-flex rounded-full bg-cta px-6 py-2.5 text-sm font-bold text-cta-ink">
          Go to Sign In
        </Link>
      </div>
    );
  }

  return (
    <DashboardShell
      title={isSuper ? "Superadmin Governance Console" : "Admin Review Console"}
      subtitle={
        isSuper
          ? "Full authority: verify KYC & products, manage fraud/disputes, promote/demote ADMIN accounts, and override-edit any platform post."
          : "Review founder KYC, approve products, manage verification badges, monitor fraud alerts, and reconcile sandbox payments."
      }
      roleLabel={isSuper ? `SUPERADMIN · ${user.email}` : `ADMIN · ${user.email}`}
      activeTab={tab}
      onSelectTab={setTab}
      tabs={[
        { id: "overview", label: "Metrics", icon: <BarChart3 className="h-4 w-4" /> },
        { id: "founders", label: "Founder KYC", badge: data?.metrics.pendingFounders, icon: <ShieldCheck className="h-4 w-4" /> },
        { id: "products", label: isSuper ? "Posts & Edit All" : "Product Approvals", badge: data?.metrics.pendingProducts, icon: <Package className="h-4 w-4" /> },
        { id: "users", label: isSuper ? "Users & Admin Roles" : "Users", icon: <Users className="h-4 w-4" /> },
        { id: "payments", label: "Payments & Refunds", icon: <CreditCard className="h-4 w-4" /> },
        { id: "fraud", label: "Fraud Queue", badge: data?.fraudAlerts.filter((f) => f.status === "OPEN").length, icon: <AlertTriangle className="h-4 w-4" /> },
        { id: "complaints", label: "Disputes", badge: data?.complaints.filter((c) => c.status === "OPEN").length, icon: <LifeBuoy className="h-4 w-4" /> },
        { id: "audit", label: "Audit Logs", icon: <FileText className="h-4 w-4" /> },
        { id: "settings", label: "Commission", icon: <Settings className="h-4 w-4" /> },
      ]}
    >
      {/* Admin MFA Session Status Bar */}
      {!user.mfaVerified && (
        <div className="mb-4 rounded-xl border border-accent-warm/40 bg-accent-warm/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-accent-warm">
            <KeyRound className="h-4 w-4 shrink-0" />
            <span>
              <strong>Admin MFA recommended:</strong> Verify 6-digit challenge for this session.
              {sandboxMfa && <strong className="ml-2 font-mono text-ink bg-bg px-2 py-0.5 rounded">Sandbox Code: {sandboxMfa}</strong>}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={requestMfa} className="rounded-lg border border-accent-warm/50 px-2.5 py-1.5 text-[11px] font-semibold text-accent-warm hover:bg-accent-warm/20">
              Generate Code
            </button>
            <form onSubmit={verifyMfa} className="flex gap-1.5">
              <input value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} placeholder="6 digits" maxLength={6} className="w-20 rounded-lg border border-line bg-bg px-2 py-1 text-xs font-mono text-ink" />
              <button type="submit" className="rounded-lg bg-accent-warm px-2.5 py-1 text-[11px] font-bold text-bg">Verify</button>
            </form>
          </div>
        </div>
      )}

      {/* Mandatory documented reason bar for auditable admin actions */}
      <div className="mb-4 rounded-xl border border-line bg-bg/60 p-3 flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
        <span className="font-mono text-[10px] uppercase tracking-wider text-accent shrink-0">
          Audit Reason:
        </span>
        <input
          value={actionReason}
          onChange={(e) => setActionReason(e.target.value)}
          placeholder="Documented reason attached to approvals, suspensions, or role changes..."
          className="flex-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-ink"
        />
      </div>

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

      {loading || !data ? (
        <div className="py-12 flex items-center justify-center gap-2 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin text-accent" /> Loading Admin Console...
        </div>
      ) : tab === "overview" ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Users", v: data.metrics.totalUsers },
            { label: "Total Founders", v: data.metrics.totalFounders },
            { label: "Pending Founder KYC", v: data.metrics.pendingFounders },
            { label: "Pending Products", v: data.metrics.pendingProducts },
            { label: "Active Campaigns", v: data.metrics.activeCampaigns },
            { label: "Successful Campaigns", v: data.metrics.successfulCampaigns },
            { label: "Confirmed Units", v: data.metrics.confirmedUnits },
            { label: "Gross Confirmed INR", v: formatInr(data.metrics.grossConfirmedInr) },
          ].map((k) => (
            <div key={k.label} className="rounded-xl border border-line bg-bg/60 p-4">
              <p className="font-mono text-[10px] uppercase text-muted">{k.label}</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-ink">{k.v}</p>
            </div>
          ))}
        </div>
      ) : tab === "founders" ? (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold">Founder KYC &amp; Business Verification Queue</h2>
          {data.founders.map((f) => (
            <div key={f.id} className="rounded-xl border border-line bg-bg/60 p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm text-ink">{f.user.name} <span className="font-mono text-xs text-muted">({f.user.email})</span></p>
                  <p className="font-mono text-muted">Method: {f.identityMethod} · Ref: ****{f.idLast4 ?? "----"}</p>
                </div>
                <StatusPill status={f.overallStatus} />
              </div>
              {f.businesses.map((b) => (
                <div key={b.id} className="rounded-lg border border-line bg-surface p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink">{b.legalName}</p>
                    <p className="font-mono text-[11px] text-muted">
                      PAN: {b.panMasked} · GST: {b.gstRequired ? b.gstNumber : "Exempt/NA"}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <StatusPill status={b.verificationStatus} />
                    <button onClick={() => runVerifyAction({ action: "BUSINESS_STATUS", targetId: b.id, status: "APPROVED" })} className="rounded bg-success/20 px-2 py-1 text-success">Approve Biz</button>
                    <button onClick={() => runVerifyAction({ action: "BUSINESS_STATUS", targetId: b.id, status: "REJECTED" })} className="rounded bg-danger/20 px-2 py-1 text-danger">Reject Biz</button>
                  </div>
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                <button onClick={() => runVerifyAction({ action: "FOUNDER_STATUS", targetId: f.id, status: "VERIFIED" })} className="rounded-lg bg-success/20 border border-success/40 px-3 py-1.5 font-semibold text-success">Approve KYC</button>
                <button onClick={() => runVerifyAction({ action: "FOUNDER_STATUS", targetId: f.id, status: "REJECTED" })} className="rounded-lg bg-danger/20 border border-danger/40 px-3 py-1.5 font-semibold text-danger">Reject KYC</button>
                <button onClick={() => runVerifyAction({ action: "FOUNDER_STATUS", targetId: f.id, status: "SUSPENDED" })} className="rounded-lg bg-accent-warm/20 border border-accent-warm/40 px-3 py-1.5 font-semibold text-accent-warm">Suspend</button>
              </div>
            </div>
          ))}
        </div>
      ) : tab === "products" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold">
              {isSuper ? "All Platform Posts (Superadmin Override Edit Enabled)" : "Product & Badge Verification"}
            </h2>
            {isSuper && (
              <span className="inline-flex items-center gap-1 rounded-full border border-cta/40 bg-cta/10 px-2.5 py-0.5 font-mono text-[10px] text-cta">
                <Crown className="h-3 w-3" /> Superadmin Edit Access
              </span>
            )}
          </div>
          {data.products.map((p) => (
            <div key={p.id} className="rounded-xl border border-line bg-bg/60 p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Link href={`/products/${p.slug}`} className="font-display text-base font-bold text-ink hover:text-accent">
                    {p.title}
                  </Link>
                  <p className="font-mono text-muted">
                    {p.category} · by {p.founder.user.name} ({p.founder.user.email}) ·{" "}
                    {p.campaign ? `${formatInr(p.campaign.priceInr)} · ${p.campaign.confirmedBookings}/${p.campaign.minBookingTarget} units` : "No campaign"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <StatusPill status={p.status} />
                  {p.campaign && <StatusPill status={p.campaign.status} />}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => runVerifyAction({ action: "PRODUCT_STATUS", targetId: p.id, status: "APPROVED" })} className="rounded-lg bg-success/20 border border-success/40 px-2.5 py-1 text-success">Approve &amp; Go Live</button>
                <button onClick={() => runVerifyAction({ action: "PRODUCT_STATUS", targetId: p.id, status: "REJECTED" })} className="rounded-lg bg-danger/20 border border-danger/40 px-2.5 py-1 text-danger">Reject</button>
                <button onClick={() => runVerifyAction({ action: "PRODUCT_STATUS", targetId: p.id, status: "SUSPENDED" })} className="rounded-lg bg-accent-warm/20 border border-accent-warm/40 px-2.5 py-1 text-accent-warm">Suspend</button>
                {isSuper && (
                  <button
                    onClick={() => openEditPost(p)}
                    className="inline-flex items-center gap-1 rounded-lg bg-cta/20 border border-cta/50 px-2.5 py-1 font-semibold text-cta hover:bg-cta/30"
                  >
                    <Edit3 className="h-3 w-3" /> Edit Post (Superadmin)
                  </button>
                )}
              </div>

              <div className="pt-2 border-t border-line">
                <p className="font-mono text-[10px] uppercase text-muted mb-1.5">Manual Badge Issuance:</p>
                <div className="flex flex-wrap gap-1.5">
                  {BADGE_TYPES.map((bt) => {
                    const active = p.badges.some((b) => b.badgeType === bt.key && b.status === "APPROVED");
                    return (
                      <button
                        key={bt.key}
                        type="button"
                        onClick={() =>
                          runVerifyAction({
                            action: "BADGE_TOGGLE",
                            targetId: p.id,
                            badgeType: bt.key,
                            status: active ? "REVOKED" : "APPROVED",
                          })
                        }
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] transition-colors ${
                          active
                            ? "border-accent bg-accent/20 text-accent"
                            : "border-line text-muted hover:border-accent/40"
                        }`}
                      >
                        {active ? "✓ " : "+ "}{bt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : tab === "users" ? (
        <div className="space-y-4 overflow-x-auto">
          <h2 className="font-display text-lg font-bold">
            User Accounts {isSuper ? "& Admin Role Assignment" : ""}
          </h2>
          <table className="w-full text-left text-xs min-w-[600px]">
            <thead className="border-b border-line font-mono text-[10px] uppercase text-muted">
              <tr>
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-3 font-medium text-ink">{u.name}</td>
                  <td className="py-2.5 pr-3 font-mono text-muted">{u.email}</td>
                  <td className="py-2.5 pr-3"><StatusPill status={u.role} /></td>
                  <td className="py-2.5 pr-3"><StatusPill status={u.status} /></td>
                  <td className="py-2.5 flex flex-wrap gap-1.5">
                    {isSuper && u.role !== "SUPERADMIN" && (
                      <>
                        {u.role !== "ADMIN" ? (
                          <button onClick={() => changeUserRole(u.id, "ADMIN")} className="rounded bg-cta/20 border border-cta/40 px-2 py-1 text-cta font-semibold">
                            Make Admin
                          </button>
                        ) : (
                          <button onClick={() => changeUserRole(u.id, "CUSTOMER")} className="rounded bg-accent-warm/20 border border-accent-warm/40 px-2 py-1 text-accent-warm">
                            Revoke Admin
                          </button>
                        )}
                      </>
                    )}
                    {u.role !== "SUPERADMIN" && (
                      <button
                        onClick={() => runVerifyAction({ action: "USER_STATUS", targetId: u.id, status: u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" })}
                        className="rounded border border-line px-2 py-1 text-muted hover:text-ink"
                      >
                        {u.status === "ACTIVE" ? "Suspend" : "Activate"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === "payments" ? (
        <div className="space-y-6 text-xs">
          <div>
            <h2 className="font-display text-lg font-bold mb-3">Sandbox Payments</h2>
            <div className="space-y-2">
              {data.payments.map((pay) => (
                <div key={pay.id} className="rounded-lg border border-line bg-bg/60 p-3 flex flex-wrap justify-between gap-2">
                  <div>
                    <p className="font-mono text-ink">{pay.receiptNumber} · {pay.booking.bookingCode} · {pay.method}</p>
                    <p className="text-muted">{pay.booking.user.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-ink">{formatInr(pay.amountInr)}</span>
                    <StatusPill status={pay.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h2 className="font-display text-lg font-bold mb-3">Refund Queue</h2>
            <div className="space-y-2">
              {data.refunds.length === 0 ? (
                <p className="text-muted">No refund records yet.</p>
              ) : (
                data.refunds.map((rf) => (
                  <div key={rf.id} className="rounded-lg border border-line bg-bg/60 p-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-ink">{rf.booking.bookingCode} · {formatInr(rf.amountInr)}</p>
                      <p className="text-muted">{rf.reason}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusPill status={rf.status} />
                      {rf.status === "PROCESSING" && (
                        <button onClick={() => completeRefundSandbox(rf.id)} className="rounded bg-success/20 border border-success/40 px-2.5 py-1 text-success">
                          Confirm Sandbox Settlement
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : tab === "fraud" ? (
        <div className="space-y-3 text-xs">
          <h2 className="font-display text-lg font-bold">Fraud Monitoring Queue (Human Review Only)</h2>
          {data.fraudAlerts.map((fa) => (
            <div key={fa.id} className="rounded-xl border border-line bg-bg/60 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-bold text-ink">{fa.ruleCode} ({fa.entityType})</span>
                <div className="flex gap-1.5">
                  <StatusPill status={fa.severity} />
                  <StatusPill status={fa.status} />
                </div>
              </div>
              <p className="text-muted">{fa.summary}</p>
              {fa.resolutionNotes && <p className="text-accent">Notes: {fa.resolutionNotes}</p>}
              <div className="flex gap-2">
                <button onClick={() => reviewFraud(fa.id, "UNDER_REVIEW")} className="rounded border border-accent/40 px-2.5 py-1 text-accent">Under Review</button>
                <button onClick={() => reviewFraud(fa.id, "DISMISSED")} className="rounded border border-line px-2.5 py-1 text-muted">Dismiss</button>
                <button onClick={() => reviewFraud(fa.id, "ACTIONED")} className="rounded bg-danger/20 border border-danger/40 px-2.5 py-1 text-danger">Mark Actioned</button>
              </div>
            </div>
          ))}
        </div>
      ) : tab === "complaints" ? (
        <div className="space-y-3 text-xs">
          <h2 className="font-display text-lg font-bold">Complaints &amp; Disputes</h2>
          {data.complaints.map((c) => (
            <div key={c.id} className="rounded-xl border border-line bg-bg/60 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-accent">{c.ticketCode} · {c.author.email}</span>
                <StatusPill status={c.status} />
              </div>
              <p className="font-semibold text-sm text-ink">{c.subject}</p>
              <p className="text-muted">{c.description}</p>
              <div className="flex gap-2">
                <button onClick={() => updateComplaint(c.id, "INVESTIGATING")} className="rounded border border-accent/40 px-2.5 py-1 text-accent">Investigate</button>
                <button onClick={() => updateComplaint(c.id, "RESOLVED")} className="rounded bg-success/20 border border-success/40 px-2.5 py-1 text-success">Resolve</button>
                <button onClick={() => updateComplaint(c.id, "DISMISSED")} className="rounded border border-line px-2.5 py-1 text-muted">Dismiss</button>
              </div>
            </div>
          ))}
        </div>
      ) : tab === "audit" ? (
        <div className="space-y-2 text-xs">
          <h2 className="font-display text-lg font-bold mb-2">Immutable Security &amp; Admin Audit Logs</h2>
          {data.auditLogs.map((l) => (
            <div key={l.id} className="rounded-lg border border-line bg-bg/60 px-3 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
              <div>
                <span className="text-accent font-bold">{l.action}</span>
                <span className="text-muted"> · {l.resource} · by {l.actor?.email || l.actorRole}</span>
              </div>
              <span className="text-muted">{l.createdAt.slice(0, 19).replace("T", " ")}</span>
            </div>
          ))}
        </div>
      ) : (
        <form onSubmit={saveCommission} className="max-w-md space-y-4 text-xs">
          <h2 className="font-display text-lg font-bold">Configurable Commission Rate</h2>
          <p className="text-muted">Default 6.5%. Allowed range is strictly 5.0% to 8.0% server-side.</p>
          <input
            type="number"
            min={5}
            max={8}
            step={0.1}
            value={commRate}
            onChange={(e) => setCommRate(e.target.value)}
            className="w-full rounded-lg border border-line bg-bg px-3 py-2 font-mono text-base text-ink"
          />
          <button type="submit" className="rounded-full bg-cta px-6 py-2.5 text-sm font-bold text-cta-ink">
            Save Commission Rate
          </button>
        </form>
      )}

      {/* SUPERADMIN OVERRIDE POST EDIT MODAL */}
      {editingPost && isSuper && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-cta/40 bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-cta inline-flex items-center gap-2">
                <Crown className="h-5 w-5" /> Superadmin Edit Post Override
              </h3>
              <button type="button" onClick={() => setEditingPost(null)} className="text-muted hover:text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={saveEditPost} className="space-y-3 text-xs">
              <input required value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} placeholder="Title" className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-ink" />
              <input required value={editForm.tagline} onChange={(e) => setEditForm({ ...editForm, tagline: e.target.value })} placeholder="Tagline" className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-ink" />
              <textarea required rows={3} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} placeholder="Description" className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-ink" />
              <div className="grid grid-cols-2 gap-2">
                <select value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })} className="rounded-lg border border-line bg-bg px-3 py-2 text-ink">
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input value={editForm.estimatedDelivery} onChange={(e) => setEditForm({ ...editForm, estimatedDelivery: e.target.value })} placeholder="Est. delivery" className="rounded-lg border border-line bg-bg px-3 py-2 text-ink" />
                <input type="number" value={editForm.priceInr} onChange={(e) => setEditForm({ ...editForm, priceInr: Number(e.target.value) })} placeholder="Price INR" className="rounded-lg border border-line bg-bg px-3 py-2 font-mono text-ink" />
                <input type="number" value={editForm.minBookingTarget} onChange={(e) => setEditForm({ ...editForm, minBookingTarget: Number(e.target.value) })} placeholder="Target" className="rounded-lg border border-line bg-bg px-3 py-2 font-mono text-ink" />
                <select value={editForm.productStatus} onChange={(e) => setEditForm({ ...editForm, productStatus: e.target.value })} className="rounded-lg border border-line bg-bg px-3 py-2 text-ink">
                  {["DRAFT", "UNDER_VERIFICATION", "APPROVED", "REJECTED", "SUSPENDED"].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select value={editForm.campaignStatus} onChange={(e) => setEditForm({ ...editForm, campaignStatus: e.target.value })} className="rounded-lg border border-line bg-bg px-3 py-2 text-ink">
                  {["DRAFT", "UNDER_VERIFICATION", "APPROVED", "LIVE", "SUCCESSFUL", "UNSUCCESSFUL", "REFUND_PROCESSING", "MANUFACTURING", "SHIPPED", "DELIVERED", "SUSPENDED", "CANCELLED"].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <label className="inline-flex items-center gap-2 text-ink">
                <input type="checkbox" checked={editForm.isFeatured} onChange={(e) => setEditForm({ ...editForm, isFeatured: e.target.checked })} className="accent-cta" />
                Feature on homepage
              </label>
              <input required minLength={5} value={editForm.reason} onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })} placeholder="Mandatory documented reason for customer-visible audit disclosure" className="w-full rounded-lg border border-accent-warm/50 bg-bg px-3 py-2 text-ink" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingPost(null)} className="rounded-lg border border-line px-4 py-2 text-muted">Cancel</button>
                <button type="submit" className="rounded-lg bg-cta px-4 py-2 font-bold text-cta-ink">Save Override Edit</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
