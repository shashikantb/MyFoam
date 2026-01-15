"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createAdminBanner,
  createAdminPage,
  createNotificationTemplate,
  fetchAdminBanners,
  fetchAdminPages,
  fetchNotificationTemplates,
} from "../../../lib/api";
import { loadAuthState } from "../../../lib/auth";

export default function AdminCmsPage() {
  const router = useRouter();
  const [banners, setBanners] = useState<any[]>([]);
  const [pages, setPages] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerForm, setBannerForm] = useState({
    title: "",
    imageUrl: "",
  });
  const [pageForm, setPageForm] = useState({
    slug: "",
    title: "",
    content: "",
  });
  const [templateForm, setTemplateForm] = useState({
    key: "",
    subject: "",
    body: "",
    channel: "EMAIL",
  });

  useEffect(() => {
    const { user } = loadAuthState();
    if (!user || user.role !== "ADMIN") {
      router.push("/admin/login");
      return;
    }

    let cancelled = false;
    async function load() {
      try {
        const [bannerRes, pageRes, templateRes] = await Promise.all([
          fetchAdminBanners(),
          fetchAdminPages(),
          fetchNotificationTemplates(),
        ]);
        if (!cancelled) {
          setBanners(bannerRes.items);
          setPages(pageRes.items);
          setTemplates(templateRes.items);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "Failed to load CMS data");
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

  async function handleCreateBanner(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!bannerForm.title || !bannerForm.imageUrl) {
      setError("Banner title and image URL are required.");
      return;
    }
    try {
      const created = await createAdminBanner({
        title: bannerForm.title,
        imageUrl: bannerForm.imageUrl,
      });
      setBanners((current) => [...current, created]);
      setBannerForm({ title: "", imageUrl: "" });
    } catch (e: any) {
      setError(e.message || "Failed to create banner");
    }
  }

  async function handleCreatePage(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!pageForm.slug || !pageForm.title || !pageForm.content) {
      setError("Slug, title and content are required for pages.");
      return;
    }
    try {
      const created = await createAdminPage({
        slug: pageForm.slug,
        title: pageForm.title,
        content: pageForm.content,
      });
      setPages((current) => [...current, created]);
      setPageForm({ slug: "", title: "", content: "" });
    } catch (e: any) {
      setError(e.message || "Failed to create page");
    }
  }

  async function handleCreateTemplate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!templateForm.key || !templateForm.body) {
      setError("Template key and body are required.");
      return;
    }
    try {
      const created = await createNotificationTemplate({
        key: templateForm.key,
        subject: templateForm.subject || undefined,
        body: templateForm.body,
        channel: templateForm.channel,
      });
      setTemplates((current) => [...current, created]);
      setTemplateForm({
        key: "",
        subject: "",
        body: "",
        channel: "EMAIL",
      });
    } catch (e: any) {
      setError(e.message || "Failed to create notification template");
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">CMS & notifications</h1>
      {loading && <p className="text-sm text-neutral-600">Loading...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
        <section className="space-y-2">
          <h2 className="text-sm font-semibold">Banners</h2>
          <form onSubmit={handleCreateBanner} className="space-y-2 text-xs">
            <input
              className="border rounded px-2 py-1 w-full"
              placeholder="Title"
              value={bannerForm.title}
              onChange={(e) =>
                setBannerForm((f) => ({ ...f, title: e.target.value }))
              }
            />
            <input
              className="border rounded px-2 py-1 w-full"
              placeholder="Image URL"
              value={bannerForm.imageUrl}
              onChange={(e) =>
                setBannerForm((f) => ({ ...f, imageUrl: e.target.value }))
              }
            />
            <button
              type="submit"
              className="px-3 py-1 rounded border border-neutral-400"
            >
              Add banner
            </button>
          </form>
          {banners.length > 0 && (
            <ul className="space-y-1 text-xs">
              {banners.map((b) => (
                <li key={b.id} className="border rounded px-2 py-1">
                  <div className="font-medium">{b.title}</div>
                  <div className="text-neutral-600 truncate">
                    {b.imageUrl}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="space-y-2">
          <h2 className="text-sm font-semibold">Static pages</h2>
          <form onSubmit={handleCreatePage} className="space-y-2 text-xs">
            <input
              className="border rounded px-2 py-1 w-full"
              placeholder="Slug (about, contact, terms...)"
              value={pageForm.slug}
              onChange={(e) =>
                setPageForm((f) => ({ ...f, slug: e.target.value }))
              }
            />
            <input
              className="border rounded px-2 py-1 w-full"
              placeholder="Title"
              value={pageForm.title}
              onChange={(e) =>
                setPageForm((f) => ({ ...f, title: e.target.value }))
              }
            />
            <textarea
              className="border rounded px-2 py-1 w-full h-24"
              placeholder="Content"
              value={pageForm.content}
              onChange={(e) =>
                setPageForm((f) => ({ ...f, content: e.target.value }))
              }
            />
            <button
              type="submit"
              className="px-3 py-1 rounded border border-neutral-400"
            >
              Add page
            </button>
          </form>
          {pages.length > 0 && (
            <ul className="space-y-1 text-xs">
              {pages.map((p) => (
                <li key={p.id} className="border rounded px-2 py-1">
                  <div className="font-medium">
                    {p.title} ({p.slug})
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="space-y-2">
          <h2 className="text-sm font-semibold">Notification templates</h2>
          <form onSubmit={handleCreateTemplate} className="space-y-2 text-xs">
            <input
              className="border rounded px-2 py-1 w-full"
              placeholder="Key (order_created, order_paid...)"
              value={templateForm.key}
              onChange={(e) =>
                setTemplateForm((f) => ({ ...f, key: e.target.value }))
              }
            />
            <input
              className="border rounded px-2 py-1 w-full"
              placeholder="Subject (optional)"
              value={templateForm.subject}
              onChange={(e) =>
                setTemplateForm((f) => ({ ...f, subject: e.target.value }))
              }
            />
            <select
              className="border rounded px-2 py-1 w-full"
              value={templateForm.channel}
              onChange={(e) =>
                setTemplateForm((f) => ({ ...f, channel: e.target.value }))
              }
            >
              <option value="EMAIL">Email</option>
              <option value="SMS">SMS</option>
            </select>
            <textarea
              className="border rounded px-2 py-1 w-full h-24"
              placeholder="Body"
              value={templateForm.body}
              onChange={(e) =>
                setTemplateForm((f) => ({ ...f, body: e.target.value }))
              }
            />
            <button
              type="submit"
              className="px-3 py-1 rounded border border-neutral-400"
            >
              Add template
            </button>
          </form>
          {templates.length > 0 && (
            <ul className="space-y-1 text-xs">
              {templates.map((t) => (
                <li key={t.id} className="border rounded px-2 py-1">
                  <div className="font-medium">
                    {t.key} ({t.channel})
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
