"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  fetchPaymentGateways,
  createPaymentGateway,
  updatePaymentGateway,
} from "../../../lib/api";
import { loadAuthState } from "../../../lib/auth";

export default function AdminPaymentsPage() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [activeTab, setActiveTab] = useState<"RAZORPAY" | "BILLDESK" | "COD">(
    "RAZORPAY"
  );
  const [form, setForm] = useState({
    type: "RAZORPAY",
    displayName: "",
    apiKey: "",
    secret: "",
    merchantId: "",
    environment: "test",
  });

  useEffect(() => {
    const { user } = loadAuthState();
    if (!user || user.role !== "ADMIN") {
      router.push("/admin/login");
      return;
    }

    let cancelled = false;
    async function load() {
      try {
        const res = await fetchPaymentGateways();
        if (!cancelled) {
          setItems(res.items);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "Failed to load payment gateways");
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

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!form.displayName) {
      setError("Display name is required.");
      return;
    }
    setCreating(true);
    try {
      const created = await createPaymentGateway({
        type: form.type,
        displayName: form.displayName,
        apiKey: form.apiKey || undefined,
        secret: form.secret || undefined,
        merchantId: form.merchantId || undefined,
        environment: form.environment || undefined,
        enabled: true,
      });
      setItems((current) => [...current, created]);
      setForm({
        type: "RAZORPAY",
        displayName: "",
        apiKey: "",
        secret: "",
        merchantId: "",
        environment: "test",
      });
    } catch (e: any) {
      setError(e.message || "Failed to create payment gateway");
    } finally {
      setCreating(false);
    }
  }

  async function toggleEnabled(item: any) {
    setError(null);
    try {
      const updated = await updatePaymentGateway(item.id, {
        enabled: !item.enabled,
      });
      setItems((current) =>
        current.map((g) => (g.id === updated.id ? updated : g))
      );
    } catch (e: any) {
      setError(e.message || "Failed to update payment gateway");
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Payment gateways</h1>
      {loading && <p className="text-sm text-neutral-600">Loading...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="border rounded-lg bg-white px-3 py-2 text-sm space-y-3">
        <div className="flex border-b mb-2 text-xs">
          {["RAZORPAY", "BILLDESK", "COD"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setActiveTab(tab as typeof activeTab);
                setForm((f) => ({ ...f, type: tab }));
              }}
              className={
                "px-3 py-1 -mb-px border-b-2 " +
                (activeTab === tab
                  ? "border-black font-medium"
                  : "border-transparent text-neutral-500")
              }
            >
              {tab === "RAZORPAY"
                ? "Razorpay"
                : tab === "BILLDESK"
                ? "BillDesk"
                : "Cash on delivery"}
            </button>
          ))}
        </div>
        <form onSubmit={handleCreate} className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <input
              className="border rounded px-2 py-1 text-xs flex-1 min-w-0"
              placeholder="Display name"
              value={form.displayName}
              onChange={(e) =>
                setForm((f) => ({ ...f, displayName: e.target.value }))
              }
            />
            {activeTab !== "COD" && (
              <input
                className="border rounded px-2 py-1 text-xs flex-1 min-w-0"
                placeholder="API key"
                value={form.apiKey}
                onChange={(e) =>
                  setForm((f) => ({ ...f, apiKey: e.target.value }))
                }
              />
            )}
          </div>
          {activeTab !== "COD" && (
            <div className="flex flex-wrap gap-2">
              <input
                className="border rounded px-2 py-1 text-xs flex-1 min-w-0"
                placeholder="Secret"
                value={form.secret}
                onChange={(e) =>
                  setForm((f) => ({ ...f, secret: e.target.value }))
                }
              />
              <input
                className="border rounded px-2 py-1 text-xs flex-1 min-w-0"
                placeholder="Merchant ID"
                value={form.merchantId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, merchantId: e.target.value }))
                }
              />
              <input
                className="border rounded px-2 py-1 text-xs w-32"
                placeholder="Environment"
                value={form.environment}
                onChange={(e) =>
                  setForm((f) => ({ ...f, environment: e.target.value }))
                }
              />
            </div>
          )}
          {activeTab === "COD" && (
            <p className="text-xs text-neutral-600">
              Cash on delivery does not require API keys.
            </p>
          )}
          <button
            type="submit"
            className="px-3 py-1 rounded bg-black text-white text-xs disabled:opacity-60"
            disabled={creating}
          >
            Add gateway
          </button>
        </form>
      </div>
      {items.length > 0 && (
        <div className="space-y-2 text-sm">
          {items.map((g) => (
            <div
              key={g.id}
              className="border rounded-lg bg-white px-3 py-2 flex items-center justify-between text-xs"
            >
              <div>
                <div className="font-medium">
                  {g.displayName} ({g.type})
                </div>
                <div className="text-neutral-600">
                  Environment: {g.environment ?? "-"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleEnabled(g)}
                className="px-3 py-1 rounded border border-neutral-400"
              >
                {g.enabled ? "Disable" : "Enable"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
