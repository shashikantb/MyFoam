"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { AuthUser, clearAuthState, loadAuthState } from "../lib/auth";
import { useCart } from "../lib/cart";

export function HeaderBar() {
  const { totalItems } = useCart();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const state = loadAuthState();
    setUser(state.user);

    function handleAuthChange() {
      const next = loadAuthState();
      setUser(next.user);
    }

    window.addEventListener("storage", handleAuthChange);
    window.addEventListener("auth-state-changed", handleAuthChange as EventListener);
    return () => {
      window.removeEventListener("storage", handleAuthChange);
      window.removeEventListener(
        "auth-state-changed",
        handleAuthChange as EventListener
      );
    };
  }, []);

  function handleLogout() {
    clearAuthState();
    setUser(null);
    setIsMobileMenuOpen(false);
    router.push("/");
  }

  function toggleMobileMenu() {
    setIsMobileMenuOpen((prev) => !prev);
  }

  function renderAuthButtons() {
    if (user) {
      if (user.role === "CUSTOMER") {
        const isInAccount = pathname.startsWith("/account");
        return (
          <>
            {!isInAccount && (
              <Link href="/account/orders" className="header-btn">
                <span className="header-icon">👤</span>
                <span className="header-label">Account</span>
              </Link>
            )}
            <button
              type="button"
              className="header-btn"
              onClick={handleLogout}
            >
              <span className="header-icon">↪️</span>
              <span className="header-label">Logout</span>
            </button>
          </>
        );
      }

      if (user.role === "ADMIN") {
        const isInAdmin = pathname.startsWith("/admin");
        return (
          <>
            {!isInAdmin && (
              <Link href="/admin" className="header-btn">
                <span className="header-icon">🛡️</span>
                <span className="header-label">Admin</span>
              </Link>
            )}
            <button
              type="button"
              className="header-btn"
              onClick={handleLogout}
            >
              <span className="header-icon">↪️</span>
              <span className="header-label">Logout</span>
            </button>
          </>
        );
      }

      if (user.role === "SALESMAN") {
        const isInSales = pathname.startsWith("/sales");
        return (
          <>
            {!isInSales && (
              <Link href="/sales" className="header-btn">
                <span className="header-icon">💼</span>
                <span className="header-label">Sales</span>
              </Link>
            )}
            <button
              type="button"
              className="header-btn"
              onClick={handleLogout}
            >
              <span className="header-icon">↪️</span>
              <span className="header-label">Logout</span>
            </button>
          </>
        );
      }

      if (user.role === "MARKETING") {
        const isInMarketing = pathname.startsWith("/marketing");
        return (
          <>
            {!isInMarketing && (
              <Link href="/marketing" className="header-btn">
                <span className="header-icon">📢</span>
                <span className="header-label">Marketing</span>
              </Link>
            )}
            <button
              type="button"
              className="header-btn"
              onClick={handleLogout}
            >
              <span className="header-icon">↪️</span>
              <span className="header-label">Logout</span>
            </button>
          </>
        );
      }
    }

    return (
      <Link href="/login" className="header-btn">
        <span className="header-icon">👤</span>
        <span className="header-label">Login</span>
      </Link>
    );
  }

  function renderNavItems() {
    return (
      <>
        <Link href="/cart" className="header-btn">
          <span className="header-icon">🛒</span>
          <span className="header-label">
            Cart{totalItems > 0 ? ` (${totalItems})` : ""}
          </span>
        </Link>
        {renderAuthButtons()}
      </>
    );
  }

  return (
    <header className="header">
      <div className="header-inner">
        <div className="header-left">
          <Link href="/" className="logo">
            MyFoam
          </Link>
        </div>
        <div className="header-center">
          <form action="/shop" method="GET" className="header-search">
            <div className="search-box">
              <span className="search-icon">🔍</span>
              <input name="search" placeholder="Search foam, mattress, pillow" />
            </div>
          </form>
        </div>
        <div className="header-right header-right-desktop">{renderNavItems()}</div>
        <button
          type="button"
          className="header-mobile-toggle"
          onClick={toggleMobileMenu}
        >
          <span className="header-icon">{isMobileMenuOpen ? "✕" : "☰"}</span>
        </button>
      </div>
      {isMobileMenuOpen && (
        <div className="header-mobile-menu">{renderNavItems()}</div>
      )}
    </header>
  );
}
