"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  createMarketingCampaign,
  createMarketingCoupon,
  fetchMarketingCampaigns,
  fetchMarketingCoupons,
  fetchMarketingAnalytics,
} from "../../lib/api";
import { loadAuthState } from "../../lib/auth";

export default function MarketingHomePage() {
  const [coupons, setCoupons] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<{
    totalCoupons: number;
    activeCoupons: number;
    ordersWithCoupons: number;
  } | null>(null);
  const [creatingCoupon, setCreatingCoupon] = useState(false);
  const [creatingCampaign, setCreatingCampaign] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: "",
    description: "",
    discountPercent: "",
  });
  const [campaignForm, setCampaignForm] = useState({
    name: "",
    description: "",
  });

  useEffect(() => {
    const { user } = loadAuthState();
    if (!user || user.role !== "MARKETING") {
      setError("Please login as a marketing user to view this page.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function load() {
      try {
        const [couponRes, campaignRes, analyticsRes] = await Promise.all([
          fetchMarketingCoupons(),
          fetchMarketingCampaigns(),
          fetchMarketingAnalytics(),
        ]);
        if (!cancelled) {
          setCoupons(couponRes.items);
          setCampaigns(campaignRes.items);
          setAnalytics(analyticsRes);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(
            e.message ||
              "Failed to load marketing data. Backend APIs may not be implemented yet."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreateCoupon(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!couponForm.code) {
      setError("Coupon code is required.");
      return;
    }
    setCreatingCoupon(true);
    try {
      const created = await createMarketingCoupon({
        code: couponForm.code,
        description: couponForm.description || undefined,
        discountPercent: couponForm.discountPercent
          ? Number(couponForm.discountPercent)
          : undefined,
      });
      setCoupons((current) => [created, ...current]);
      setCouponForm({ code: "", description: "", discountPercent: "" });
    } catch (e: any) {
      setError(e.message || "Failed to create coupon");
    } finally {
      setCreatingCoupon(false);
    }
  }

  async function handleCreateCampaign(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!campaignForm.name) {
      setError("Campaign name is required.");
      return;
    }
    setCreatingCampaign(true);
    try {
      const created = await createMarketingCampaign({
        name: campaignForm.name,
        description: campaignForm.description || undefined,
      });
      setCampaigns((current) => [created, ...current]);
      setCampaignForm({ name: "", description: "" });
    } catch (e: any) {
      setError(e.message || "Failed to create campaign");
    } finally {
      setCreatingCampaign(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Marketing Panel</h1>
      {loading && <p className="text-sm text-neutral-600">Loading...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {analytics && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="border rounded px-3 py-2">
            <div className="text-neutral-600">Coupons</div>
            <div className="text-lg font-semibold">
              {analytics.totalCoupons}
            </div>
          </div>
          <div className="border rounded px-3 py-2">
            <div className="text-neutral-600">Active coupons</div>
            <div className="text-lg font-semibold">
              {analytics.activeCoupons}
            </div>
          </div>
          <div className="border rounded px-3 py-2">
            <div className="text-neutral-600">Orders using coupons</div>
            <div className="text-lg font-semibold">
              {analytics.ordersWithCoupons}
            </div>
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <section className="space-y-2">
          <h2 className="text-sm font-semibold">Coupons</h2>
          <form
            onSubmit={handleCreateCoupon}
            className="flex flex-col gap-2 border rounded px-3 py-2 text-xs"
          >
            <div className="flex gap-2">
              <input
                className="border rounded px-2 py-1 flex-1"
                placeholder="Code"
                value={couponForm.code}
                onChange={(e) =>
                  setCouponForm((f) => ({ ...f, code: e.target.value }))
                }
              />
              <input
                className="border rounded px-2 py-1 w-28"
                placeholder="% off"
                value={couponForm.discountPercent}
                onChange={(e) =>
                  setCouponForm((f) => ({
                    ...f,
                    discountPercent: e.target.value,
                  }))
                }
              />
            </div>
            <input
              className="border rounded px-2 py-1 text-xs"
              placeholder="Short description"
              value={couponForm.description}
              onChange={(e) =>
                setCouponForm((f) => ({
                  ...f,
                  description: e.target.value,
                }))
              }
            />
            <button
              type="submit"
              className="self-start px-3 py-1 rounded border border-neutral-400 text-xs disabled:opacity-60"
              disabled={creatingCoupon}
            >
              Add coupon
            </button>
          </form>
          {coupons.length === 0 && !loading && (
            <p className="text-xs text-neutral-700">
              No coupons created yet.
            </p>
          )}
          {coupons.length > 0 && (
            <ul className="space-y-1 text-xs">
              {coupons.map((c) => (
                <li
                  key={c.id ?? c.code}
                  className="border rounded px-2 py-1 flex items-center justify-between"
                >
                  <div>
                    <div className="font-medium">{c.code}</div>
                    <div className="text-neutral-600">
                      {c.description ?? ""}
                    </div>
                  </div>
                  <div>{c.discountPercent}%</div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="space-y-2">
          <h2 className="text-sm font-semibold">Campaigns</h2>
          <form
            onSubmit={handleCreateCampaign}
            className="flex flex-col gap-2 border rounded px-3 py-2 text-xs"
          >
            <input
              className="border rounded px-2 py-1 text-xs"
              placeholder="Campaign name"
              value={campaignForm.name}
              onChange={(e) =>
                setCampaignForm((f) => ({ ...f, name: e.target.value }))
              }
            />
            <input
              className="border rounded px-2 py-1 text-xs"
              placeholder="Description"
              value={campaignForm.description}
              onChange={(e) =>
                setCampaignForm((f) => ({
                  ...f,
                  description: e.target.value,
                }))
              }
            />
            <button
              type="submit"
              className="self-start px-3 py-1 rounded border border-neutral-400 text-xs disabled:opacity-60"
              disabled={creatingCampaign}
            >
              Add campaign
            </button>
          </form>
          {campaigns.length === 0 && !loading && (
            <p className="text-xs text-neutral-700">
              No campaigns created yet.
            </p>
          )}
          {campaigns.length > 0 && (
            <ul className="space-y-1 text-xs">
              {campaigns.map((c) => (
                <li
                  key={c.id ?? c.name}
                  className="border rounded px-2 py-1"
                >
                  <div className="font-medium">{c.name}</div>
                  <div className="text-neutral-600">
                    {c.description ?? ""}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
