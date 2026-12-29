export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    PROFILE: '/auth/profile',
  },
  DASHBOARD: {
    SUMMARY: '/dashboard/summary',
  },
  GOWNS: {
    LIST: '/gowns',
    CATEGORIES: '/gowns/categories',
    DETAIL: (id) => `/gowns/${id}`,
    CREATE: '/gowns',
    UPDATE: (id) => `/gowns/${id}`,
    DELETE: (id) => `/gowns/${id}`,
  },
  CATEGORIES: {
    LIST: '/categories',
    CREATE: '/categories',
    UPDATE: (id) => `/categories/${id}`,
    DELETE: (id) => `/categories/${id}`,
  },
  BOOKINGS: {
    LIST: '/bookings',
    CREATE: '/bookings',
    CREATE_BATCH: '/bookings/batch',
    UPDATE: (id) => `/bookings/${id}`,
    UPDATE_STATUS: (id) => `/bookings/${id}/status`,
    DELETE: (id) => `/bookings/${id}`,
  },
  USERS: {
    LIST: '/users',
    CREATE: '/users',
    UPDATE: (id) => `/users/${id}`,
    DELETE: (id) => `/users/${id}`,
  },
  REPORTS: {
    BOOKINGS: '/reports/bookings',
  },
  INVOICES: {
    LIST: '/invoices',
    CREATE: '/invoices',
    UPDATE: (id) => `/invoices/${id}`,
    DELETE: (id) => `/invoices/${id}`,
  },
};
