"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  fetchSalesOrders,
  fetchSalesSummary,
  updateSalesOrderStatus,
} from "../../lib/api";
import { loadAuthState } from "../../lib/auth";

export default function SalesHomePage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [summary, setSummary] = useState<{
    commissionRate: number;
    today: { orderCount: number; salesTotal: number; commissionTotal: number };
    month: { orderCount: number; salesTotal: number; commissionTotal: number };
  } | null>(null);

  useEffect(() => {
    const { user } = loadAuthState();
    if (!user || user.role !== "SALESMAN") {
      setError("Please login as a salesman to view orders.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function load() {
      try {
        const [ordersData, summaryData] = await Promise.all([
          fetchSalesOrders(),
          fetchSalesSummary(),
        ]);
        if (!cancelled) {
          setOrders(ordersData.items);
          setSummary(summaryData);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "Failed to load sales orders");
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

  async function handleUpdateStatus(order: any, status: string) {
    try {
      setUpdatingId(order.id);
      const updated = await updateSalesOrderStatus(order.id, { status });
      setOrders((current) =>
        current.map((o) => (o.id === updated.id ? updated : o))
      );
    } catch (e: any) {
      setError(e.message || "Failed to update order status");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar space-y-2">
        <div className="admin-sidebar-title">Sales</div>
        <nav className="admin-nav">
          <Link href="/sales" className="admin-nav-link">
            <span className="admin-nav-icon">📦</span>
            <span>Orders</span>
          </Link>
        </nav>
      </aside>
      <div className="admin-main">
        <div className="admin-main-card space-y-4">
      <h1 className="text-xl font-semibold">Salesman Orders</h1>
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="border rounded px-3 py-2">
            <div className="text-neutral-600">Commission rate</div>
            <div className="text-lg font-semibold">
              {(summary.commissionRate * 100).toFixed(1)}%
            </div>
          </div>
          <div className="border rounded px-3 py-2">
            <div className="text-neutral-600">Today</div>
            <div>Orders: {summary.today.orderCount}</div>
            <div>
              Sales: ₹ {summary.today.salesTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <div>
              Commission: ₹{" "}
              {summary.today.commissionTotal.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </div>
          </div>
          <div className="border rounded px-3 py-2">
            <div className="text-neutral-600">This month</div>
            <div>Orders: {summary.month.orderCount}</div>
            <div>
              Sales: ₹ {summary.month.salesTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <div>
              Commission: ₹{" "}
              {summary.month.commissionTotal.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </div>
          </div>
        </div>
      )}
      {loading && <p className="text-sm text-neutral-600">Loading...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {orders.length > 0 && (
        <div className="space-y-2 text-sm">
          {orders.map((order) => (
            <div
              key={order.id}
              className="border rounded px-3 py-2 space-y-1"
            >
              <div className="flex items-center justify-between">
                <div className="font-medium">{order.orderNumber}</div>
                <div className="text-xs text-neutral-600">
                  {new Date(order.createdAt).toLocaleString()}
                </div>
              </div>
              <div className="text-xs">
                Status: {order.status} | Payment: {order.paymentStatus}
              </div>
              <div className="text-xs">
                Total: ₹ {order.total?.toLocaleString() ?? "-"}
              </div>
              <div className="text-xs text-neutral-700 mt-1">
                {order.items
                  .map(
                    (item: any) =>
                      `${item.productName} x${item.quantity}`
                  )
                  .join(", ")}
              </div>
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  className="text-xs px-3 py-1 rounded border border-neutral-400"
                  disabled={updatingId === order.id}
                  onClick={() => handleUpdateStatus(order, "CONFIRMED")}
                >
                  Mark confirmed
                </button>
                <button
                  type="button"
                  className="text-xs px-3 py-1 rounded border border-neutral-400"
                  disabled={updatingId === order.id}
                  onClick={() => handleUpdateStatus(order, "DELIVERED")}
                >
                  Mark delivered
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {!loading && !error && orders.length === 0 && (
        <p className="text-sm text-neutral-700">
          No orders assigned yet. Once orders are assigned to you, they will
          appear here.
        </p>
      )}
        </div>
      </div>
    </div>
  );
}
