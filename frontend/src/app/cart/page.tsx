"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "../../lib/cart";
import {
  createAddress,
  createOrder,
  fetchAddresses,
  fetchMyOrders,
  initiatePayment,
} from "../../lib/api";
import { clearAuthState, loadAuthState } from "../../lib/auth";

type AddressInput = {
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  phone: string;
};

export default function CartPage() {
  const router = useRouter();
  const { items, updateQuantity, removeItem, clear } = useCart();
  const [addresses, setAddresses] = useState<any[]>([]);
  const [address, setAddress] = useState<AddressInput>({
    line1: "",
    line2: "",
    city: "",
    state: "",
    pincode: "",
    country: "",
    phone: "",
  });
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [lastOrder, setLastOrder] = useState<any | null>(null);

  useEffect(() => {
    const { user } = loadAuthState();
    if (!user || user.role !== "CUSTOMER") {
      return;
    }
    let cancelled = false;
    async function load() {
      setLoadingAddresses(true);
      try {
        const data = await fetchAddresses();
        if (!cancelled) {
          setAddresses(data.items);
          if (data.items.length > 0) {
            const a = data.items[0];
            setAddress({
              line1: a.line1,
              line2: a.line2 ?? "",
              city: a.city,
              state: a.state,
              pincode: a.pincode,
              country: a.country,
              phone: a.phone,
            });
          }
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "Failed to load addresses");
        }
      } finally {
        if (!cancelled) {
          setLoadingAddresses(false);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const subtotal = items.reduce((sum, item) => {
    const effectivePrice =
      item.discountPercent && item.discountPercent > 0
        ? item.price * (1 - item.discountPercent / 100)
        : item.price;
    return sum + effectivePrice * item.quantity;
  }, 0);

  function scrollToCheckout() {
    const el = document.getElementById("checkout-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
     const firstAddress = document.getElementById("checkout-address-line1");
     if (firstAddress instanceof HTMLInputElement) {
       firstAddress.focus();
     }
  }

  function handleAddressSelect(a: any) {
    setAddress({
      line1: a.line1,
      line2: a.line2 ?? "",
      city: a.city,
      state: a.state,
      pincode: a.pincode,
      country: a.country,
      phone: a.phone,
    });
  }

  async function handleSaveAddress(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const { user, accessToken } = loadAuthState();
    if (!user || !accessToken || user.role !== "CUSTOMER") {
      setError("Please sign up or login to save your address.");
      router.push("/signup?redirect=/cart");
      return;
    }
    try {
      const created = await createAddress(address);
      setAddresses((current) => [created, ...current]);
      setMessage("Address saved");
    } catch (err: any) {
      if (err?.message === "Unauthorized") {
        clearAuthState();
        setError("Your session has expired. Please login again.");
        router.push("/login?redirect=/cart");
      } else {
        setError(err.message || "Failed to save address");
      }
    }
  }

  async function handleCheckout(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const { user, accessToken } = loadAuthState();
    if (!user || !accessToken || user.role !== "CUSTOMER") {
      setError("Please sign up or login to checkout.");
      router.push("/signup?redirect=/cart");
      return;
    }
    if (items.length === 0) {
      setError("Cart is empty.");
      return;
    }
    if (
      !address.line1 ||
      !address.city ||
      !address.state ||
      !address.pincode ||
      !address.country ||
      !address.phone
    ) {
      setError("Please fill all required address fields.");
      return;
    }

    setCheckoutLoading(true);
    try {
      await createAddress(address);
      const order = await createOrder({
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        shippingAddress: {
          line1: address.line1,
          line2: address.line2,
          city: address.city,
          state: address.state,
          pincode: address.pincode,
          country: address.country,
          phone: address.phone,
        },
        couponCode: couponCode.trim() || undefined,
      });
      try {
        await initiatePayment({
          orderId: order.id,
          gatewayType: "COD",
        });
      } catch {}
      clear();
      setLastOrder(order);
      setMessage(
        `Order ${order.orderNumber} placed successfully with Cash on Delivery. You can review it in My Orders.`
      );
    } catch (err: any) {
      if (err?.message === "Unauthorized") {
        clearAuthState();
        setError("Your session has expired. Please login again to checkout.");
        router.push("/login?redirect=/cart");
      } else {
        setError(err.message || "Checkout failed");
      }
    } finally {
      setCheckoutLoading(false);
    }
  }

  return (
    <div className="cart-page">
      <section className="cart-section">
        <h1 className="cart-title">Cart</h1>
        <div className="cart-layout">
          <div>
            <div className="card cart-items-card">
              <div className="cart-items-header">
                <div className="cart-items-title">Items in your cart</div>
                {items.length > 0 && (
                  <button
                    type="button"
                    className="cart-clear"
                    onClick={clear}
                  >
                    Clear cart
                  </button>
                )}
              </div>
              {items.length === 0 && (
                <p className="cart-empty">Your cart is empty.</p>
              )}
              {items.length > 0 && (
                <div className="cart-items-list">
                  {items.map((item) => (
                    <div key={item.productId} className="cart-item-row">
                      <div className="cart-item-info">
                        <div className="cart-item-name">{item.name}</div>
                        <div className="cart-item-meta">
                          {item.discountPercent ? (
                            <>
                              <span className="cart-item-price">
                                ₹{" "}
                                {Math.round(
                                  item.price * (1 - item.discountPercent / 100)
                                ).toLocaleString()}
                              </span>
                              <span className="price-original">
                                ₹ {item.price.toLocaleString()}
                              </span>
                              <span className="cart-item-discount">
                                {item.discountPercent}% off
                              </span>
                            </>
                          ) : (
                            <span className="cart-item-price">
                              ₹ {item.price.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="cart-item-actions">
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) =>
                            updateQuantity(
                              item.productId,
                              Number(e.target.value) || 1
                            )
                          }
                          className="cart-qty-input"
                        />
                        <button
                          type="button"
                          className="cart-remove"
                          onClick={() => removeItem(item.productId)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="cart-summary-column">
            <div className="card cart-summary-card">
              <div className="cart-summary-header">
                <span className="cart-summary-title">Order summary</span>
                <span className="cart-summary-total">
                  ₹ {subtotal.toLocaleString()}
                </span>
              </div>
              <p className="cart-summary-note">
                Taxes and discounts are calculated at checkout.
              </p>
              <button
                type="button"
                onClick={scrollToCheckout}
                disabled={items.length === 0}
                className="btn-primary cart-summary-cta disabled:opacity-60"
              >
                Proceed to checkout
              </button>
            </div>
          </div>
        </div>
      </section>

      <section id="checkout-section" className="cart-section">
        <h2 className="cart-subtitle">Checkout</h2>
        <form
          className="checkout-layout"
          onSubmit={handleCheckout}
        >
          <div className="space-y-4">
            <div className="card checkout-card text-sm">
              <div className="flex items-center justify-between">
                <div className="font-medium">Shipping address</div>
                {loadingAddresses && (
                  <div className="text-xs text-neutral-600">
                    Loading saved addresses...
                  </div>
                )}
              </div>
              {addresses.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-medium">Saved addresses</div>
                  <div className="space-y-1">
                    {addresses.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => handleAddressSelect(a)}
                        className="w-full border rounded px-2 py-1 text-xs text-left hover:bg-neutral-50"
                      >
                        {a.line1}, {a.city}, {a.state} {a.pincode}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="space-y-2">
                <input
                  placeholder="Coupon code (optional)"
                  className="cart-input"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                />
                <div className="checkout-grid-two">
                  <input
                    id="checkout-address-line1"
                    placeholder="Address line 1"
                    className="cart-input"
                    value={address.line1}
                    onChange={(e) =>
                      setAddress((a) => ({ ...a, line1: e.target.value }))
                    }
                  />
                  <input
                    placeholder="Address line 2"
                    className="cart-input"
                    value={address.line2}
                    onChange={(e) =>
                      setAddress((a) => ({ ...a, line2: e.target.value }))
                    }
                  />
                </div>
                <div className="checkout-grid-three">
                  <input
                    placeholder="City"
                    className="cart-input"
                    value={address.city}
                    onChange={(e) =>
                      setAddress((a) => ({ ...a, city: e.target.value }))
                    }
                  />
                  <input
                    placeholder="State"
                    className="cart-input"
                    value={address.state}
                    onChange={(e) =>
                      setAddress((a) => ({ ...a, state: e.target.value }))
                    }
                  />
                  <input
                    placeholder="Pincode"
                    className="cart-input"
                    value={address.pincode}
                    onChange={(e) =>
                      setAddress((a) => ({ ...a, pincode: e.target.value }))
                    }
                  />
                </div>
                <div className="checkout-grid-two">
                  <input
                    placeholder="Country"
                    className="cart-input"
                    value={address.country}
                    onChange={(e) =>
                      setAddress((a) => ({ ...a, country: e.target.value }))
                    }
                  />
                  <input
                    placeholder="Phone"
                    className="cart-input"
                    value={address.phone}
                    onChange={(e) =>
                      setAddress((a) => ({ ...a, phone: e.target.value }))
                    }
                  />
                </div>
                <div className="cart-address-actions">
                  <button
                    type="button"
                    onClick={handleSaveAddress}
                    className="cart-address-save"
                  >
                    Save address
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <div className="card checkout-card text-sm space-y-2">
              <div className="font-medium">Order summary</div>
              <div className="flex items-center justify-between">
                <span>Subtotal</span>
                <span className="font-semibold">
                  ₹ {subtotal.toLocaleString()}
                </span>
              </div>
              <p className="text-xs text-neutral-600">
                Coupons, discounts and GST are applied after placing the order.
              </p>
            </div>
            <div className="card checkout-card text-sm space-y-3">
              <div className="font-medium">Payment</div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="COD"
                  checked
                  readOnly
                />
                <span>Cash on delivery</span>
              </label>
              <button
                type="submit"
                className="btn-primary cart-pay-cta disabled:opacity-60"
                disabled={checkoutLoading || items.length === 0}
              >
                {checkoutLoading ? "Placing order..." : "Pay now (COD)"}
              </button>
              {error && <p className="text-xs text-red-600">{error}</p>}
              {message && (
                <p className="text-xs text-green-700">{message}</p>
              )}
            </div>
          </div>
        </form>
        {lastOrder && (
          <div className="card checkout-card text-xs space-y-1">
            <div className="font-medium">Price breakdown</div>
            <div>
              Subtotal: ₹ {lastOrder.subtotal?.toLocaleString() ?? "-"}
            </div>
            {(() => {
              const couponDiscount = lastOrder.couponDiscount ?? 0;
              const totalDiscount = lastOrder.discountTotal ?? 0;
              const productDiscount = totalDiscount - couponDiscount;
              return productDiscount > 0 ? (
                <div>
                  Product discount: -₹{" "}
                  {productDiscount.toLocaleString()}
                </div>
              ) : null;
            })()}
            {lastOrder.couponDiscount ? (
              <div>
                Coupon
                {lastOrder.couponCode
                  ? ` (${lastOrder.couponCode})`
                  : ""}:{" "}
                -₹ {lastOrder.couponDiscount.toLocaleString()}
              </div>
            ) : null}
            <div>
              GST: ₹ {lastOrder.gstAmount?.toLocaleString() ?? "0"}
            </div>
            <div className="font-medium">
              Total: ₹ {lastOrder.total?.toLocaleString() ?? "-"}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
