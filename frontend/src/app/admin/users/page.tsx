"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createAdminUser,
  fetchAdminUsers,
  updateUserStatus,
  resetAdminUserPassword,
  updateAdminUser,
} from "../../../lib/api";
import { loadAuthState } from "../../../lib/auth";

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [sortBy, setSortBy] = useState<string>("createdAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "SALESMAN",
    commissionRate: "",
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    role: "SALESMAN",
    commissionRate: "",
    isActive: true,
  });
  const [savingId, setSavingId] = useState<number | null>(null);

  useEffect(() => {
    const { user } = loadAuthState();
    if (!user || user.role !== "ADMIN") {
      router.push("/admin/login");
      return;
    }

    let cancelled = false;
    async function load() {
      try {
        const data = await fetchAdminUsers();
        if (!cancelled) {
          setUsers(data.items);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "Failed to load users");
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

  async function handleToggleActive(user: any) {
    try {
      const updated = await updateUserStatus(user.id, !user.isActive);
      setUsers((current) =>
        current.map((u) => (u.id === updated.id ? updated : u))
      );
    } catch (e: any) {
      setError(e.message || "Failed to update user status");
    }
  }

  async function handleResetPassword(user: any) {
    const password = window.prompt(
      `Enter new password for ${user.email}`
    );
    if (!password) {
      return;
    }
    setError(null);
    try {
      await resetAdminUserPassword(user.id, password);
      window.alert("Password updated");
    } catch (e: any) {
      setError(e.message || "Failed to reset password");
    }
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const input: any = { ...form };
      if (form.commissionRate) {
        input.commissionRate = Number(form.commissionRate);
      } else {
        delete input.commissionRate;
      }
      const created = await createAdminUser(input);
      setUsers((current) => [created, ...current]);
      setForm({
        name: "",
        email: "",
        password: "",
        role: "SALESMAN",
        commissionRate: "",
      });
    } catch (e: any) {
      setError(e.message || "Failed to create user");
    } finally {
      setCreating(false);
    }
  }

  function startEdit(user: any) {
    setEditingId(user.id);
    setEditForm({
      name: user.name,
      email: user.email,
      role: user.role,
      commissionRate:
        user.commissionRate != null ? String(user.commissionRate) : "",
      isActive: user.isActive,
    });
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function handleSaveEdit(userId: number) {
    setSavingId(userId);
    setError(null);
    try {
      const input: any = {
        name: editForm.name,
        email: editForm.email,
        role: editForm.role,
        isActive: editForm.isActive,
      };
      if (editForm.commissionRate.trim()) {
        const rate = Number(editForm.commissionRate);
        if (Number.isFinite(rate)) {
          input.commissionRate = rate;
        }
      } else {
        input.commissionRate = null;
      }
      const updated = await updateAdminUser(userId, input);
      setUsers((current) =>
        current.map((u) => (u.id === updated.id ? updated : u))
      );
      setEditingId(null);
    } catch (e: any) {
      setError(e.message || "Failed to save user");
    } finally {
      setSavingId(null);
    }
  }

  function toggleSelectAll(visibleUsers: any[]) {
    const visibleIds = visibleUsers.map((u) => u.id);
    const allSelected = visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((current) => current.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((current) => Array.from(new Set([...current, ...visibleIds])));
    }
  }

  function toggleSelectOne(id: number) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
    );
  }

  function handleHeaderSort(column: string) {
    setSortBy((current) => {
      if (current === column) {
        setSortDirection((dir) => (dir === "asc" ? "desc" : "asc"));
        return current;
      }
      setSortDirection("asc");
      return column;
    });
  }

  function getSortedFilteredUsers() {
    const filtered = users.filter((u) => {
      if (!filter.trim()) {
        return true;
      }
      const q = filter.toLowerCase();
      return (
        String(u.name ?? "").toLowerCase().includes(q) ||
        String(u.email ?? "").toLowerCase().includes(q) ||
        String(u.role ?? "").toLowerCase().includes(q)
      );
    });

    const sorted = [...filtered].sort((a, b) => {
      const dir = sortDirection === "asc" ? 1 : -1;
      if (sortBy === "name" || sortBy === "email" || sortBy === "role") {
        const av = String(a[sortBy] ?? "").toLowerCase();
        const bv = String(b[sortBy] ?? "").toLowerCase();
        if (av < bv) return -1 * dir;
        if (av > bv) return 1 * dir;
        return 0;
      }
      if (sortBy === "createdAt" || sortBy === "updatedAt" || sortBy === "lastLoginAt") {
        const av = a[sortBy] ? new Date(a[sortBy]).getTime() : 0;
        const bv = b[sortBy] ? new Date(b[sortBy]).getTime() : 0;
        if (av < bv) return -1 * dir;
        if (av > bv) return 1 * dir;
        return 0;
      }
      const av = a[sortBy];
      const bv = b[sortBy];
      if (av === bv) return 0;
      return av > bv ? dir : -dir;
    });

    return sorted;
  }

  function formatDate(value: any) {
    if (!value) {
      return "-";
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "-";
    }
    return date.toLocaleDateString();
  }

  function SortIcon({ column }: { column: string }) {
    if (sortBy !== column) {
      return null;
    }
    return <span className="ml-1 text-[10px]">{sortDirection === "asc" ? "▲" : "▼"}</span>;
  }

  const visibleUsers = getSortedFilteredUsers();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">User Management</h1>
      {loading && <p className="text-sm text-neutral-600">Loading...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card space-y-3 text-sm lg:col-span-1">
          <div className="font-semibold">Create user</div>
          <form className="space-y-3" onSubmit={handleCreate}>
            <div className="form-field">
              <label className="form-label">Name</label>
              <input
                placeholder="Full name"
                className="form-input"
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
              />
            </div>
            <div className="form-field">
              <label className="form-label">Email</label>
              <input
                placeholder="name@example.com"
                className="form-input"
                value={form.email}
                onChange={(e) =>
                  setForm((f) => ({ ...f, email: e.target.value }))
                }
              />
            </div>
            <div className="form-field">
              <label className="form-label">Password</label>
              <input
                placeholder="Set password"
                type="password"
                className="form-input"
                value={form.password}
                onChange={(e) =>
                  setForm((f) => ({ ...f, password: e.target.value }))
                }
              />
            </div>
            <div className="form-field">
              <label className="form-label">Role</label>
              <select
                className="form-input"
                value={form.role}
                onChange={(e) =>
                  setForm((f) => ({ ...f, role: e.target.value }))
                }
              >
                <option value="ADMIN">Admin</option>
                <option value="SALESMAN">Salesman</option>
                <option value="MARKETING">Marketing</option>
                <option value="CUSTOMER">Customer</option>
              </select>
            </div>
            {form.role === "SALESMAN" && (
              <div className="form-field">
                <label className="form-label">Commission %</label>
                <input
                  placeholder="Commission %"
                  className="form-input"
                  value={form.commissionRate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, commissionRate: e.target.value }))
                  }
                />
              </div>
            )}
            <button
              type="submit"
              className="btn-primary btn-primary-small disabled:opacity-60"
              disabled={creating}
            >
              {creating ? "Creating..." : "Create user"}
            </button>
          </form>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <div className="text-sm space-y-2">
            <div className="form-field">
              <label className="form-label">Search internal users</label>
              <input
                placeholder="Search by name, email or role"
                className="form-input text-xs w-full rounded-full"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-neutral-600">
              <div>
                Bulk actions
                <span className="ml-2 inline-flex items-center gap-1 text-[11px] opacity-60">
                  <button
                    type="button"
                    className="px-2 py-1 rounded border border-neutral-300 bg-white cursor-not-allowed"
                    disabled
                  >
                    Disable selected
                  </button>
                  <button
                    type="button"
                    className="px-2 py-1 rounded border border-neutral-300 bg-white cursor-not-allowed"
                    disabled
                  >
                    Delete selected
                  </button>
                </span>
              </div>
              <div>
                {selectedIds.length > 0
                  ? `${selectedIds.length} selected`
                  : "No users selected"}
              </div>
            </div>
          </div>
          {visibleUsers.length > 0 ? (
            <div className="mt-2 overflow-x-auto border border-neutral-200 rounded-lg bg-white">
              <table className="min-w-full text-xs table-fixed">
                <thead className="bg-gray-50 text-[11px] text-neutral-600 sticky top-0 z-10">
                  <tr>
                    <th className="w-10 px-3 py-2 text-left">
                      <input
                        type="checkbox"
                        aria-label="Select all users"
                        checked={
                          visibleUsers.length > 0 &&
                          visibleUsers.every((u) => selectedIds.includes(u.id))
                        }
                        onChange={() => toggleSelectAll(visibleUsers)}
                      />
                    </th>
                    <th
                      className="px-3 py-2 text-left cursor-pointer select-none"
                      onClick={() => handleHeaderSort("name")}
                    >
                      <span className="inline-flex items-center">
                        Name
                        <SortIcon column="name" />
                      </span>
                    </th>
                    <th
                      className="px-3 py-2 text-left cursor-pointer select-none"
                      onClick={() => handleHeaderSort("email")}
                    >
                      <span className="inline-flex items-center">
                        E-mail
                        <SortIcon column="email" />
                      </span>
                    </th>
                    <th
                      className="px-3 py-2 text-left cursor-pointer select-none"
                      onClick={() => handleHeaderSort("role")}
                    >
                      <span className="inline-flex items-center">
                        Role
                        <SortIcon column="role" />
                      </span>
                    </th>
                    <th className="px-3 py-2 text-left">Commission %</th>
                    <th
                      className="px-3 py-2 text-left cursor-pointer select-none"
                      onClick={() => handleHeaderSort("createdAt")}
                    >
                      <span className="inline-flex items-center">
                        Date created
                        <SortIcon column="createdAt" />
                      </span>
                    </th>
                    <th
                      className="px-3 py-2 text-left cursor-pointer select-none"
                      onClick={() => handleHeaderSort("updatedAt")}
                    >
                      <span className="inline-flex items-center">
                        Date modified
                        <SortIcon column="updatedAt" />
                      </span>
                    </th>
                    <th
                      className="px-3 py-2 text-left cursor-pointer select-none"
                      onClick={() => handleHeaderSort("lastLoginAt")}
                    >
                      <span className="inline-flex items-center">
                        Last login date
                        <SortIcon column="lastLoginAt" />
                      </span>
                    </th>
                    <th className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleUsers.map((u, index) => {
                    const isSelected = selectedIds.includes(u.id);
                    const isEditing = editingId === u.id;
                    return (
                      <tr
                        key={u.id}
                        className={
                          (index % 2 === 0 ? "bg-white" : "bg-gray-50") +
                          " hover:bg-orange-50 cursor-pointer"
                        }
                        onClick={() => {}}
                      >
                        <td className="px-3 py-2 align-middle">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              e.stopPropagation();
                              toggleSelectOne(u.id);
                            }}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </td>
                        <td className="px-3 py-2 align-middle">
                          {isEditing ? (
                            <input
                              className="form-input text-xs h-7"
                              value={editForm.name}
                              onChange={(e) =>
                                setEditForm((f) => ({ ...f, name: e.target.value }))
                              }
                            />
                          ) : (
                            <div className="truncate text-xs font-medium text-neutral-900">
                              {u.name}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2 align-middle">
                          {isEditing ? (
                            <input
                              className="form-input text-xs h-7"
                              value={editForm.email}
                              onChange={(e) =>
                                setEditForm((f) => ({ ...f, email: e.target.value }))
                              }
                            />
                          ) : (
                            <div className="truncate text-xs text-neutral-700">
                              {u.email}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2 align-middle">
                          {isEditing ? (
                            <select
                              className="form-input text-xs h-7 py-0"
                              value={editForm.role}
                              onChange={(e) =>
                                setEditForm((f) => ({ ...f, role: e.target.value }))
                              }
                            >
                              <option value="ADMIN">Admin</option>
                              <option value="SALESMAN">Salesman</option>
                              <option value="MARKETING">Marketing</option>
                              <option value="CUSTOMER">Customer</option>
                            </select>
                          ) : (
                            <span
                              className={
                                "inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-medium border " +
                                (u.role === "ADMIN"
                                  ? "bg-blue-50 text-blue-700 border-blue-200"
                                  : u.role === "CUSTOMER"
                                  ? "bg-gray-100 text-gray-700 border-gray-300"
                                  : u.role === "MARKETING"
                                  ? "bg-green-50 text-green-700 border-green-200"
                                  : "bg-orange-50 text-orange-700 border-orange-200")
                              }
                            >
                              {u.role}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 align-middle text-xs text-neutral-700">
                          {isEditing ? (
                            editForm.role === "SALESMAN" ? (
                              <input
                                className="form-input text-xs h-7 w-16"
                                value={editForm.commissionRate}
                                onChange={(e) =>
                                  setEditForm((f) => ({
                                    ...f,
                                    commissionRate: e.target.value,
                                  }))
                                }
                              />
                            ) : (
                              "-"
                            )
                          ) : u.commissionRate != null ? (
                            u.commissionRate + "%"
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="px-3 py-2 align-middle text-xs text-neutral-700">
                          {formatDate(u.createdAt)}
                        </td>
                        <td className="px-3 py-2 align-middle text-xs text-neutral-700">
                          {formatDate(u.updatedAt)}
                        </td>
                        <td className="px-3 py-2 align-middle text-xs text-neutral-700">
                          {formatDate(u.lastLoginAt)}
                        </td>
                        <td className="px-3 py-2 align-middle">
                          <div className="flex justify-end gap-2">
                            {isEditing ? (
                              <>
                                <button
                                  type="button"
                                  className="text-green-600 hover:text-green-800 text-xs"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSaveEdit(u.id);
                                  }}
                                  disabled={savingId === u.id}
                                >
                                  {savingId === u.id ? "..." : "Save"}
                                </button>
                                <button
                                  type="button"
                                  className="text-gray-500 hover:text-gray-700 text-xs"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    cancelEdit();
                                  }}
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  className="p-1 rounded-full text-neutral-500 hover:text-neutral-900 hover:bg-gray-100"
                                  aria-label="Edit user"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    startEdit(u);
                                  }}
                                >
                                  <span aria-hidden="true">✏️</span>
                                </button>
                                <button
                                  type="button"
                                  className="p-1 rounded-full text-blue-500 hover:text-blue-700 hover:bg-blue-50"
                                  aria-label="Reset password"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleResetPassword(u);
                                  }}
                                >
                                  <span aria-hidden="true">🔑</span>
                                </button>
                                <button
                                  type="button"
                                  className={`p-1 rounded-full ${
                                    u.isActive ? "text-red-500" : "text-green-500"
                                  } hover:bg-gray-100`}
                                  aria-label={u.isActive ? "Disable" : "Enable"}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleActive(u);
                                  }}
                                >
                                  <span aria-hidden="true">
                                    {u.isActive ? "🚫" : "✅"}
                                  </span>
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            !loading && (
              <p className="text-sm text-neutral-700">No users found.</p>
            )
          )}
        </div>
      </div>
    </div>
  );
}
