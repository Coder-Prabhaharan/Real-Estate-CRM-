import api, { unwrap } from './client';
import { cleanParams } from '../utils/format';

export const notificationsApi = {
  list: (params) => api.get('/notifications', { params: cleanParams(params) }).then(unwrap),
  latest: () => api.get('/notifications/latest').then(unwrap),
  unreadCount: () => api.get('/notifications/unread-count').then(unwrap),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then(unwrap),
  markAllRead: () => api.patch('/notifications/read-all').then(unwrap)
};
