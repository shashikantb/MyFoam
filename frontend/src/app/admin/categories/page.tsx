"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createAdminCategory,
  fetchAdminCategories,
  updateAdminCategory,
  deleteAdminCategory,
} from "../../../lib/api";
import { loadAuthState } from "../../../lib/auth";

export default function AdminCategoriesPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    slug: "",
    description: "",
  });
  const [savingId, setSavingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    const { user } = loadAuthState();
    if (!user || user.role !== "ADMIN") {
      router.push("/admin/login");
      return;
    }

    let cancelled = false;
    async function load() {
      try {
        const data = await fetchAdminCategories();
        if (!cancelled) {
          setCategories(data.items);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "Failed to load categories");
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

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const created = await createAdminCategory({
        name: form.name,
        slug: form.slug || undefined,
        description: form.description || undefined,
      });
      setCategories((current) => [created, ...current]);
      setForm({ name: "", slug: "", description: "" });
    } catch (e: any) {
      setError(e.message || "Failed to create category");
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleStatus(category: any) {
    try {
      const nextStatus = category.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
      const updated = await updateAdminCategory(category.id, {
        status: nextStatus,
      });
      setCategories((current) =>
        current.map((c) => (c.id === updated.id ? updated : c))
      );
    } catch (e: any) {
      setError(e.message || "Failed to update category");
    }
  }

  function startEdit(category: any) {
    setEditingId(category.id);
    setEditForm({
      name: category.name ?? "",
      slug: category.slug ?? "",
      description: category.description ?? "",
    });
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function handleSaveEdit(categoryId: number) {
    setSavingId(categoryId);
    setError(null);
    try {
      const updated = await updateAdminCategory(categoryId, {
        name: editForm.name || undefined,
        slug: editForm.slug || undefined,
        description: editForm.description || undefined,
      });
      setCategories((current) =>
        current.map((c) => (c.id === updated.id ? updated : c))
      );
      setEditingId(null);
    } catch (e: any) {
      setError(e.message || "Failed to save category");
    } finally {
      setSavingId(null);
    }
  }

  async function handleDelete(category: any) {
    const productCount = category.products?.length ?? 0;
    const message =
      productCount > 0
        ? `This category has ${productCount} products. Delete it anyway? This cannot be undone.`
        : "Delete this category? This cannot be undone.";
    if (!window.confirm(message)) {
      return;
    }
    const categoryId = category.id;
    setDeletingId(categoryId);
    setError(null);
    try {
      await deleteAdminCategory(categoryId);
      setCategories((current) => current.filter((c) => c.id !== categoryId));
      if (editingId === categoryId) {
        setEditingId(null);
      }
    } catch (e: any) {
      setError(e.message || "Failed to delete category");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Admin Categories</h1>
      {loading && <p className="text-sm text-neutral-600">Loading...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card space-y-3 text-sm lg:col-span-1">
          <div className="font-semibold">Create category</div>
          <form className="space-y-3" onSubmit={handleCreate}>
            <div className="form-field">
              <label className="form-label">Name</label>
              <input
                placeholder="Name"
                className="form-input text-xs"
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
              />
            </div>
            <div className="form-field">
              <label className="form-label">Slug</label>
              <input
                placeholder="Slug (optional)"
                className="form-input text-xs"
                value={form.slug}
                onChange={(e) =>
                  setForm((f) => ({ ...f, slug: e.target.value }))
                }
              />
            </div>
            <div className="form-field">
              <label className="form-label">Description</label>
              <input
                placeholder="Description (optional)"
                className="form-input text-xs"
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
              />
            </div>
            <button
              type="submit"
              className="btn-primary btn-primary-small disabled:opacity-60"
              disabled={creating}
            >
              {creating ? "Creating..." : "Create category"}
            </button>
          </form>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <div className="card text-sm">
            <div className="form-field">
              <label className="form-label">Filter categories</label>
              <input
                placeholder="Filter categories by name or slug"
                className="form-input text-xs"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </div>
          </div>
          {categories.length > 0 && (
            <div className="admin-order-list text-sm">
              {categories
                .filter((c) => {
                  if (!filter.trim()) {
                    return true;
                  }
                  const query = filter.toLowerCase();
                  return (
                    String(c.name ?? "").toLowerCase().includes(query) ||
                    String(c.slug ?? "").toLowerCase().includes(query)
                  );
                })
                .map((c) => (
                  <div
                    key={c.id}
                    className="admin-order-card flex items-center justify-between"
                  >
                    <div className="space-y-1">
                      {editingId === c.id ? (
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
                            value={editForm.slug}
                            onChange={(e) =>
                              setEditForm((f) => ({
                                ...f,
                                slug: e.target.value,
                              }))
                            }
                            placeholder="Slug"
                          />
                          <input
                            className="form-input text-xs w-full"
                            value={editForm.description}
                            onChange={(e) =>
                              setEditForm((f) => ({
                                ...f,
                                description: e.target.value,
                              }))
                            }
                            placeholder="Description"
                          />
                        </>
                      ) : (
                        <>
                          <div className="font-medium">{c.name}</div>
                          <div className="text-xs text-neutral-600">
                            {c.slug}
                          </div>
                          <div className="text-xs">
                            Status: {c.status} | Products:{" "}
                            {c.products?.length ?? 0}
                          </div>
                        </>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1 text-xs">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="px-3 py-1 rounded border border-neutral-400"
                          onClick={() =>
                            editingId === c.id ? cancelEdit() : startEdit(c)
                          }
                          disabled={deletingId === c.id}
                        >
                          {editingId === c.id ? "Cancel" : "Edit"}
                        </button>
                        <button
                          type="button"
                          className="px-3 py-1 rounded border border-neutral-400"
                          onClick={() => handleToggleStatus(c)}
                          disabled={deletingId === c.id}
                        >
                          {c.status === "ACTIVE" ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                      <div className="flex gap-2">
                        {editingId === c.id && (
                          <button
                            type="button"
                            className="px-3 py-1 rounded bg-black text-white disabled:opacity-60"
                            onClick={() => handleSaveEdit(c.id)}
                            disabled={savingId === c.id}
                          >
                            {savingId === c.id ? "Saving..." : "Save"}
                          </button>
                        )}
                        <button
                          type="button"
                          className="px-3 py-1 rounded border border-red-500 text-red-600 disabled:opacity-60"
                          onClick={() => handleDelete(c)}
                          disabled={deletingId === c.id}
                        >
                          {deletingId === c.id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
