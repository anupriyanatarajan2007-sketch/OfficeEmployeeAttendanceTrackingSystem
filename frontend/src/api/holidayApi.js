import axiosClient from './axiosClient';

export const holidayApi = {
  getAll: () => axiosClient.get('/holidays'),
  create: (data) => axiosClient.post('/holidays', data),
  update: (id, data) => axiosClient.put(`/holidays/${id}`, data),
  activate: (id) => axiosClient.put(`/holidays/${id}/activate`),
  deactivate: (id) => axiosClient.put(`/holidays/${id}/deactivate`),
  delete: (id) => axiosClient.delete(`/holidays/${id}`),
};

export default holidayApi;
