"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { notFound, useParams } from "next/navigation";
import { fetchProduct } from "../../../../lib/api";
import { useCart } from "../../../../lib/cart";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const { addItem } = useCart();
  const [product, setProduct] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ordering, setOrdering] = useState(false);
  const [orderMessage, setOrderMessage] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const id = Number(params.id);
        if (!Number.isFinite(id)) {
          notFound();
          return;
        }
        const data = await fetchProduct(id);
        if (!cancelled) {
          setProduct(data.item);
          setActiveImageIndex(0);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "Failed to load product");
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

  async function handleAddToCart() {
    if (!product) {
      return;
    }
    setOrderMessage(null);
    setOrdering(true);
    try {
      addItem({
        productId: product.id,
        name: product.name,
        price: product.price,
        discountPercent: product.discountPercent,
      }, quantity);
      setOrderMessage("Added to cart. You can review it in your cart.");
    } catch (e: any) {
      setOrderMessage(e.message || "Failed to add product to cart.");
    } finally {
      setOrdering(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-neutral-600">Loading...</p>;
  }

  if (error) {
    return <p className="text-sm text-red-600">{error}</p>;
  }

  if (!product) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="header-btn"
        >
          ← Back to home
        </Link>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
        <div className="card space-y-3">
          {product.images && product.images.length > 0 ? (
            <>
              <div className="aspect-[4/3] w-full rounded bg-neutral-100 flex items-center justify-center text-xs text-neutral-600">
                <img
                  src={product.images[activeImageIndex]?.url}
                  alt={product.name}
                  className="w-full h-full object-cover rounded"
                />
              </div>
              {product.images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto">
                  {product.images.map((img: any, index: number) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setActiveImageIndex(index)}
                      style={{
                        borderRadius: 8,
                        border:
                          index === activeImageIndex
                            ? "2px solid #ff7a00"
                            : "1px solid #e5e7eb",
                        padding: 0,
                        overflow: "hidden",
                        width: 72,
                        height: 72,
                        flex: "0 0 auto",
                        cursor: "pointer",
                        background: "transparent",
                      }}
                    >
                      <img
                        src={img.url}
                        alt={product.name}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                        }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="aspect-[4/3] w-full rounded bg-neutral-100 flex items-center justify-center text-xs text-neutral-600">
              <span>No image available</span>
            </div>
          )}
        </div>
        <div className="card space-y-3 text-sm">
          <h1 className="text-lg font-semibold">{product.name}</h1>
          <div className="flex items-center gap-3">
            {product.discountPercent ? (
              <>
                <div className="text-xl font-semibold">
                  ₹{" "}
                  {Math.round(
                    product.price * (1 - product.discountPercent / 100)
                  ).toLocaleString()}
                </div>
                <div className="price-original">
                  ₹ {product.price.toLocaleString()}
                </div>
                <div className="text-xs text-green-700">
                  {product.discountPercent}% off
                </div>
              </>
            ) : (
              <div className="text-xl font-semibold">
                ₹ {product.price.toLocaleString()}
              </div>
            )}
          </div>
          <ul className="list-disc list-inside text-xs text-neutral-700 space-y-1">
            <li>
              Category:{" "}
              <span className="font-medium">
                {product.category?.name ?? "-"}
              </span>
            </li>
            <li>
              Foam type:{" "}
              <span className="font-medium">{product.foamType ?? "-"}</span>
            </li>
            <li>
              Density:{" "}
              <span className="font-medium">
                {product.density != null ? `${product.density} kg/m³` : "-"}
              </span>
            </li>
            <li>
              Thickness:{" "}
              <span className="font-medium">
                {product.thickness != null ? `${product.thickness} in` : "-"}
              </span>
            </li>
          </ul>
          <div className="flex items-center gap-2 text-xs">
            <span>Quantity</span>
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) =>
                setQuantity(Math.max(1, Number(e.target.value) || 1))
              }
              className="w-16 border rounded px-2 py-1"
            />
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            className="btn-primary w-full text-sm disabled:opacity-60"
            disabled={ordering}
          >
            {ordering ? "Adding..." : "Add to cart"}
          </button>
          {orderMessage && (
            <p className="text-xs text-neutral-700">{orderMessage}</p>
          )}
        </div>
      </div>
    </div>
  );
}
