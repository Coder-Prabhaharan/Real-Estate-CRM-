import api, { unwrap } from './client';
import { cleanParams } from '../utils/format';

export const siteVisitsApi = {
  list: (params) => api.get('/site-visits', { params: cleanParams(params) }).then(unwrap),
  get: (id) => api.get(`/site-visits/${id}`).then(unwrap),
  create: (payload) => api.post('/site-visits', payload).then(unwrap),
  update: (id, payload) => api.put(`/site-visits/${id}`, payload).then(unwrap),
  updateStatus: (id, payload) => api.patch(`/site-visits/${id}/status`, payload).then(unwrap),
  remove: (id) => api.delete(`/site-visits/${id}`).then(unwrap)
};
