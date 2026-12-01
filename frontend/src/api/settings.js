import api, { unwrap } from './client';

export const settingsApi = {
  all: () => api.get('/settings').then(unwrap),
  update: (settings) => api.put('/settings', { settings }).then(unwrap)
};

export const metaApi = {
  options: () => api.get('/meta/options').then(unwrap),
  health: () => api.get('/meta/health').then(unwrap)
};

export const activityApi = {
  recent: () => api.get('/activity-logs/recent').then(unwrap),
  list: (params) => api.get('/activity-logs', { params }).then(unwrap)
};
