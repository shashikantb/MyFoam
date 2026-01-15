"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createAdminProduct,
  deleteAdminProduct,
  fetchAdminCategories,
  fetchAdminProducts,
  updateAdminProduct,
  uploadProductImages,
} from "../../../lib/api";
import { loadAuthState } from "../../../lib/auth";

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    sku: "",
    price: "",
    purchasePrice: "",
    discountPercent: "",
    foamType: "MEMORY",
    stockQuantity: "",
    categoryId: "",
    images: "",
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    sku: "",
    price: "",
    purchasePrice: "",
    discountPercent: "",
    foamType: "MEMORY",
    stockQuantity: "",
    status: "ACTIVE",
    images: "",
  });
  const [savingId, setSavingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [uploadingImages, setUploadingImages] = useState(false);

  useEffect(() => {
    const { user } = loadAuthState();
    if (!user || user.role !== "ADMIN") {
      router.push("/admin/login");
      return;
    }

    let cancelled = false;
    async function load() {
      try {
        const [prodRes, catRes] = await Promise.all([
          fetchAdminProducts(),
          fetchAdminCategories(),
        ]);
        if (!cancelled) {
          setProducts(prodRes.items);
          setCategories(catRes.items);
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
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const id = setTimeout(() => {
      setToast(null);
    }, 3000);
    return () => {
      clearTimeout(id);
    };
  }, [toast]);

  function parseNumber(value: string) {
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
  }

  function parseImages(value: string) {
    return value
      .split("\n")
      .map((v) => v.trim())
      .filter(Boolean)
      .map((url, index) => ({ url, sortOrder: index }));
  }

  async function handleImageFileChange(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) {
      return;
    }
    const files = Array.from(fileList).slice(0, 3);
    setUploadingImages(true);
    setError(null);
    try {
      const res = await uploadProductImages(files);
      setForm((f) => ({
        ...f,
        images: res.urls.join("\n"),
      }));
    } catch (e: any) {
      setError(e.message || "Failed to upload images");
    } finally {
      setUploadingImages(false);
    }
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const input: any = {
        name: form.name,
        sku: form.sku,
        price: parseNumber(form.price),
        purchasePrice: parseNumber(form.purchasePrice),
        discountPercent: parseNumber(form.discountPercent),
        foamType: form.foamType,
        stockQuantity: parseNumber(form.stockQuantity),
        categoryId: parseNumber(form.categoryId),
      };
      if (form.images.trim()) {
        input.images = parseImages(form.images);
      }
      const created = await createAdminProduct(input);
      setProducts((current) => [created, ...current]);
      setToast("Product created successfully");
      setForm({
        name: "",
        sku: "",
        price: "",
        purchasePrice: "",
        discountPercent: "",
        foamType: "MEMORY",
        stockQuantity: "",
        categoryId: "",
        images: "",
      });
    } catch (e: any) {
      setError(e.message || "Failed to create product");
    } finally {
      setCreating(false);
    }
  }

  function startEdit(product: any) {
    setEditingId(product.id);
    setEditForm({
      name: product.name ?? "",
      sku: product.sku ?? "",
      price: String(product.price ?? ""),
      purchasePrice:
        product.purchasePrice != null ? String(product.purchasePrice) : "",
      discountPercent:
        product.discountPercent != null
          ? String(product.discountPercent)
          : "",
      foamType: product.foamType ?? "MEMORY",
      stockQuantity:
        product.stockQuantity != null ? String(product.stockQuantity) : "",
      status: product.status ?? "ACTIVE",
      images:
        product.images && product.images.length > 0
          ? product.images.map((img: any) => img.url).join("\n")
          : "",
    });
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function handleSaveEdit(productId: number) {
    setSavingId(productId);
    setError(null);
    try {
      const input: any = {
        name: editForm.name,
        sku: editForm.sku,
        price: parseNumber(editForm.price),
        purchasePrice: parseNumber(editForm.purchasePrice),
        discountPercent: parseNumber(editForm.discountPercent),
        foamType: editForm.foamType,
        stockQuantity: parseNumber(editForm.stockQuantity),
        status: editForm.status,
      };
      input.images = parseImages(editForm.images);
      const updated = await updateAdminProduct(productId, input);
      setProducts((current) =>
        current.map((p) => (p.id === updated.id ? updated : p))
      );
      setEditingId(null);
      setToast("Product updated successfully");
    } catch (e: any) {
      setError(e.message || "Failed to save product");
    } finally {
      setSavingId(null);
    }
  }

  async function handleDelete(product: any) {
    const message =
      product.status === "ACTIVE"
        ? "This product is active. Delete it anyway?"
        : "Delete this product? This cannot be undone.";
    if (!window.confirm(message)) {
      return;
    }
    setDeletingId(product.id);
    setError(null);
    try {
      await deleteAdminProduct(product.id);
      setProducts((current) => current.filter((p) => p.id !== product.id));
      if (editingId === product.id) {
        setEditingId(null);
      }
    } catch (e: any) {
      const msg = e.message || "Failed to delete product";
      setError(msg);
      window.alert(msg);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed top-4 right-4 z-50 rounded bg-black text-white text-xs px-3 py-2 shadow-lg">
          {toast}
        </div>
      )}
      <h1 className="text-xl font-semibold">Admin Products</h1>
      {loading && <p className="text-sm text-neutral-600">Loading...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card space-y-3 text-sm lg:col-span-1">
          <div className="font-semibold">Create product</div>
          <form className="space-y-3" onSubmit={handleCreate}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="form-field">
                <label className="form-label">Name</label>
                <input
                  placeholder="Name"
                  className="form-input"
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                />
              </div>
              <div className="form-field">
                <label className="form-label">SKU</label>
                <input
                  placeholder="SKU"
                  className="form-input"
                  value={form.sku}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, sku: e.target.value }))
                  }
                />
              </div>
              <div className="form-field">
                <label className="form-label">Price</label>
                <input
                  placeholder="Price"
                  className="form-input"
                  value={form.price}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, price: e.target.value }))
                  }
                />
              </div>
              <div className="form-field">
                <label className="form-label">Purchase price</label>
                <input
                  placeholder="Purchase price"
                  className="form-input"
                  value={form.purchasePrice}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, purchasePrice: e.target.value }))
                  }
                />
              </div>
              <div className="form-field">
                <label className="form-label">Discount %</label>
                <input
                  placeholder="Discount %"
                  className="form-input"
                  value={form.discountPercent}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      discountPercent: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="form-field">
                <label className="form-label">Foam type</label>
                <select
                  className="form-input"
                  value={form.foamType}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, foamType: e.target.value }))
                  }
                >
                  <option value="MEMORY">Memory</option>
                  <option value="PU">PU</option>
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Stock quantity</label>
                <input
                  placeholder="Stock quantity"
                  className="form-input"
                  value={form.stockQuantity}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      stockQuantity: e.target.value,
                    }))
                  }
                />
              </div>
            </div>
            <div className="form-field">
              <label className="form-label">Category</label>
              <select
                className="form-input"
                value={form.categoryId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, categoryId: e.target.value }))
                }
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label className="form-label">Product images (up to 3)</label>
              <input
                type="file"
                accept="image/*"
                multiple
                className="form-input"
                onChange={(e) => handleImageFileChange(e.target.files)}
              />
              <p className="text-[11px] text-neutral-500 mt-1">
                You can select up to 3 images. Uploaded image URLs will be
                filled below and used for the product gallery.
              </p>
              <textarea
                placeholder="Image URLs, one per line"
                className="form-input text-xs h-24 mt-2"
                value={form.images}
                onChange={(e) =>
                  setForm((f) => ({ ...f, images: e.target.value }))
                }
              />
              {uploadingImages && (
                <p className="text-[11px] text-neutral-500 mt-1">
                  Uploading images...
                </p>
              )}
            </div>
            <button
              type="submit"
              className="btn-primary btn-primary-small disabled:opacity-60"
              disabled={creating}
            >
              {creating ? "Creating..." : "Create product"}
            </button>
          </form>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <div className="card text-sm">
            <div className="form-field">
              <label className="form-label">Filter products</label>
              <input
                placeholder="Filter products by name, sku or category"
                className="form-input text-xs"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </div>
          </div>
          {products.length > 0 && (
            <div className="admin-order-list text-sm">
              {products
                .filter((p) => {
                  if (!filter.trim()) {
                    return true;
                  }
                  const q = filter.toLowerCase();
                  return (
                    String(p.name ?? "").toLowerCase().includes(q) ||
                    String(p.sku ?? "").toLowerCase().includes(q) ||
                    String(p.category?.name ?? "").toLowerCase().includes(q)
                  );
                })
                .map((p) => (
                  <div
                    key={p.id}
                    className="admin-order-card flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1 text-xs flex-1">
                      {editingId === p.id ? (
                        <>
                          <input
                            className="form-input text-xs w-full"
                            value={editForm.name}
                            onChange={(e) =>
                              setEditForm((f) => ({
                                ...f,
                                name: e.target.value,
                              }))
                            }
                            placeholder="Name"
                          />
                          <input
                            className="form-input text-xs w-full"
                            value={editForm.sku}
                            onChange={(e) =>
                              setEditForm((f) => ({
                                ...f,
                                sku: e.target.value,
                              }))
                            }
                            placeholder="SKU"
                          />
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              className="form-input text-xs w-full"
                              value={editForm.price}
                              onChange={(e) =>
                                setEditForm((f) => ({
                                  ...f,
                                  price: e.target.value,
                                }))
                              }
                              placeholder="Price"
                            />
                            <input
                              className="form-input text-xs w-full"
                              value={editForm.purchasePrice}
                              onChange={(e) =>
                                setEditForm((f) => ({
                                  ...f,
                                  purchasePrice: e.target.value,
                                }))
                              }
                              placeholder="Purchase price"
                            />
                            <input
                              className="form-input text-xs w-full"
                              value={editForm.discountPercent}
                              onChange={(e) =>
                                setEditForm((f) => ({
                                  ...f,
                                  discountPercent: e.target.value,
                                }))
                              }
                              placeholder="Discount %"
                            />
                            <input
                              className="form-input text-xs w-full"
                              value={editForm.stockQuantity}
                              onChange={(e) =>
                                setEditForm((f) => ({
                                  ...f,
                                  stockQuantity: e.target.value,
                                }))
                              }
                              placeholder="Stock"
                            />
                          </div>
                          <select
                            className="form-input text-xs w-full"
                            value={editForm.foamType}
                            onChange={(e) =>
                              setEditForm((f) => ({
                                ...f,
                                foamType: e.target.value,
                              }))
                            }
                          >
                            <option value="MEMORY">Memory</option>
                            <option value="PU">PU</option>
                          </select>
                          <select
                            className="form-input text-xs w-full"
                            value={editForm.status}
                            onChange={(e) =>
                              setEditForm((f) => ({
                                ...f,
                                status: e.target.value,
                              }))
                            }
                          >
                            <option value="ACTIVE">Active</option>
                            <option value="INACTIVE">Inactive</option>
                          </select>
                          <textarea
                            className="form-input text-xs w-full h-20"
                            value={editForm.images}
                            onChange={(e) =>
                              setEditForm((f) => ({
                                ...f,
                                images: e.target.value,
                              }))
                            }
                            placeholder="Image URLs, one per line"
                          />
                        </>
                      ) : (
                        <>
                          <div className="font-medium text-sm">{p.name}</div>
                          <div className="text-neutral-600">
                            SKU: {p.sku} | Category: {p.category?.name ?? "-"}
                          </div>
                          <div>
                            ₹ {p.price.toLocaleString()}{" "}
                            {p.discountPercent ? (
                              <span className="text-xs text-green-700">
                                ({p.discountPercent}% off)
                              </span>
                            ) : null}
                            {p.purchasePrice != null && (
                              <span className="text-xs text-neutral-500 ml-2">
                                (Purchase: ₹{p.purchasePrice.toLocaleString()})
                              </span>
                            )}
                          </div>
                          <div className="text-neutral-700">
                            Foam: {p.foamType} | Stock: {p.stockQuantity}
                          </div>
                          <div className="text-neutral-700">
                            Status: {p.status}
                          </div>
                          {p.images && p.images.length > 0 && (
                            <div className="text-neutral-600">
                              Images: {p.images.length}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1 text-xs">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="px-3 py-1 rounded border border-neutral-400"
                          onClick={() =>
                            editingId === p.id ? cancelEdit() : startEdit(p)
                          }
                          disabled={deletingId === p.id}
                        >
                          {editingId === p.id ? "Cancel" : "Edit"}
                        </button>
                        {editingId === p.id && (
                          <button
                            type="button"
                            className="px-3 py-1 rounded bg-black text-white disabled:opacity-60"
                            onClick={() => handleSaveEdit(p.id)}
                            disabled={savingId === p.id}
                          >
                            {savingId === p.id ? "Saving..." : "Save"}
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        className="px-3 py-1 rounded border border-red-500 text-red-600 disabled:opacity-60"
                        onClick={() => handleDelete(p)}
                        disabled={deletingId === p.id}
                      >
                        {deletingId === p.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
          {!loading && products.length === 0 && (
            <p className="text-sm text-neutral-700">No products found.</p>
          )}
        </div>
      </div>
    </div>
  );
}
