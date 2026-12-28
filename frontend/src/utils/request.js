import { api } from './api';

export const request = {
  get: async (url, params = {}) => {
    const { data } = await api.get(url, { params });
    return data;
  },
  post: async (url, payload = {}, config = {}) => {
    const { data } = await api.post(url, payload, config);
    return data;
  },
  put: async (url, payload = {}, config = {}) => {
    const { data } = await api.put(url, payload, config);
    return data;
  },
  patch: async (url, payload = {}) => {
    const { data } = await api.patch(url, payload);
    return data;
  },
  delete: async (url) => {
    const { data } = await api.delete(url);
    return data;
  },
};

export const getErrorMessage = (error, fallback = 'Terjadi kesalahan, silakan coba lagi') => {
  return error?.response?.data?.message || error?.message || fallback;
};
