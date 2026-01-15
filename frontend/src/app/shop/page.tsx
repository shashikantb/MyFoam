"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import { fetchCategories, fetchProducts } from "../../lib/api";

function ShopContent() {
  const searchParams = useSearchParams();
  const paramsKey = searchParams.toString();
  const categoryIdParam = searchParams.get("categoryId");
  const foamType = searchParams.get("foamType") || undefined;
  const search = searchParams.get("search") || "";
  const categoryId =
    categoryIdParam && !Number.isNaN(Number(categoryIdParam))
      ? Number(categoryIdParam)
      : undefined;

  const [categories, setCategories] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [cats, prods] = await Promise.all([
          fetchCategories(),
          fetchProducts({
            categoryId,
            foamType,
            search: search.trim() || undefined,
          }),
        ]);
        if (!cancelled) {
          setCategories(cats.items);
          setProducts(prods.items);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "Failed to load products");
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
  }, [categoryId, foamType, search]);

  return (
    <div className="space-y-4">
      <div className="hero">
        <div className="hero-content">
          <h1>Premium Foam for Better Sleep</h1>
          <p>Memory Foam • PU Foam • Custom Sizes</p>
        </div>
      </div>
      <div className="shop-layout">
        <aside>
          <div className="filter-card text-xs">
            <form key={paramsKey} action="/shop" method="GET">
              <div className="flex items-center justify-between mb-3">
                <div className="filter-title">Filters</div>
                <Link href="/shop" className="clear-filters">
                  Clear all
                </Link>
              </div>
              <div className="filter-group">
                <div className="filter-group-title">Foam type</div>
                <div>
                  <label>
                    <input
                      type="radio"
                      name="foamType"
                      value="MEMORY"
                      defaultChecked={foamType === "MEMORY"}
                    />
                    <span>Memory foam</span>
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="foamType"
                      value="PU"
                      defaultChecked={foamType === "PU"}
                    />
                    <span>PU foam</span>
                  </label>
                </div>
              </div>
              <div className="filter-group">
                <div className="filter-group-title">Category</div>
                <div className="filter-options">
                  {categories.map((c) => (
                    <label key={c.id}>
                      <input
                        type="radio"
                        name="categoryId"
                        value={c.id}
                        defaultChecked={categoryId === c.id}
                      />
                      <span>{c.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <button type="submit" className="btn-primary filter-apply text-xs">
                Apply filters
              </button>
            </form>
          </div>
        </aside>
        <section className="space-y-2">
          {loading && (
            <p className="text-sm text-neutral-600">Loading...</p>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
          {!loading && !error && products.length === 0 && (
            <p className="text-sm text-neutral-700">No products found.</p>
          )}
          {products.length > 0 && (
            <div className="product-grid">
              {products.map((p) => (
                <Link
                  key={p.id}
                  href={`/shop/products/${p.id}`}
                  className="product-card text-sm"
                >
                  <div className="product-card-image">
                    {p.images && p.images.length > 0 ? (
                      <img src={p.images[0].url} alt={p.name} />
                    ) : (
                      <span className="product-card-image-placeholder">
                        No image available
                      </span>
                    )}
                  </div>
                  <div className="mb-2">
                    <div className="font-medium mb-1">{p.name}</div>
                    <div className="text-xs text-neutral-600">
                      {p.foamType ?? "-"}{" "}
                      {p.thickness != null ? `• ${p.thickness} in` : ""}
                    </div>
                  </div>
                  <div className="product-card-footer">
                    <div>
                      {p.discountPercent ? (
                        <>
                          <div className="price">
                            ₹{" "}
                            {Math.round(
                              p.price * (1 - p.discountPercent / 100)
                            ).toLocaleString()}
                          </div>
                          <div className="price-original">
                            ₹ {p.price.toLocaleString()}
                          </div>
                          <div className="text-xs text-green-700">
                            {p.discountPercent}% off
                          </div>
                        </>
                      ) : (
                        <div className="price">
                          ₹ {p.price.toLocaleString()}
                        </div>
                      )}
                    </div>
                    <span className="btn-primary btn-primary-small">
                      View details
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ShopContent />
    </Suspense>
  );
}
