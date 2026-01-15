"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  fetchAdminCategories,
  fetchAdminOrders,
  fetchAdminUsers,
  fetchAdminAnalytics,
} from "../../lib/api";
import { loadAuthState } from "../../lib/auth";

export default function AdminHomePage() {
  const router = useRouter();
  const [userCount, setUserCount] = useState(0);
  const [categoryCount, setCategoryCount] = useState(0);
  const [orderCount, setOrderCount] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [topSalesmen, setTopSalesmen] = useState<
    { salesmanId: number | null; name: string; orderCount: number; salesTotal: number }[]
  >([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const { user } = loadAuthState();
    if (!user || user.role !== "ADMIN") {
      router.push("/admin/login");
      return;
    }

    let cancelled = false;
    async function load() {
      try {
        const [users, categories, orders, analytics] = await Promise.all([
          fetchAdminUsers(),
          fetchAdminCategories(),
          fetchAdminOrders(),
          fetchAdminAnalytics(),
        ]);
        if (!cancelled) {
          setUserCount(users.items.length);
          setCategoryCount(categories.items.length);
          setOrderCount(orders.items.length);
          setTotalRevenue(analytics.totalRevenue);
          setTopSalesmen(analytics.topSalesmen);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "Failed to load admin statistics");
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Admin Dashboard</h1>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!error && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-sm">
            <div className="card space-y-1">
              <div className="text-xs text-neutral-600">Users</div>
              <div className="text-lg font-semibold">{userCount}</div>
            </div>
            <div className="card space-y-1">
              <div className="text-xs text-neutral-600">Categories</div>
              <div className="text-lg font-semibold">{categoryCount}</div>
            </div>
            <div className="card space-y-1">
              <div className="text-xs text-neutral-600">Orders</div>
              <div className="text-lg font-semibold">{orderCount}</div>
            </div>
            <div className="card space-y-1">
              <div className="text-xs text-neutral-600">Total revenue (paid)</div>
              <div className="text-lg font-semibold">
                ₹{" "}
                {totalRevenue.toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}
              </div>
            </div>
          </div>
          {topSalesmen.length > 0 && (
            <div className="space-y-2 text-sm">
              <h2 className="text-sm font-semibold">Top salesmen</h2>
              <div className="admin-order-list text-xs">
                {topSalesmen.map((s) => (
                  <div
                    key={s.salesmanId ?? s.name}
                    className="admin-order-card flex justify-between"
                  >
                    <div>
                      <div className="font-medium">{s.name}</div>
                      <div className="text-neutral-600">
                        Orders: {s.orderCount}
                      </div>
                    </div>
                    <div>
                      <div>Sales</div>
                      <div>
                        ₹{" "}
                        {s.salesTotal.toLocaleString(undefined, {
                          maximumFractionDigits: 0,
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
