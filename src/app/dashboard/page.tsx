"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Package,
  Bell,
  Bookmark,
  LifeBuoy,
  UserCircle,
  Loader2,
  RefreshCcw,
} from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { StatusPill } from "@/components/StatusPill";
import { useApp } from "@/components/AppProvider";
import { formatInr } from "@/lib/commission";

type CustomerData = {
  bookings: Array<{
    id: string;
    bookingCode: string;
    quantity: number;
    totalAmountInr: number;
    status: string;
    createdAt: string;
    campaign: {
      status: string;
      confirmedBookings: number;
      minBookingTarget: number;
      product: { slug: string; title: string; category: string; estimatedDelivery: string; isDemoData: boolean };
      milestones: Array<{ id: string; title: string; status: string; trackingNumber: string | null }>;
    };
    payments: Array<{ receiptNumber: string; method: string; status: string; isSandbox: boolean }>;
    refunds: Array<{ id: string; status: string; amountInr: number; providerRefundId: string | null }>;
  }>;
  notifications: Array<{ id: string; title: string; message: string; type: string; createdAt: string; link: string | null }>;
  savedProducts: Array<{ id: string; product: { slug: string; title: string; category: string; campaign: { priceInr: number; status: string } | null } }>;
  complaints: Array<{ id: string; ticketCode: string; subject: string; status: string; resolutionNotes: string | null; createdAt: string }>;
};

