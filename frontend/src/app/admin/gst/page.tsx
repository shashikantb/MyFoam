"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  fetchAdminGstConfig,
  setAdminGstConfig,
  fetchAdminOrders,
  fetchAdminProducts,
} from "../../../lib/api";
import { loadAuthState } from "../../../lib/auth";

export default function AdminGstPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    gstRatePercent: "",
    invoicePrefix: "",
    salesCommissionPercent: "",
  });
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<any | null>(null);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [report, setReport] = useState<{
    orderCount: number;
    salesTotal: number;
    subtotalTotal: number;
    discountTotal: number;
    gstTotal: number;
    purchaseCostTotal: number;
    profitBeforeCommissionTotal: number;
    commissionRate: number;
    commissionTotal: number;
    profitAfterCommissionTotal: number;
  } | null>(null);
  const [reportOrders, setReportOrders] = useState<any[] | null>(null);

  useEffect(() => {
    const { user } = loadAuthState();
    if (!user || user.role !== "ADMIN") {
      router.push("/admin/login");
      return;
    }

    let cancelled = false;
    async function load() {
      try {
        const config = await fetchAdminGstConfig();
        if (!cancelled && config) {
          setLastSaved(config);
          setForm({
            gstRatePercent: String(config.gstRatePercent ?? ""),
            invoicePrefix: String(config.invoicePrefix ?? ""),
            salesCommissionPercent: String(config.salesCommissionPercent ?? ""),
          });
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "Failed to load GST config");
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

  function parseNumber(value: string) {
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const saved = await setAdminGstConfig({
        gstRatePercent: parseNumber(form.gstRatePercent) ?? 0,
        invoicePrefix: form.invoicePrefix.trim() || undefined,
        salesCommissionPercent: parseNumber(form.salesCommissionPercent),
      });
      setLastSaved(saved);
    } catch (e: any) {
      setError(e.message || "Failed to save GST config");
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerateReport(e: FormEvent) {
    e.preventDefault();
    setReportLoading(true);
    setReportError(null);
    try {
      const [ordersRes, productsRes] = await Promise.all([
        fetchAdminOrders(),
        fetchAdminProducts(),
      ]);
      const productsById: Record<number, any> = {};
      productsRes.items.forEach((p: any) => {
        productsById[p.id] = p;
      });

      const from = fromDate ? new Date(fromDate) : null;
      const to = toDate ? new Date(toDate) : null;
      if (to) {
        to.setHours(23, 59, 59, 999);
      }

      const orders = ordersRes.items.filter((order: any) => {
        if (order.paymentStatus !== "PAID") {
          return false;
        }
        const createdAt = new Date(order.createdAt);
        if (from && createdAt < from) {
          return false;
        }
        if (to && createdAt > to) {
          return false;
        }
        return true;
      });

      let salesTotal = 0;
      let subtotalTotal = 0;
      let discountTotal = 0;
      let gstTotal = 0;
      let purchaseCostTotal = 0;
      let taxBaseTotal = 0;

      const detailedOrders: any[] = [];

      let commissionTotal = 0;

      orders.forEach((order: any) => {
        const subtotal = order.subtotal ?? 0;
        const discount = order.discountTotal ?? 0;
        const gst = order.gstAmount ?? 0;
        const total = order.total ?? 0;

        salesTotal += total;
        subtotalTotal += subtotal;
        discountTotal += discount;
        gstTotal += gst;
        const taxBase = subtotal - discount;
        taxBaseTotal += taxBase;

        let purchaseCost = 0;
        if (Array.isArray(order.items)) {
          order.items.forEach((item: any) => {
            const product = productsById[item.productId];
            const quantity = item.quantity ?? 0;
            const pp = product?.purchasePrice ?? 0;
            purchaseCost += pp * quantity;
          });
        }
        purchaseCostTotal += purchaseCost;

        const profitBeforeCommission = taxBase - purchaseCost;

        // Calculate commission for this order
        let orderCommissionRate = 0;
        if (order.salesman?.commissionRate != null) {
          orderCommissionRate = Number(order.salesman.commissionRate) / 100;
        } else {
          // Fallback to global config
          const globalRate =
            lastSaved?.salesCommissionPercent != null
              ? Number(lastSaved.salesCommissionPercent)
              : Number(form.salesCommissionPercent || 0);
          orderCommissionRate =
            (Number.isFinite(globalRate) ? globalRate : 0) / 100;
        }
        if (orderCommissionRate < 0) orderCommissionRate = 0;

        const commissionAmount = profitBeforeCommission * orderCommissionRate;
        commissionTotal += commissionAmount;
        const profitAfterCommission = profitBeforeCommission - commissionAmount;

        detailedOrders.push({
          ...order,
          _subtotal: subtotal,
          _discountTotal: discount,
          _taxBase: taxBase,
          _purchaseCost: purchaseCost,
          _profitBeforeCommission: profitBeforeCommission,
          _commissionRate: orderCommissionRate,
          _commissionAmount: commissionAmount,
          _profitAfterCommission: profitAfterCommission,
        });
      });

      const profitBeforeCommissionTotal = taxBaseTotal - purchaseCostTotal;
      const profitAfterCommissionTotal =
        profitBeforeCommissionTotal - commissionTotal;

      setReportOrders(detailedOrders);

      setReport({
        orderCount: orders.length,
        salesTotal,
        subtotalTotal,
        discountTotal,
        gstTotal,
        purchaseCostTotal,
        profitBeforeCommissionTotal,
        commissionRate: 0, // Unused
        commissionTotal,
        profitAfterCommissionTotal,
      });
    } catch (e: any) {
      setReportError(e.message || "Failed to generate report");
    } finally {
      setReportLoading(false);
    }
  }

  function handleDownloadCsv() {
    if (!report || !reportOrders || reportOrders.length === 0) {
      return;
    }

    const header = [
      "Order ID",
      "Order Number",
      "Date",
      "Salesman",
      "Subtotal",
      "Discount Total",
      "Tax Base",
      "GST Amount",
      "Total",
      "Purchase Cost",
      "Profit Before Commission",
      "Commission Rate",
      "Commission Amount",
      "Profit After Commission",
    ];

    const rows = reportOrders.map((order: any) => {
      const subtotal = order._subtotal ?? 0;
      const discountTotal = order._discountTotal ?? 0;
      const taxBase = order._taxBase ?? subtotal - discountTotal;
      const purchaseCost = order._purchaseCost ?? 0;
      const gstAmount = order.gstAmount ?? 0;
      const total = order.total ?? 0;
      const profitBeforeCommission = order._profitBeforeCommission ?? 0;
      const commissionRate = order._commissionRate ?? 0;
      const commissionAmount = order._commissionAmount ?? 0;
      const profitAfterCommission = order._profitAfterCommission ?? 0;
      const salesmanName = order.salesman?.name ?? "-";

      const createdAt = order.createdAt
        ? new Date(order.createdAt)
        : null;

      const dateStr = createdAt
        ? createdAt.toISOString().slice(0, 10)
        : "";

      const formatNumber = (n: number) =>
        Number.isFinite(n) ? n.toFixed(2) : "0.00";

      return [
        order.id,
        order.orderNumber ?? "",
        dateStr,
        salesmanName,
        formatNumber(subtotal),
        formatNumber(discountTotal),
        formatNumber(taxBase),
        formatNumber(gstAmount),
        formatNumber(total),
        formatNumber(purchaseCost),
        formatNumber(profitBeforeCommission),
        (commissionRate * 100).toFixed(2) + "%",
        formatNumber(commissionAmount),
        formatNumber(profitAfterCommission),
      ]
        .map((value) => {
          const s = String(value);
          if (s.includes(",") || s.includes('"')) {
            return `"${s.replace(/"/g, '""')}"`;
          }
          return s;
        })
        .join(",");
    });

    const csvContent = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `gst_profit_report_${fromDate || "start"}_${
      toDate || "end"
    }.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">GST Configuration</h1>
      <p className="text-xs text-neutral-700">
        GST is calculated on profit after subtracting purchase cost and
        salesman commission.
      </p>
      {loading && <p className="text-sm text-neutral-600">Loading...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <form className="card space-y-3 text-sm" onSubmit={handleSave}>
        <div className="form-field">
          <label className="form-label">GST rate (%)</label>
          <input
            className="form-input"
            placeholder="GST rate in percent"
            value={form.gstRatePercent}
            onChange={(e) =>
              setForm((f) => ({ ...f, gstRatePercent: e.target.value }))
            }
          />
        </div>
        <div className="form-field">
          <label className="form-label">Invoice prefix</label>
          <input
            className="form-input"
            placeholder="Invoice prefix, e.g. INV"
            value={form.invoicePrefix}
            onChange={(e) =>
              setForm((f) => ({ ...f, invoicePrefix: e.target.value }))
            }
          />
        </div>
        <div className="form-field">
          <label className="form-label">Salesman commission (% of profit)</label>
          <input
            className="form-input"
            placeholder="Commission percent of profit"
            value={form.salesCommissionPercent}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                salesCommissionPercent: e.target.value,
              }))
            }
          />
        </div>
        <button
          type="submit"
          className="btn-primary btn-primary-small disabled:opacity-60"
          disabled={saving}
        >
          {saving ? "Saving..." : "Save configuration"}
        </button>
      </form>
      {lastSaved && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="border rounded px-3 py-2">
            <div className="text-neutral-600">GST rate</div>
            <div className="text-lg font-semibold">
              {(lastSaved.gstRatePercent ?? 0).toFixed(2)}%
            </div>
          </div>
          <div className="border rounded px-3 py-2">
            <div className="text-neutral-600">Invoice prefix</div>
            <div className="text-lg font-semibold">
              {lastSaved.invoicePrefix ?? "-"}
            </div>
          </div>
          <div className="border rounded px-3 py-2">
            <div className="text-neutral-600">Commission (% of profit)</div>
            <div className="text-lg font-semibold">
              {((lastSaved.salesCommissionPercent ?? 0) as number).toFixed(2)}%
            </div>
          </div>
        </div>
      )}
      <section className="card space-y-3 text-sm">
        <div className="font-semibold">Income tax helper report</div>
        <p className="text-xs text-neutral-600">
          Uses paid orders and current product purchase prices for the selected
          period.
        </p>
        <form
          onSubmit={handleGenerateReport}
          className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-end"
        >
          <div className="form-field">
            <label className="form-label">From date</label>
            <input
              type="date"
              className="form-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label className="form-label">To date</label>
            <input
              type="date"
              className="form-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <div className="form-field flex gap-2">
            <button
              type="submit"
              className="btn-primary btn-primary-small disabled:opacity-60"
              disabled={reportLoading}
            >
              {reportLoading ? "Calculating..." : "Generate report"}
            </button>
            <button
              type="button"
              className="btn-primary btn-primary-small disabled:opacity-60"
              disabled={!report || !reportOrders || reportLoading}
              onClick={handleDownloadCsv}
            >
              Download CSV
            </button>
          </div>
        </form>
        {reportError && (
          <p className="text-xs text-red-600">{reportError}</p>
        )}
        {report && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="border rounded px-3 py-2">
              <div className="text-neutral-600">Paid orders</div>
              <div className="text-lg font-semibold">{report.orderCount}</div>
            </div>
            <div className="border rounded px-3 py-2">
              <div className="text-neutral-600">Sales total</div>
              <div className="text-lg font-semibold">
                ₹{" "}
                {report.salesTotal.toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}
              </div>
            </div>
            <div className="border rounded px-3 py-2">
              <div className="text-neutral-600">GST total</div>
              <div className="text-lg font-semibold">
                ₹{" "}
                {report.gstTotal.toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}
              </div>
            </div>
            <div className="border rounded px-3 py-2">
              <div className="text-neutral-600">Purchase cost total</div>
              <div className="text-lg font-semibold">
                ₹{" "}
                {report.purchaseCostTotal.toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}
              </div>
            </div>
            <div className="border rounded px-3 py-2">
              <div className="text-neutral-600">Profit before commission</div>
              <div className="text-lg font-semibold">
                ₹{" "}
                {report.profitBeforeCommissionTotal.toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}
              </div>
            </div>
            <div className="border rounded px-3 py-2">
              <div className="text-neutral-600">
                Commission Total
              </div>
              <div className="text-lg font-semibold">
                ₹{" "}
                {report.commissionTotal.toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}
              </div>
            </div>
            <div className="border rounded px-3 py-2 sm:col-span-3">
              <div className="text-neutral-600">
                Profit after commission (GST base)
              </div>
              <div className="text-lg font-semibold">
                ₹{" "}
                {report.profitAfterCommissionTotal.toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
