import axiosClient from './axiosClient';

export const userApi = {
  getProfile: () => axiosClient.get('/users/me'),

  // Admin Management
  getAdmins: () => axiosClient.get('/users/admins'),
  createAdmin: (data) => axiosClient.post('/users/admins', data),
  updateAdmin: (id, data) => axiosClient.put(`/users/admins/${id}`, data),
  activateAdmin: (id) => axiosClient.put(`/users/admins/${id}/activate`),
  deactivateAdmin: (id) => axiosClient.put(`/users/admins/${id}/deactivate`),

  // HR Management
  getHrs: () => axiosClient.get('/users/hrs'),
  createHr: (data) => axiosClient.post('/users/hrs', data),
  updateHr: (id, data) => axiosClient.put(`/users/hrs/${id}`, data),
  activateHr: (id) => axiosClient.put(`/users/hrs/${id}/activate`),
  deactivateHr: (id) => axiosClient.put(`/users/hrs/${id}/deactivate`),
};

export default userApi;
