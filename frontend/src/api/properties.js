import api, { unwrap } from './client';
import { cleanParams } from '../utils/format';

export const propertiesApi = {
  list: (params) => api.get('/properties', { params: cleanParams(params) }).then(unwrap),
  get: (id) => api.get(`/properties/${id}`).then(unwrap),
  create: (payload) => api.post('/properties', payload).then(unwrap),
  update: (id, payload) => api.put(`/properties/${id}`, payload).then(unwrap),
  updateStatus: (id, status) => api.patch(`/properties/${id}/status`, { status }).then(unwrap),
  remove: (id) => api.delete(`/properties/${id}`).then(unwrap),
  cities: () => api.get('/properties/cities').then(unwrap),
  uploadImages: (id, files) => {
    const form = new FormData();
    files.forEach((file) => form.append('files', file));
    return api.post(`/properties/${id}/images`, form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then(unwrap);
  },
  setPrimaryImage: (id, imageId) => api.patch(`/properties/${id}/images/${imageId}/primary`).then(unwrap),
  deleteImage: (id, imageId) => api.delete(`/properties/${id}/images/${imageId}`).then(unwrap)
};
