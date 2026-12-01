import api, { unwrap } from './client';
import { cleanParams } from '../utils/format';

export const followUpsApi = {
  list: (params) => api.get('/follow-ups', { params: cleanParams(params) }).then(unwrap),
  calendar: (params) => api.get('/follow-ups/calendar', { params: cleanParams(params) }).then(unwrap),
  get: (id) => api.get(`/follow-ups/${id}`).then(unwrap),
  create: (payload) => api.post('/follow-ups', payload).then(unwrap),
  update: (id, payload) => api.put(`/follow-ups/${id}`, payload).then(unwrap),
  updateStatus: (id, payload) => api.patch(`/follow-ups/${id}/status`, payload).then(unwrap),
  remove: (id) => api.delete(`/follow-ups/${id}`).then(unwrap)
};
