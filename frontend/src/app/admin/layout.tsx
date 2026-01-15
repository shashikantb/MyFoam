"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const adminLinks = [
  { href: "/admin", icon: "🏠", label: "Dashboard" },
  { href: "/admin/products", icon: "📦", label: "Products" },
  { href: "/admin/categories", icon: "🗂", label: "Categories" },
  { href: "/admin/orders", icon: "🧾", label: "Orders" },
  { href: "/admin/users", icon: "👤", label: "Users" },
  { href: "/admin/payments", icon: "💳", label: "Payments" },
  { href: "/admin/gst", icon: "🧮", label: "GST" },
  { href: "/admin/cms", icon: "📣", label: "CMS" },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-title">Admin</div>
        <nav className="admin-nav">
          {adminLinks.map((link) => (
            <Link key={link.href} href={link.href} className="admin-nav-link">
              <span className="admin-nav-icon">{link.icon}</span>
              <span>{link.label}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <div className="admin-main">
        <div className="admin-top-nav">
          <div className="admin-top-nav-inner">
            {adminLinks.map((link) => {
              const isDashboard = link.href === "/admin";
              const isActive = isDashboard
                ? pathname === "/admin"
                : pathname === link.href ||
                  pathname.startsWith(link.href + "/");

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={
                    "admin-top-nav-link" +
                    (isActive ? " admin-top-nav-link-active" : "")
                  }
                >
                  <span className="admin-nav-icon">{link.icon}</span>
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
        <div className="admin-main-card">{children}</div>
      </div>
    </div>
  );
}
