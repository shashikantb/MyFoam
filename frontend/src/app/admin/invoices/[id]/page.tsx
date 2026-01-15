"use client";

import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { loadAuthState } from "../../../../lib/auth";
import { API_BASE_URL } from "../../../../lib/config";

export default function AdminInvoicePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<any | null>(null);
  const [invoice, setInvoice] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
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
        const idNum = Number(params.id);
        if (!Number.isFinite(idNum)) {
          notFound();
          return;
        }
        const token = loadAuthState().accessToken;
        const [orderRes, invoiceRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/admin/orders/${idNum}`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_BASE_URL}/api/admin/orders/${idNum}/invoice`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        if (!orderRes.ok) {
          const data = await orderRes.json().catch(() => null);
          throw new Error(
            (data && data.error) || "Failed to load order details"
          );
        }
        if (!invoiceRes.ok) {
          const data = await invoiceRes.json().catch(() => null);
          throw new Error(
            (data && data.error) || "Failed to load invoice"
          );
        }
        const orderData = await orderRes.json();
        const invoiceData = await invoiceRes.json();
        if (!cancelled) {
          setOrder(orderData);
          setInvoice(invoiceData);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "Failed to load invoice");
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
  }, [params.id]);

  if (loading) {
    return <div className="admin-main-card text-sm">Loading invoice…</div>;
  }
  if (error) {
    return <div className="admin-main-card text-sm text-red-600">{error}</div>;
  }
  if (!order || !invoice) {
    notFound();
  }

  const couponDiscount = order.couponDiscount ?? 0;
  const totalDiscount = order.discountTotal ?? 0;
  const productDiscount = totalDiscount - couponDiscount;

  return (
    <div className="admin-main-card space-y-3 text-sm">
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <div className="text-lg font-semibold">Invoice {invoice.invoiceNumber}</div>
          <div className="text-xs text-neutral-600">
            Order {order.orderNumber} • {new Date(order.createdAt).toLocaleString()}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="no-print text-xs px-3 py-1 rounded border border-neutral-400"
            onClick={() => window.print()}
          >
            Print
          </button>
          <Link href="/admin/orders" className="no-print text-xs px-3 py-1 rounded border border-neutral-400">
            Back to orders
          </Link>
        </div>
      </div>

      <div className="invoice-box">
        <div className="invoice-title">Customer and address</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-neutral-800">
          <div className="space-y-1">
            <div className="font-medium">Customer</div>
            <div>{order.customer?.name ?? "-"}</div>
            <div>{order.customer?.email ?? "-"}</div>
          </div>
          <div className="space-y-1">
            <div className="font-medium">Shipping address</div>
            <div>{order.shippingAddress?.line1}</div>
            {order.shippingAddress?.line2 && <div>{order.shippingAddress.line2}</div>}
            <div>
              {order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.pincode}
            </div>
            <div>{order.shippingAddress?.country}</div>
            <div>{order.shippingAddress?.phone}</div>
          </div>
          <div className="space-y-1">
            <div className="font-medium">Billing address</div>
            <div>{order.billingAddress?.line1}</div>
            {order.billingAddress?.line2 && <div>{order.billingAddress.line2}</div>}
            <div>
              {order.billingAddress?.city}, {order.billingAddress?.state} {order.billingAddress?.pincode}
            </div>
            <div>{order.billingAddress?.country}</div>
            <div>{order.billingAddress?.phone}</div>
          </div>
        </div>
      </div>

      <div className="invoice-box">
        <div className="invoice-title">Items</div>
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
        <div className="invoice-summary">
          <div className="label">Subtotal</div>
          <div className="value">₹ {order.subtotal?.toLocaleString() ?? "-"}</div>
          {productDiscount > 0 && (
            <>
              <div className="label">Product discount</div>
              <div className="value">-₹ {productDiscount.toLocaleString()}</div>
            </>
          )}
          {couponDiscount > 0 && (
            <>
              <div className="label">
                Coupon{order.couponCode ? ` (${order.couponCode})` : ""}
              </div>
              <div className="value">-₹ {couponDiscount.toLocaleString()}</div>
            </>
          )}
          <div className="label">GST</div>
          <div className="value">₹ {order.gstAmount?.toLocaleString() ?? "0"}</div>
          <div className="label">Total</div>
          <div className="value">₹ {order.total?.toLocaleString() ?? "-"}</div>
        </div>
      </div>

      <div className="text-xs text-neutral-700">
        Status: {order.status} • Payment: {order.paymentStatus}
      </div>
    </div>
  );
}
