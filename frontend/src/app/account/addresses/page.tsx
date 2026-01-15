"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { createAddress, fetchAddresses } from "../../../lib/api";
import { clearAuthState, loadAuthState } from "../../../lib/auth";

type AddressInput = {
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  phone: string;
};

export default function AccountAddressesPage() {
  const [addresses, setAddresses] = useState<any[]>([]);
  const [form, setForm] = useState<AddressInput>({
    line1: "",
    line2: "",
    city: "",
    state: "",
    pincode: "",
    country: "",
    phone: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const { user, accessToken } = loadAuthState();
    if (!user || user.role !== "CUSTOMER") {
      setError("Please login as a customer to manage addresses.");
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
        const data = await fetchAddresses();
        if (!cancelled) {
          setAddresses(data.items);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "Failed to load addresses");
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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const { user, accessToken } = loadAuthState();
    if (!user || user.role !== "CUSTOMER" || !accessToken) {
      setError("Please login again to save your address.");
      return;
    }
    setSaving(true);
    try {
      const created = await createAddress(form);
      setAddresses((current) => [created, ...current]);
      setForm({
        line1: "",
        line2: "",
        city: "",
        state: "",
        pincode: "",
        country: "",
        phone: "",
      });
      setMessage("Address saved");
    } catch (e: any) {
      if (e?.message === "Unauthorized") {
        clearAuthState();
        setError("Your session has expired. Please login again.");
      } else {
        setError(e.message || "Failed to save address");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="account-layout">
      <aside className="account-sidebar space-y-2">
        <div className="account-sidebar-title">Account</div>
        <nav className="account-nav">
          <Link
            href="/account/orders"
            className="account-nav-link"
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
            className="account-nav-link account-nav-link-active"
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
        <h1 className="account-main-title">Saved addresses</h1>
        {loading && <p className="text-sm text-neutral-600">Loading...</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!loading && !error && (
          <>
            <form onSubmit={handleSubmit} className="space-y-3 text-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <input
                  placeholder="Address line 1"
                  className="cart-input"
                  value={form.line1}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, line1: e.target.value }))
                  }
                  required
                />
                <input
                  placeholder="Address line 2"
                  className="cart-input"
                  value={form.line2}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, line2: e.target.value }))
                  }
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <input
                  placeholder="City"
                  className="cart-input"
                  value={form.city}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, city: e.target.value }))
                  }
                  required
                />
                <input
                  placeholder="State"
                  className="cart-input"
                  value={form.state}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, state: e.target.value }))
                  }
                  required
                />
                <input
                  placeholder="Pincode"
                  className="cart-input"
                  value={form.pincode}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, pincode: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <input
                  placeholder="Country"
                  className="cart-input"
                  value={form.country}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, country: e.target.value }))
                  }
                  required
                />
                <input
                  placeholder="Mobile number"
                  className="cart-input"
                  value={form.phone}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, phone: e.target.value }))
                  }
                  required
                />
              </div>
              <button
                type="submit"
                className="btn-primary btn-primary-small"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save address"}
              </button>
              {message && (
                <p className="text-xs text-green-700">{message}</p>
              )}
            </form>
            <div className="space-y-2 text-sm">
              {addresses.length === 0 && (
                <p className="text-neutral-600">
                  You have no saved addresses yet.
                </p>
              )}
              {addresses.length > 0 && (
                <div className="space-y-2">
                  {addresses.map((a) => (
                    <div
                      key={a.id}
                      className="account-list-card text-xs space-y-1"
                    >
                      <div className="font-medium">
                        {a.line1}
                        {a.line2 ? `, ${a.line2}` : ""}
                      </div>
                      <div>
                        {a.city}, {a.state} {a.pincode}
                      </div>
                      <div>
                        {a.country} • {a.phone}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
