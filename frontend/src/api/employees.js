import api, { unwrap } from './client';
import { cleanParams } from '../utils/format';

export const employeesApi = {
  list: (params) => api.get('/employees', { params: cleanParams(params) }).then(unwrap),
  get: (id) => api.get(`/employees/${id}`).then(unwrap),
  agents: () => api.get('/employees/agents').then(unwrap),
  performance: () => api.get('/employees/performance').then(unwrap),
  create: (payload) => api.post('/employees', payload).then(unwrap),
  update: (id, payload) => api.put(`/employees/${id}`, payload).then(unwrap),
  updateStatus: (id, status) => api.patch(`/employees/${id}/status`, { status }).then(unwrap),
  remove: (id) => api.delete(`/employees/${id}`).then(unwrap)
};
