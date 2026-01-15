"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { login } from "../../lib/api";
import { loadAuthState } from "../../lib/auth";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      const { user } = loadAuthState();
      if (user) {
        if (user.role === "CUSTOMER") {
          router.push("/shop");
        } else if (user.role === "ADMIN") {
          router.push("/admin");
        } else if (user.role === "SALESMAN") {
          router.push("/sales");
        } else if (user.role === "MARKETING") {
          router.push("/marketing");
        } else {
          router.push("/");
        }
      } else {
        router.push("/");
      }
    } catch (e: any) {
      setError(e.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="card max-w-md w-full space-y-5">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">Login to your account</h1>
          <p className="text-xs text-neutral-600">
            Use your customer email to view orders and saved addresses.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="form-field">
            <label className="form-label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-input"
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="form-input"
              required
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            className="btn-primary w-full text-sm disabled:opacity-60"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>
        <div className="space-y-2">
          <p className="text-xs text-neutral-600">
            New customer? Create an account to save addresses and view orders.
          </p>
          <Link href="/signup" className="btn-primary btn-primary-small">
            Create your account
          </Link>
        </div>
      </div>
    </div>
  );
}
