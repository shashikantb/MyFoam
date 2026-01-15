"use client";

import { API_BASE_URL } from "./config";
import { AuthUser, loadAuthState, saveAuthState } from "./auth";

async function request<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const url = `${API_BASE_URL}${path}`;

  const headers = new Headers(options.headers || {});
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  if (!headers.has("Content-Type") && !isFormData) {
    headers.set("Content-Type", "application/json");
  }

  if (options.auth) {
    const { accessToken } = loadAuthState();
    if (accessToken) {
      headers.set("Authorization", `Bearer ${accessToken}`);
    }
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = "Request failed";
    try {
      const data = await response.json();
      if (typeof data.error === "string") {
        message = data.error;
      }
    } catch {
      message = response.statusText || message;
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export interface LoginResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export async function signup(name: string, email: string, password: string) {
  const data = await request<LoginResponse>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });

  saveAuthState({
    user: data.user,
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
  });

  return data;
}

export async function login(email: string, password: string) {
  const data = await request<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  saveAuthState({
    user: data.user,
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
  });

  return data;
}

export async function fetchCategories() {
  return request<{ items: any[] }>("/api/categories", {
    method: "GET",
  });
}

export async function fetchProducts(params?: {
  categoryId?: number;
  foamType?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.categoryId) {
    query.set("categoryId", String(params.categoryId));
  }
  if (params?.foamType) {
    query.set("foamType", params.foamType);
  }
  if (params?.search) {
    query.set("search", params.search);
  }

  const suffix = query.toString() ? `?${query.toString()}` : "";

  return request<{ items: any[] }>(`/api/products${suffix}`, {
    method: "GET",
  });
}

export async function fetchProduct(id: number) {
  return request<{ item: any }>(`/api/products/${id}`, {
    method: "GET",
  });
}

