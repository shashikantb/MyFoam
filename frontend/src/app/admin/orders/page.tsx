"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  fetchAdminOrders,
  fetchAdminUsers,
  updateAdminOrderStatus,
  updateAdminOrderTracking,
  assignSalesmanToOrder,
  clearAdminOrders,
} from "../../../lib/api";
import { loadAuthState } from "../../../lib/auth";

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [salesmen, setSalesmen] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [assigningId, setAssigningId] = useState<number | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [filterPayment, setFilterPayment] = useState<string>("ALL");
  const [filterAssigned, setFilterAssigned] = useState<"ALL" | "ASSIGNED" | "UNASSIGNED">("ALL");
  const [trackingSavingId, setTrackingSavingId] = useState<number | null>(null);
  const [trackingInputs, setTrackingInputs] = useState<
    Record<number, { trackingId: string; trackingUrl: string }>
  >({});

  useEffect(() => {
    const { user } = loadAuthState();
    if (!user || user.role !== "ADMIN") {
      router.push("/admin/login");
      return;
    }

    let cancelled = false;
    async function load() {
      try {
        const [ordersRes, usersRes] = await Promise.all([
          fetchAdminOrders(),
          fetchAdminUsers(),
        ]);
        if (!cancelled) {
          setOrders(ordersRes.items);
          setTrackingInputs(
            Object.fromEntries(
              ordersRes.items.map((o: any) => [
                o.id,
                {
                  trackingId: o.trackingId ?? "",
                  trackingUrl: o.trackingUrl ?? "",
                },
              ])
            )
          );
          setSalesmen(
            usersRes.items.filter(
              (u: any) => u.role === "SALESMAN" && u.isActive
            )
          );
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

  function handleTrackingInputChange(
    orderId: number,
    field: "trackingId" | "trackingUrl",
    value: string
  ) {
    setTrackingInputs((current) => {
      const existing = current[orderId] || { trackingId: "", trackingUrl: "" };
      return {
        ...current,
        [orderId]: {
          ...existing,
          [field]: value,
        },
      };
    });
  }

  async function handleTrackingSave(order: any) {
    const currentInputs =
      trackingInputs[order.id] || {
        trackingId: order.trackingId ?? "",
        trackingUrl: order.trackingUrl ?? "",
      };

    setTrackingSavingId(order.id);
    setError(null);

    try {
      const updated = await updateAdminOrderTracking(order.id, {
        trackingId: currentInputs.trackingId,
        trackingUrl: currentInputs.trackingUrl,
      });

      setOrders((current) =>
        current.map((o) => (o.id === updated.id ? updated : o))
      );

      setTrackingInputs((current) => ({
        ...current,
        [order.id]: {
          trackingId: updated.trackingId ?? "",
          trackingUrl: updated.trackingUrl ?? "",
        },
      }));
    } catch (e: any) {
      setError(e.message || "Failed to update tracking details");
    } finally {
      setTrackingSavingId(null);
    }
  }

  async function handleStatusChange(
    order: any,
    status: string,
    paymentStatus?: string
  ) {
    setUpdatingId(order.id);
    setError(null);
    try {
      const updated = await updateAdminOrderStatus(order.id, {
        status,
        paymentStatus,
      });
      setOrders((current) =>
        current.map((o) => (o.id === updated.id ? updated : o))
      );
    } catch (e: any) {
      setError(e.message || "Failed to update order");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleAssignSalesman(order: any, salesmanId: number) {
    if (!Number.isFinite(salesmanId) || salesmanId <= 0) {
      setError("Please select a valid active salesman.");
      return;
    }
    setAssigningId(order.id);
    setError(null);
    try {
      const updated = await assignSalesmanToOrder(order.id, salesmanId);
      setOrders((current) =>
        current.map((o) => (o.id === updated.id ? updated : o))
      );
    } catch (e: any) {
      const message = e.message || "Failed to assign salesman";
      if (message === "Salesman not found or inactive") {
        setError(
          "No active salesman found. Please create or activate a salesman user in Admin → Users."
        );
      } else {
        setError(message);
      }
    } finally {
      setAssigningId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Admin Orders</h1>
        <button
          type="button"
          className="text-xs px-3 py-1 rounded border border-red-400 text-red-600"
          onClick={async () => {
            setError(null);
            const ok = window.confirm("This will delete ALL orders and invoices. Continue?");
            if (!ok) return;
            try {
              const res = await clearAdminOrders();
              setOrders([]);
              setTrackingInputs({});
              alert(
                `Cleared orders.\nDeleted: orders=${res.deleted.orders}, items=${res.deleted.items}, payments=${res.deleted.payments}, invoices=${res.deleted.invoices}`
              );
            } catch (e: any) {
              setError(e.message || "Failed to clear orders");
            }
          }}
        >
          Clear all orders
        </button>
      </div>
      {loading && <p className="text-sm text-neutral-600">Loading...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!loading && salesmen.length === 0 && (
        <p className="text-xs text-neutral-700">
          No active salesman users found. Create a salesman in Admin → Users and mark them active to assign orders.
        </p>
      )}
      {orders.length > 0 && (
        <>
          <div className="flex flex-wrap gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-medium">Filter status:</span>
              <select
                className="border rounded px-2 py-1"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="ALL">All</option>
                <option value="PENDING">Pending</option>
                <option value="PACKED">Packed</option>
                <option value="SHIPPED">Shipped</option>
                <option value="DELIVERED">Delivered</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">Filter payment:</span>
              <select
                className="border rounded px-2 py-1"
                value={filterPayment}
                onChange={(e) => setFilterPayment(e.target.value)}
              >
                <option value="ALL">All</option>
                <option value="PENDING">Pending</option>
                <option value="PAID">Paid</option>
                <option value="FAILED">Failed</option>
                <option value="REFUNDED">Refunded</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">Assignment:</span>
              <select
                className="border rounded px-2 py-1"
                value={filterAssigned}
                onChange={(e) =>
                  setFilterAssigned(e.target.value as "ALL" | "ASSIGNED" | "UNASSIGNED")
                }
              >
                <option value="ALL">All</option>
                <option value="ASSIGNED">Only assigned</option>
                <option value="UNASSIGNED">Only unassigned</option>
              </select>
            </div>
          </div>
          <div className="admin-order-list text-sm">
          {orders
            .filter((order) => {
              if (filterStatus !== "ALL" && order.status !== filterStatus) {
                return false;
              }
              if (
                filterPayment !== "ALL" &&
                order.paymentStatus !== filterPayment
              ) {
                return false;
              }
              if (filterAssigned === "ASSIGNED" && !order.salesmanId) {
                return false;
              }
              if (filterAssigned === "UNASSIGNED" && order.salesmanId) {
                return false;
              }
              return true;
            })
            .map((order) => {
              const couponDiscount = order.couponDiscount ?? 0;
              const totalDiscount = order.discountTotal ?? 0;
              const productDiscount = totalDiscount - couponDiscount;

            return (
              <div
                key={order.id}
                className="admin-order-card space-y-1"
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
                  Customer: {order.customerId} | Salesman:{" "}
                  {order.salesmanId ?? "-"}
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
                        href={`/admin/invoices/${order.id}`}
                        className="text-blue-600 underline"
                      >
                        View invoice
                      </Link>
                    </>
                  ) : (
                    "Not generated yet"
                  )}
                </div>
                {order.items && order.items.length > 0 && (
                  <div className="invoice-box text-xs text-neutral-800">
                    <div className="invoice-title">Invoice details</div>
                    <div className="invoice-table-header">
                      <div>Item</div>
                      <div className="invoice-qty">Qty</div>
                      <div className="invoice-line-total">Line total</div>
                    </div>
                    {order.items.map((item: any) => (
                      <div key={item.id} className="invoice-row">
                        <div className="invoice-item">{item.productName}</div>
                        <div className="invoice-qty">x{item.quantity}</div>
                        <div className="invoice-line-total">
                          ₹ {item.total?.toLocaleString() ?? "-"}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="text-xs text-neutral-700">
                  Tracking:{" "}
                  {order.trackingId || order.trackingUrl ? (
                    <>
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
                            Open link
                          </a>
                        </>
                      )}
                    </>
                  ) : (
                    "Not set"
                  )}
                </div>
                <div className="admin-chip-row">
                  <span className="admin-chip-label">Status:</span>
                  {["PENDING", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"].map(
                    (s) => (
                      <button
                        key={s}
                        type="button"
                        className={
                          "admin-chip" +
                          (order.status === s ? " admin-chip-active" : "") +
                          (updatingId === order.id ? " opacity-60 cursor-wait" : "")
                        }
                        onClick={() => handleStatusChange(order, s)}
                        disabled={updatingId === order.id}
                      >
                        {s}
                      </button>
                    )
                  )}
                </div>
                <div className="admin-chip-row">
                  <span className="admin-chip-label">Payment:</span>
                  {["PENDING", "PAID", "FAILED", "REFUNDED"].map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={
                        "admin-chip" +
                        (order.paymentStatus === p ? " admin-chip-active" : "") +
                        (updatingId === order.id ? " opacity-60 cursor-wait" : "")
                      }
                      onClick={() =>
                        handleStatusChange(order, order.status, p)
                      }
                      disabled={updatingId === order.id}
                    >
                      {p}
                    </button>
                    ))}
                </div>
                <div className="flex flex-col gap-2 text-xs mt-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="flex-1 flex flex-col gap-1">
                      <span className="font-medium">Tracking ID</span>
                      <input
                        type="text"
                        className="border rounded px-2 py-0.5 text-xs w-full"
                        value={
                          trackingInputs[order.id]?.trackingId ??
                          order.trackingId ??
                          ""
                        }
                        onChange={(e) =>
                          handleTrackingInputChange(
                            order.id,
                            "trackingId",
                            e.target.value
                          )
                        }
                      />
                    </div>
                    <div className="flex-1 flex flex-col gap-1">
                      <span className="font-medium">Tracking URL</span>
                      <input
                        type="text"
                        className="border rounded px-2 py-0.5 text-xs w-full"
                        value={
                          trackingInputs[order.id]?.trackingUrl ??
                          order.trackingUrl ??
                          ""
                        }
                        onChange={(e) =>
                          handleTrackingInputChange(
                            order.id,
                            "trackingUrl",
                            e.target.value
                          )
                        }
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="text-xs px-3 py-1 rounded border border-neutral-400"
                      disabled={trackingSavingId === order.id}
                      onClick={() => handleTrackingSave(order)}
                    >
                      {trackingSavingId === order.id
                        ? "Saving..."
                        : "Save tracking"}
                    </button>
                  </div>
                </div>
                {salesmen.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs mt-1">
                    <span className="font-medium">Assign salesman:</span>
                    <select
                      className="border rounded px-2 py-0.5 text-xs"
                      value={order.salesmanId ?? ""}
                      onChange={(e) =>
                        handleAssignSalesman(order, Number(e.target.value))
                      }
                      disabled={assigningId === order.id}
                    >
                      <option value="">Unassigned</option>
                      {salesmen.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} (#{s.id})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        </>
      )}
    </div>
  );
}
