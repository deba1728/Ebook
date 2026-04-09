// API client helpers for frontend
const BASE_URL = "/api";

async function fetchAPI<T>(
  endpoint: string,
  options?: RequestInit
): Promise<{ success: boolean; data?: T; error?: string; message?: string; pagination?: any }> {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  return res.json();
}

// Auth
export const api = {
  auth: {
    register: (data: any) => fetchAPI("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  },
  books: {
    list: (params?: string) => fetchAPI(`/books${params ? `?${params}` : ""}`),
    get: (id: string) => fetchAPI(`/books/${id}`),
    search: (q: string) => fetchAPI(`/books/search?q=${encodeURIComponent(q)}`),
    create: (data: any) => fetchAPI("/books", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: any) => fetchAPI(`/books/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: (id: string) => fetchAPI(`/books/${id}`, { method: "DELETE" }),
  },
  categories: {
    list: () => fetchAPI("/categories"),
    create: (data: any) => fetchAPI("/categories", { method: "POST", body: JSON.stringify(data) }),
  },
  members: {
    list: (params?: string) => fetchAPI(`/members${params ? `?${params}` : ""}`),
    get: (id: string) => fetchAPI(`/members/${id}`),
    create: (data: any) => fetchAPI("/members", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: any) => fetchAPI(`/members/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: (id: string) => fetchAPI(`/members/${id}`, { method: "DELETE" }),
  },
  transactions: {
    list: (params?: string) => fetchAPI(`/transactions${params ? `?${params}` : ""}`),
    issue: (data: any) => fetchAPI("/transactions/issue", { method: "POST", body: JSON.stringify(data) }),
    return: (data: any) => fetchAPI("/transactions/return", { method: "POST", body: JSON.stringify(data) }),
    renew: (data: any) => fetchAPI("/transactions/renew", { method: "POST", body: JSON.stringify(data) }),
  },
  fines: {
    list: (params?: string) => fetchAPI(`/fines${params ? `?${params}` : ""}`),
    update: (id: string, data: any) => fetchAPI(`/fines/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  },
  purchases: {
    suppliers: {
      list: (params?: string) => fetchAPI(`/purchases/suppliers${params ? `?${params}` : ""}`),
      get: (id: string) => fetchAPI(`/purchases/suppliers/${id}`),
      create: (data: any) => fetchAPI("/purchases/suppliers", { method: "POST", body: JSON.stringify(data) }),
      update: (id: string, data: any) => fetchAPI(`/purchases/suppliers/${id}`, { method: "PUT", body: JSON.stringify(data) }),
      delete: (id: string) => fetchAPI(`/purchases/suppliers/${id}`, { method: "DELETE" }),
    },
    orders: {
      list: (params?: string) => fetchAPI(`/purchases/orders${params ? `?${params}` : ""}`),
      get: (id: string) => fetchAPI(`/purchases/orders/${id}`),
      create: (data: any) => fetchAPI("/purchases/orders", { method: "POST", body: JSON.stringify(data) }),
      update: (id: string, data: any) => fetchAPI(`/purchases/orders/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    },
  },
  inventory: {
    list: (params?: string) => fetchAPI(`/inventory${params ? `?${params}` : ""}`),
    adjust: (data: any) => fetchAPI("/inventory", { method: "POST", body: JSON.stringify(data) }),
  },
  reports: {
    get: (type: string, params?: string) => fetchAPI(`/reports?type=${type}${params ? `&${params}` : ""}`),
  },
  notifications: {
    list: (params?: string) => fetchAPI(`/notifications${params ? `?${params}` : ""}`),
    markRead: (data: any) => fetchAPI("/notifications", { method: "PUT", body: JSON.stringify(data) }),
  },
};
