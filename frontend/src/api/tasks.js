import api, { unwrap } from './client';
import { cleanParams } from '../utils/format';

export const tasksApi = {
  list: (params) => api.get('/tasks', { params: cleanParams(params) }).then(unwrap),
  get: (id) => api.get(`/tasks/${id}`).then(unwrap),
  create: (payload) => api.post('/tasks', payload).then(unwrap),
  update: (id, payload) => api.put(`/tasks/${id}`, payload).then(unwrap),
  updateStatus: (id, status) => api.patch(`/tasks/${id}/status`, { status }).then(unwrap),
  remove: (id) => api.delete(`/tasks/${id}`).then(unwrap)
};
