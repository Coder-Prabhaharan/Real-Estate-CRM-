import api, { unwrap } from './client';
import { cleanParams } from '../utils/format';

export const leadsApi = {
  list: (params) => api.get('/leads', { params: cleanParams(params) }).then(unwrap),
  get: (id) => api.get(`/leads/${id}`).then(unwrap),
  create: (payload) => api.post('/leads', payload).then(unwrap),
  update: (id, payload) => api.put(`/leads/${id}`, payload).then(unwrap),
  updateStatus: (id, payload) => api.patch(`/leads/${id}/status`, payload).then(unwrap),
  assign: (id, payload) => api.patch(`/leads/${id}/assign`, payload).then(unwrap),
  addNote: (id, note) => api.post(`/leads/${id}/notes`, { note }).then(unwrap),
  convert: (id, payload) => api.post(`/leads/${id}/convert`, payload ?? {}).then(unwrap),
  remove: (id) => api.delete(`/leads/${id}`).then(unwrap)
};
