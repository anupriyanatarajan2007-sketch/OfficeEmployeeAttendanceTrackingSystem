import axiosClient from './axiosClient';

const profileApi = {
  apply: (data) => axiosClient.post('/profile-requests/apply', data),
  getMyRequests: () => axiosClient.get('/profile-requests/my'),
  getReviewRequests: () => axiosClient.get('/profile-requests/review'),
  approve: (id) => axiosClient.put(`/profile-requests/${id}/approve`),
  reject: (id, reason) =>
    axiosClient.put(`/profile-requests/${id}/reject`, null, {
      params: { reason },
    }),
};

export default profileApi;
