import api, { unwrap } from './client';
import { cleanParams } from '../utils/format';

export const customersApi = {
  list: (params) => api.get('/customers', { params: cleanParams(params) }).then(unwrap),
  get: (id) => api.get(`/customers/${id}`).then(unwrap),
  create: (payload) => api.post('/customers', payload).then(unwrap),
  update: (id, payload) => api.put(`/customers/${id}`, payload).then(unwrap),
  updateStatus: (id, status) => api.patch(`/customers/${id}/status`, { status }).then(unwrap),
  remove: (id) => api.delete(`/customers/${id}`).then(unwrap)
};
