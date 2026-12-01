import api, { unwrap } from './client';
import { cleanParams } from '../utils/format';

export const dealsApi = {
  list: (params) => api.get('/deals', { params: cleanParams(params) }).then(unwrap),
  get: (id) => api.get(`/deals/${id}`).then(unwrap),
  create: (payload) => api.post('/deals', payload).then(unwrap),
  update: (id, payload) => api.put(`/deals/${id}`, payload).then(unwrap),
  updateStatus: (id, payload) => api.patch(`/deals/${id}/status`, payload).then(unwrap),
  addTransaction: (id, payload) => api.post(`/deals/${id}/transactions`, payload).then(unwrap),
  remove: (id) => api.delete(`/deals/${id}`).then(unwrap)
};