export default function CustomerDashboardPage() {
  const { user } = useApp();
  const [tab, setTab] = useState("bookings");
  const [data, setData] = useState<CustomerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  // Complaint ticket form
  const [targetType, setTargetType] = useState("PLATFORM");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/bookings", { cache: "no-store" });
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    if (user) load();
    else setLoading(false);
  }, [user, load]);

  const requestRefund = async (bookingId: string) => {
    setMsg(null);
    const res = await fetch("/api/refunds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, reason: "Customer cancellation via dashboard before production lock" }),
    });
    const json = await res.json();
    setMsg(json.message || json.error || "Refund updated.");
    await load();
  };

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/complaints", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType, subject, description }),
    });
    const json = await res.json();
    if (res.ok) {
      setMsg(`Support ticket created: ${json.complaint.ticketCode}`);
      setSubject("");
      setDescription("");
      await load();
    } else {
      setMsg(json.error || "Failed to submit ticket");
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Sign in to view your Customer Dashboard</h1>
        <Link href="/auth/login" className="inline-flex rounded-full bg-cta px-6 py-2.5 text-sm font-bold text-cta-ink">
          Login / Register
        </Link>
      </div>
    );
  }

  return (
    <DashboardShell
      title={`Welcome, ${user.name}`}
      subtitle="Track your verified pre-bookings, payment receipts, refund statuses, milestones, and support tickets."
      roleLabel={`ROLE: ${user.role}`}
      activeTab={tab}
      onSelectTab={setTab}
      tabs={[
        { id: "bookings", label: "My Pre-Bookings", badge: data?.bookings.length, icon: <Package className="h-4 w-4" /> },
        { id: "notifications", label: "Notifications", badge: data?.notifications.length, icon: <Bell className="h-4 w-4" /> },
        { id: "saved", label: "Saved Products", badge: data?.savedProducts.length, icon: <Bookmark className="h-4 w-4" /> },
        { id: "support", label: "Support Tickets", badge: data?.complaints.length, icon: <LifeBuoy className="h-4 w-4" /> },
        { id: "profile", label: "My Profile", icon: <UserCircle className="h-4 w-4" /> },
      ]}
    >
      {msg && (
        <div className="mb-4 rounded-xl border border-accent/35 bg-accent/10 px-4 py-2.5 text-xs text-accent">
          {msg}
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin text-accent" /> Loading workspace...
        </div>
      ) : tab === "bookings" ? (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold">My Pre-Bookings &amp; Order Tracking</h2>
          {!data || data.bookings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
              No pre-bookings yet.{" "}
              <Link href="/explore" className="text-accent hover:underline">Explore verified campaigns →</Link>
            </div>
          ) : (
            data.bookings.map((bk) => {
              const pay = bk.payments[0];
              const rf = bk.refunds[0];
              const completedMs = bk.campaign.milestones.filter((m) => m.status === "COMPLETED").length;
              return (
                <div key={bk.id} className="rounded-xl border border-line bg-bg/60 p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[11px] text-accent">{bk.bookingCode}</p>
                      <Link href={`/products/${bk.campaign.product.slug}`} className="font-display text-base font-bold text-ink hover:text-accent">
                        {bk.campaign.product.title}
                      </Link>
                      <p className="text-xs text-muted">
                        Qty: {bk.quantity} · Total: <strong className="font-mono text-ink">{formatInr(bk.totalAmountInr)}</strong> · Est. delivery: {bk.campaign.product.estimatedDelivery}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <StatusPill status={bk.status} />
                      <StatusPill status={bk.campaign.status} />
                    </div>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-3 text-xs rounded-lg border border-line bg-surface p-3">
                    <div>
                      <span className="text-muted">Payment Receipt</span>
                      <p className="font-mono text-ink mt-0.5">{pay ? `${pay.receiptNumber} (${pay.method})` : "—"}</p>
                    </div>
                    <div>
                      <span className="text-muted">Campaign Progress</span>
                      <p className="font-mono text-ink mt-0.5">{bk.campaign.confirmedBookings}/{bk.campaign.minBookingTarget} units</p>
                    </div>
                    <div>
                      <span className="text-muted">Milestones Completed</span>
                      <p className="font-mono text-ink mt-0.5">{completedMs}/{bk.campaign.milestones.length}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {rf ? (
                      <span className="font-mono text-xs text-accent-warm">
                        Refund {rf.status}: {formatInr(rf.amountInr)} {rf.providerRefundId ? `(${rf.providerRefundId})` : "(awaiting provider confirmation)"}
                      </span>
                    ) : bk.status === "CONFIRMED" && bk.campaign.status === "LIVE" ? (
                      <button
                        type="button"
                        onClick={() => requestRefund(bk.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-danger/35 bg-danger/10 px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger/20"
                      >
                        <RefreshCcw className="h-3.5 w-3.5" />
                        Cancel &amp; Request Refund
                      </button>
                    ) : <span />}
                    <Link href={`/products/${bk.campaign.product.slug}`} className="text-xs text-accent hover:underline">
                      View Milestones &amp; Review →
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : tab === "notifications" ? (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold">Notifications</h2>
          {data?.notifications.length === 0 ? (
            <p className="text-sm text-muted">No notifications yet.</p>
          ) : (
            data?.notifications.map((n) => (
              <div key={n.id} className="rounded-xl border border-line bg-bg/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-ink">{n.title}</p>
                  <span className="font-mono text-[10px] text-muted">{n.createdAt.slice(0, 10)}</span>
                </div>
                <p className="mt-1 text-xs text-muted">{n.message}</p>
              </div>
            ))
          )}
        </div>
      ) : tab === "saved" ? (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold">Saved Campaigns</h2>
          {data?.savedProducts.length === 0 ? (
            <p className="text-sm text-muted">No saved products yet.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {data?.savedProducts.map((sp) => (
                <Link
                  key={sp.id}
                  href={`/products/${sp.product.slug}`}
                  className="rounded-xl border border-line bg-bg/60 p-4 hover:border-accent/40 transition-colors"
                >
                  <p className="font-mono text-[10px] uppercase text-accent">{sp.product.category}</p>
                  <p className="mt-1 font-display text-base font-bold text-ink">{sp.product.title}</p>
                  {sp.product.campaign && (
                    <p className="mt-1 font-mono text-xs text-muted">{formatInr(sp.product.campaign.priceInr)} · {sp.product.campaign.status}</p>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : tab === "support" ? (
        <div className="space-y-6">
          <form onSubmit={submitTicket} className="rounded-xl border border-line bg-bg/60 p-4 space-y-3">
            <h2 className="font-display text-base font-bold">Open Support / Grievance Ticket</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={targetType}
                onChange={(e) => setTargetType(e.target.value)}
                className="rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink"
              >
                <option value="PLATFORM">Platform / Account</option>
                <option value="BOOKING">Booking</option>
                <option value="PAYMENT">Payment / Refund</option>
                <option value="PRODUCT">Product / Delivery</option>
                <option value="FOUNDER">Founder Misconduct</option>
              </select>
              <input
                required
                placeholder="Ticket subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink"
              />
            </div>
            <textarea
              required
              rows={3}
              placeholder="Describe the issue clearly (min 15 chars)..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink"
            />
            <button type="submit" className="rounded-lg bg-accent px-4 py-2 text-xs font-bold text-bg">
              Submit Ticket
            </button>
          </form>

          <div className="space-y-2.5">
            {data?.complaints.map((c) => (
              <div key={c.id} className="rounded-xl border border-line bg-bg/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-accent">{c.ticketCode}</span>
                  <StatusPill status={c.status} />
                </div>
                <p className="mt-1 text-sm font-semibold text-ink">{c.subject}</p>
                {c.resolutionNotes && (
                  <p className="mt-1 text-xs text-success">Resolution: {c.resolutionNotes}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3 text-sm">
          <h2 className="font-display text-lg font-bold">Personal Profile</h2>
          <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-line bg-bg/60 p-4 text-xs">
            <div><span className="text-muted">Full Name</span><p className="mt-0.5 font-semibold text-ink">{user.name}</p></div>
            <div><span className="text-muted">Email</span><p className="mt-0.5 font-mono text-ink">{user.email}</p></div>
            <div><span className="text-muted">Mobile</span><p className="mt-0.5 font-mono text-ink">{user.phone || "Not set"}</p></div>
            <div><span className="text-muted">Role</span><p className="mt-0.5"><StatusPill status={user.role} /></p></div>
          </div>
          <p className="text-xs text-muted">
            Want to launch a startup product on Avsar-X?{" "}
            <Link href="/founder" className="text-accent hover:underline">Open Founder Onboarding &amp; KYC →</Link>
          </p>
        </div>
      )}
    </DashboardShell>
  );
}
