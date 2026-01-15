"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { clearAuthState, loadAuthState } from "../../../lib/auth";

export default function AccountProfilePage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    const { user, accessToken } = loadAuthState();
    if (!user || user.role !== "CUSTOMER") {
      setError("Please login as a customer to view profile.");
      setLoading(false);
      return;
    }
    if (!accessToken) {
      clearAuthState();
      setError("Your session has expired. Please login again.");
      setLoading(false);
      return;
    }
    setName(user.name);
    setEmail(user.email);
    setLoading(false);
  }, []);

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
            className="account-nav-link account-nav-link-active"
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
        <h1 className="account-main-title">Profile</h1>
        {loading && <p className="text-sm text-neutral-600">Loading...</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!loading && !error && (
          <div className="space-y-2 text-sm">
            <div>
              <div className="text-xs text-neutral-500">Name</div>
              <div className="font-medium">{name}</div>
            </div>
            <div>
              <div className="text-xs text-neutral-500">Email</div>
              <div className="font-medium">{email}</div>
            </div>
            <p className="text-xs text-neutral-600">
              Use the Addresses section to save your shipping addresses and
              mobile numbers for faster checkout.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
