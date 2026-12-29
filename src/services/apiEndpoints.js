const API = {
  AUTH: {
    LOGIN: '/auth/login',
    ME: '/auth/me',
    CHANGE_PASSWORD: '/auth/change-password',
  },
  DASHBOARD: {
    STATS: '/dashboard/stats',
    RECENT_ACTIVITY: '/dashboard/recent-activity',
    LOW_STOCK: '/dashboard/low-stock',
  },
  SETTINGS: {
    STOCK_ALERT: '/settings/stock-alert',
  },
  USERS: {
    LIST: '/users',
    DETAIL: (id) => `/users/${id}`,
    CREATE: '/users',
    UPDATE: (id) => `/users/${id}`,
    ACTIVATE: (id) => `/users/${id}/activate`,
    DEACTIVATE: (id) => `/users/${id}/deactivate`,
  },
  CUSTOMERS: {
    LIST: '/customers',
    DETAIL: (id) => `/customers/${id}`,
    CREATE: '/customers',
    UPDATE: (id) => `/customers/${id}`,
    ACTIVATE: (id) => `/customers/${id}/activate`,
    DEACTIVATE: (id) => `/customers/${id}/deactivate`,
  },
  COMPANIES: {
    LIST: '/companies',
    DETAIL: (id) => `/companies/${id}`,
    CREATE: '/companies',
    UPDATE: (id) => `/companies/${id}`,
    ACTIVATE: (id) => `/companies/${id}/activate`,
    DEACTIVATE: (id) => `/companies/${id}/deactivate`,
  },
  INVOICES: {
    LIST: '/invoices',
    CREATE: '/invoices',
    DETAIL: (id) => `/invoices/${id}`,
    PDF: (id) => `/invoices/${id}/pdf`,
    PAYMENTS: (id) => `/invoices/${id}/payments`,
  },
  CATEGORIES: {
    LIST: '/categories',
    ALL: '/categories/all',
    DETAIL: (id) => `/categories/${id}`,
    CREATE: '/categories',
    UPDATE: (id) => `/categories/${id}`,
    ACTIVATE: (id) => `/categories/${id}/activate`,
    DEACTIVATE: (id) => `/categories/${id}/deactivate`,
    SUBCATEGORIES: (categoryId) => `/categories/${categoryId}/subcategories`,
    ALL_SUBCATEGORIES: (categoryId) =>
      `/categories/${categoryId}/subcategories/all`,
    CREATE_SUBCATEGORY: (categoryId) =>
      `/categories/${categoryId}/subcategories`,
    SUBCATEGORY: (id) => `/subcategories/${id}`,
    ACTIVATE_SUBCATEGORY: (id) => `/subcategories/${id}/activate`,
    DEACTIVATE_SUBCATEGORY: (id) => `/subcategories/${id}/deactivate`,
  },
  MANUFACTURERS: {
    LIST: '/manufacturers',
    ALL: '/manufacturers/all',
    CREATE: '/manufacturers',
    UPDATE: (id) => `/manufacturers/${id}`,
    ACTIVATE: (id) => `/manufacturers/${id}/activate`,
    DEACTIVATE: (id) => `/manufacturers/${id}/deactivate`,
  },
  INVENTORY_ITEMS: {
    LIST: '/inventory-items',
    // LOOKUP: '/inventory-items/lookup',
    DETAIL: (id) => `/inventory-items/${id}`,
    CREATE: '/inventory-items',
    IMPORT: '/inventory-items/import',
    UPDATE: (id) => `/inventory-items/${id}`,
    ACTIVATE: (id) => `/inventory-items/${id}/activate`,
    DEACTIVATE: (id) => `/inventory-items/${id}/deactivate`,
    CREATE_STOCK_MOVEMENT: (id) =>
      `/inventory-items/${id}/stock-movement`,
    STOCK_MOVEMENTS: (id) => `/inventory-items/${id}/stock-movements`,
  },
  STOCK_MOVEMENTS: {
    LIST: '/stock-movements',
    DETAIL: (id) => `/stock-movements/${id}`,
  },
  STOCK_HISTORY: {
    EXPORT: '/stock-history/export',
  },
}

export default API