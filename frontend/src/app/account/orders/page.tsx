"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { fetchMyOrders } from "../../../lib/api";
import { clearAuthState, loadAuthState } from "../../../lib/auth";

export default function MyOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const statusSteps = useMemo(
    () => [
      { key: "PENDING", label: "Placed" },
      { key: "CONFIRMED", label: "Accepted" },
      { key: "PACKED", label: "Dispatched" },
      { key: "SHIPPED", label: "On the way" },
      { key: "DELIVERED", label: "Delivered" },
    ],
    []
  );

  useEffect(() => {
    const { user, accessToken } = loadAuthState();
    if (!user || user.role !== "CUSTOMER") {
      setError("Please login as a customer to view orders.");
      setLoading(false);
      return;
    }
    if (!accessToken) {
      clearAuthState();
      setError("Your session has expired. Please login again.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function load() {
      try {
        const data = await fetchMyOrders();
        if (!cancelled) {
          setOrders(data.items);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "Failed to load orders");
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

  return (
    <div className="account-layout">
      <aside className="account-sidebar space-y-2">
        <div className="account-sidebar-title">Account</div>
        <nav className="account-nav">
          <Link
            href="/account/orders"
            className="account-nav-link account-nav-link-active"
          >
            Orders
          </Link>
          <Link
            href="/account/profile"
            className="account-nav-link"
          >
            Profile
          </Link>
          <Link
            href="/account/addresses"
            className="account-nav-link"
          >
            Addresses
          </Link>
          <Link
            href="/login"
            className="account-nav-link"
          >
            Logout
          </Link>
        </nav>
      </aside>
      <div className="account-main-card space-y-4">
        <h1 className="account-main-title">My Orders</h1>
        {loading && <p className="text-sm text-neutral-600">Loading...</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!loading && !error && orders.length === 0 && (
          <p className="text-sm text-neutral-700">You have no orders yet.</p>
        )}
        {orders.length > 0 && (
          <div className="space-y-3">
            {orders.map((order) => {
              const couponDiscount = order.couponDiscount ?? 0;
              const totalDiscount = order.discountTotal ?? 0;
              const productDiscount = totalDiscount - couponDiscount;

              return (
                <div
                  key={order.id}
                  className="account-list-card text-sm space-y-1"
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
                  <div className="order-status-steps">
                    {statusSteps.map((step, index) => {
                      const currentIndex = statusSteps.findIndex(
                        (s) => s.key === order.status
                      );
                      const active = currentIndex >= index;
                      return (
                        <span
                          key={step.key}
                          className={
                            "order-status-step" +
                            (active ? " order-status-step-active" : "")
                          }
                        >
                          {step.label}
                        </span>
                      );
                    })}
                  </div>
                  <div className="text-xs">
                    Total: ₹ {order.total?.toLocaleString() ?? "-"}
                  </div>
                  <div className="text-xs text-neutral-700">
                    <div>
                      Subtotal: ₹ {order.subtotal?.toLocaleString() ?? "-"}
                    </div>
                    {productDiscount > 0 && (
                      <div>
                        Product discount: -₹{" "}
                        {productDiscount.toLocaleString()}
                      </div>
                    )}
                    {couponDiscount > 0 && (
                      <div>
                        Coupon
                        {order.couponCode
                          ? ` (${order.couponCode})`
                          : ""}:{" "}
                        -₹ {couponDiscount.toLocaleString()}
                      </div>
                    )}
                    <div>
                      GST: ₹ {order.gstAmount?.toLocaleString() ?? "0"}
                    </div>
                  </div>
                  <div className="text-xs text-neutral-700">
                    Invoice:{" "}
                    {order.invoice?.invoiceNumber ? (
                      <>
                        {order.invoice.invoiceNumber}{" "}
                        |{" "}
                        <Link
                          href={`/account/orders/${order.id}/invoice`}
                          className="text-blue-600 underline"
                        >
                          View invoice
                        </Link>
                      </>
                    ) : (
                      "Not generated yet"
                    )}
                  </div>
                  {(order.trackingId || order.trackingUrl) && (
                    <div className="text-xs text-neutral-700">
                      Tracking:{" "}
                      {order.trackingId && <span>{order.trackingId}</span>}
                      {order.trackingUrl && (
                        <>
                          {" "}
                          |{" "}
                          <a
                            href={order.trackingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 underline"
                          >
                            Track shipment
                          </a>
                        </>
                      )}
                    </div>
                  )}
                  {order.items && order.items.length > 0 && (
                    <div className="mt-2 border rounded px-3 py-2 bg-neutral-50 text-xs text-neutral-800">
                      <div className="font-medium mb-1">Invoice details</div>
                      <div className="flex text-[11px] font-semibold text-neutral-600 mb-1">
                        <div className="flex-1">Item</div>
                        <div className="w-12 text-right">Qty</div>
                        <div className="w-20 text-right">Line total</div>
                      </div>
                      {order.items.map((item: any) => (
                        <div key={item.id} className="flex text-[11px] py-0.5">
                          <div className="flex-1 truncate">
                            {item.productName}
                          </div>
                          <div className="w-12 text-right">
                            x{item.quantity}
                          </div>
                          <div className="w-20 text-right">
                            ₹ {item.total?.toLocaleString() ?? "-"}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
