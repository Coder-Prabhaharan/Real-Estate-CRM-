import api, { unwrap } from './client';
import { cleanParams } from '../utils/format';

export const reportsApi = {
  catalogue: () => api.get('/reports').then(unwrap),
  get: (type, params) => api.get(`/reports/${type}`, { params: cleanParams(params) }).then(unwrap)
};
