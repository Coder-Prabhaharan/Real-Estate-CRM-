import api, { unwrap } from './client';

export const dashboardApi = {
  summary: () => api.get('/dashboard/summary').then(unwrap)
};