export async function createOrder(input: {
  items: { productId: number; quantity: number }[];
  shippingAddress: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
    phone: string;
  };
  couponCode?: string;
}) {
  return request<any>("/api/orders", {
    method: "POST",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function fetchMyOrders() {
  return request<{ items: any[] }>("/api/orders", {
    method: "GET",
    auth: true,
  });
}

export async function fetchAddresses() {
  return request<{ items: any[] }>("/api/addresses", {
    method: "GET",
    auth: true,
  });
}

export async function createAddress(input: {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  phone: string;
}) {
  return request<any>("/api/addresses", {
    method: "POST",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function fetchAdminUsers() {
  return request<{ items: any[] }>("/api/admin/users", {
    method: "GET",
    auth: true,
  });
}

export async function createAdminUser(input: any) {
  return request<any>("/api/admin/users", {
    method: "POST",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function updateAdminUser(id: number, input: any) {
  return request<any>(`/api/admin/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function updateUserStatus(id: number, isActive: boolean) {
  return updateAdminUser(id, { isActive });
}

export async function resetAdminUserPassword(id: number, password: string) {
  return updateAdminUser(id, { password });
}

export async function fetchAdminCategories() {
  return request<{ items: any[] }>("/api/admin/categories", {
    method: "GET",
    auth: true,
  });
}

export async function createAdminCategory(input: {
  name: string;
  slug?: string;
  description?: string;
  status?: string;
}) {
  return request<any>("/api/admin/categories", {
    method: "POST",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function updateAdminCategory(
  id: number,
  input: {
    name?: string;
    slug?: string;
    description?: string;
    status?: string;
  }
) {
  return request<any>(`/api/admin/categories/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function fetchAdminProducts() {
  return request<{ items: any[] }>("/api/admin/products", {
    method: "GET",
    auth: true,
  });
}

export async function uploadProductImages(files: File[]) {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append("images", file);
  });

  return request<{ urls: string[] }>("/api/admin/products/images/upload", {
    method: "POST",
    body: formData,
    auth: true,
  } as any);
}

export async function createAdminProduct(input: any) {
  return request<any>("/api/admin/products", {
    method: "POST",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function updateAdminProduct(id: number, input: any) {
  return request<any>(`/api/admin/products/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function deleteAdminProduct(id: number) {
  return request<void>(`/api/admin/products/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function deleteAdminCategory(id: number) {
  return request<void>(`/api/admin/categories/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function fetchAdminOrders() {
  return request<{ items: any[] }>("/api/admin/orders", {
    method: "GET",
    auth: true,
  });
}

export async function clearAdminOrders() {
  return request<{ success: boolean; deleted: { orders: number; items: number; payments: number; invoices: number } }>(
    "/api/admin/orders",
    {
      method: "DELETE",
      auth: true,
    }
  );
}

export async function updateAdminOrderStatus(
  id: number,
  input: { status?: string; paymentStatus?: string }
) {
  return request<any>(`/api/admin/orders/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function updateAdminOrderTracking(
  id: number,
  input: { trackingId?: string; trackingUrl?: string }
) {
  return request<any>(`/api/admin/orders/${id}/tracking`, {
    method: "PATCH",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function fetchAdminAnalytics() {
  return request<{
    totalOrders: number;
    totalRevenue: number;
    totalProducts: number;
    totalCustomers: number;
    topSalesmen: {
      salesmanId: number | null;
      name: string;
      orderCount: number;
      salesTotal: number;
    }[];
  }>("/api/admin/analytics/summary", {
    method: "GET",
    auth: true,
  });
}

export async function fetchSalesOrders() {
  return request<{ items: any[] }>("/api/sales/orders", {
    method: "GET",
    auth: true,
  });
}

export async function updateSalesOrderStatus(
  id: number,
  input: { status: string }
) {
  return request<any>(`/api/sales/orders/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function fetchSalesSummary() {
  return request<{
    commissionRate: number;
    today: { orderCount: number; salesTotal: number; commissionTotal: number };
    month: { orderCount: number; salesTotal: number; commissionTotal: number };
  }>("/api/sales/orders/summary", {
    method: "GET",
    auth: true,
  });
}

export async function fetchMarketingCoupons() {
  return request<{ items: any[] }>("/api/marketing/coupons", {
    method: "GET",
    auth: true,
  });
}

export async function fetchMarketingCampaigns() {
  return request<{ items: any[] }>("/api/marketing/campaigns", {
    method: "GET",
    auth: true,
  });
}

export async function assignSalesmanToOrder(
  id: number,
  salesmanId: number
) {
  return request<any>(`/api/admin/orders/${id}/assign-salesman`, {
    method: "PATCH",
    body: JSON.stringify({ salesmanId }),
    auth: true,
  });
}

export async function createMarketingCoupon(input: any) {
  return request<any>("/api/marketing/coupons", {
    method: "POST",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function createMarketingCampaign(input: any) {
  return request<any>("/api/marketing/campaigns", {
    method: "POST",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function fetchMarketingAnalytics() {
  return request<{
    totalCoupons: number;
    activeCoupons: number;
    ordersWithCoupons: number;
  }>("/api/marketing/analytics", {
    method: "GET",
    auth: true,
  });
}

export async function initiatePayment(input: {
  orderId: number;
  gatewayType: string;
}) {
  return request<any>("/api/payments/initiate", {
    method: "POST",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function fetchPaymentGateways() {
  return request<{ items: any[] }>("/api/payments/gateways", {
    method: "GET",
    auth: true,
  });
}

export async function createPaymentGateway(input: any) {
  return request<any>("/api/payments/gateways", {
    method: "POST",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function updatePaymentGateway(id: number, input: any) {
  return request<any>(`/api/payments/gateways/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function fetchAdminGstConfig() {
  return request<any>("/api/admin/gst/config", {
    method: "GET",
    auth: true,
  });
}

export async function setAdminGstConfig(input: {
  gstRatePercent: number;
  invoicePrefix?: string;
  salesCommissionPercent?: number;
}) {
  return request<any>("/api/admin/gst/config", {
    method: "POST",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function fetchAdminBanners() {
  return request<{ items: any[] }>("/api/admin/cms/banners", {
    method: "GET",
    auth: true,
  });
}

export async function createAdminBanner(input: any) {
  return request<any>("/api/admin/cms/banners", {
    method: "POST",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function fetchAdminPages() {
  return request<{ items: any[] }>("/api/admin/cms/pages", {
    method: "GET",
    auth: true,
  });
}

export async function createAdminPage(input: any) {
  return request<any>("/api/admin/cms/pages", {
    method: "POST",
    body: JSON.stringify(input),
    auth: true,
  });
}

export async function fetchNotificationTemplates() {
  return request<{ items: any[] }>("/api/admin/cms/notification-templates", {
    method: "GET",
    auth: true,
  });
}

export async function createNotificationTemplate(input: any) {
  return request<any>("/api/admin/cms/notification-templates", {
    method: "POST",
    body: JSON.stringify(input),
    auth: true,
  });
}
