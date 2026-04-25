const BASE = '/api';

function getToken() { return localStorage.getItem('store_token'); }

async function request(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  const token = getToken();
  if (token) opts.headers['Authorization'] = `Bearer ${token}`;
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(BASE + path, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Gabim serveri');
  return data;
}

export const api = {
  // Setup
  setupStatus: () => request('GET', '/setup/status'),
  setup: (data) => request('POST', '/setup', data),
  // Auth
  login: (data) => request('POST', '/auth/login', data),
  me: () => request('GET', '/auth/me'),
  // Settings
  getSettings: () => request('GET', '/settings'),
  updateSettings: (data) => request('PUT', '/settings', data),
  // Categories
  getCategories: () => request('GET', '/categories'),
  createCategory: (data) => request('POST', '/categories', data),
  updateCategory: (id, data) => request('PUT', `/categories/${id}`, data),
  deleteCategory: (id) => request('DELETE', `/categories/${id}`),
  // Products
  getProducts: (params = {}) => request('GET', '/products?' + new URLSearchParams(params)),
  getProductByBarcode: (code) => request('GET', `/products/barcode/${encodeURIComponent(code)}`),
  getProduct: (id) => request('GET', `/products/${id}`),
  createProduct: (data) => request('POST', '/products', data),
  updateProduct: (id, data) => request('PUT', `/products/${id}`, data),
  deleteProduct: (id) => request('DELETE', `/products/${id}`),
  // Stock
  stockAdjustment: (data) => request('POST', '/stock/adjustment', data),
  getStockMovements: (params = {}) => request('GET', '/stock/movements?' + new URLSearchParams(params)),
  // Sales
  getSales: (params = {}) => request('GET', '/sales?' + new URLSearchParams(params)),
  getSale: (id) => request('GET', `/sales/${id}`),
  createSale: (data) => request('POST', '/sales', data),
  // Reports
  getDashboard: () => request('GET', '/reports/dashboard'),
  getSalesReport: (params = {}) => request('GET', '/reports/sales?' + new URLSearchParams(params)),
  getStockReport: () => request('GET', '/reports/stock'),
};
