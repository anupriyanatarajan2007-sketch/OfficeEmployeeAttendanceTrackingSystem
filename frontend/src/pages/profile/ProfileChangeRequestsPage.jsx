import React, { useState, useEffect } from 'react';
import {
  FileText,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  User,
  ShieldCheck,
  AlertCircle,
  Building2,
  Clock,
  ArrowRight,
  Filter,
  Calendar,
} from 'lucide-react';
import profileApi from '../../api/profileApi';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';

export const ProfileChangeRequestsPage = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('PENDING');

  // Reject modal state
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionSubmitting, setActionSubmitting] = useState(false);

  const { showToast } = useNotification();
  const { user: currentUser, isAdmin, isHr } = useAuth();

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await profileApi.getReviewRequests();
      if (res && res.data) {
        setRequests(res.data);
      }
    } catch (err) {
      console.error('Failed to load profile change requests:', err);
      showToast(err.message || 'Failed to load requests', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleApprove = async (req) => {
    if (req.status !== 'PENDING') {
      showToast('Only pending requests can be approved', 'error');
      return;
    }
    if (req.requestedBy === currentUser?.username) {
      showToast('You cannot approve your own profile change request', 'error');
      return;
    }

    if (!window.confirm(`Approve updating "${req.fieldName}" from "${req.currentValue || 'none'}" to "${req.requestedValue}" for ${req.employeeName}?`)) {
      return;
    }

    setActionSubmitting(true);
    try {
      await profileApi.approve(req.id);
      showToast(`Profile change request approved and employee record updated!`, 'success');
      fetchRequests();
    } catch (err) {
      showToast(err.message || 'Failed to approve request', 'error');
    } finally {
      setActionSubmitting(false);
    }
  };

  const openRejectModal = (req) => {
    if (req.status !== 'PENDING') {
      showToast('Only pending requests can be rejected', 'error');
      return;
    }
    if (req.requestedBy === currentUser?.username) {
      showToast('You cannot reject your own profile change request', 'error');
      return;
    }
    setSelectedRequest(req);
    setRejectionReason('');
    setShowRejectModal(true);
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectionReason.trim()) {
      showToast('Please provide a reason for rejecting the request', 'error');
      return;
    }

    setActionSubmitting(true);
    try {
      await profileApi.reject(selectedRequest.id, rejectionReason.trim());
      showToast(`Request rejected with documented reason`, 'info');
      setShowRejectModal(false);
      setSelectedRequest(null);
      setRejectionReason('');
      fetchRequests();
    } catch (err) {
      showToast(err.message || 'Failed to reject request', 'error');
    } finally {
      setActionSubmitting(false);
    }
  };

  const filteredRequests = requests.filter((req) => {
    const matchesKeyword =
      !keyword ||
      (req.employeeName && req.employeeName.toLowerCase().includes(keyword.toLowerCase())) ||
      (req.empCode && req.empCode.toLowerCase().includes(keyword.toLowerCase())) ||
      (req.fieldName && req.fieldName.toLowerCase().includes(keyword.toLowerCase())) ||
      (req.requestedValue && req.requestedValue.toLowerCase().includes(keyword.toLowerCase())) ||
      (req.reason && req.reason.toLowerCase().includes(keyword.toLowerCase()));

    const matchesStatus =
      !selectedStatus || selectedStatus === 'ALL' || req.status === selectedStatus;

    return matchesKeyword && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Profile Change Requests
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAdmin
              ? 'Review and verify profile correction requests submitted across the workforce.'
              : 'Review and verify employee profile correction requests before persisting to master records.'}
          </p>
        </div>

        <button
          onClick={fetchRequests}
          className="btn-secondary flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Queue</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="relative sm:col-span-8">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search by employee name, code, field name or reason..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div className="sm:col-span-4 flex items-center gap-2">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending Review Only</option>
              <option value="APPROVED">Approved Requests</option>
              <option value="REJECTED">Rejected Requests</option>
            </select>
          </div>
        </div>
      </div>

      {/* Requests Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-500">
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Employee</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Field</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Current Value</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Requested Value</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Reason</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Submitted</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Status</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-xs text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    Loading profile change requests...
                  </td>
                </tr>
              ) : filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-xs text-slate-400">
                    No profile change requests found matching filter
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center font-bold text-xs text-indigo-700 flex-shrink-0">
                          {req.employeeName ? req.employeeName[0].toUpperCase() : 'E'}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">
                            {req.employeeName}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400">
                            {req.empCode ? `${req.empCode} • ` : ''}@{req.requestedBy}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="p-3.5">
                      <span className="font-bold px-2 py-0.5 rounded-md text-[11px] border border-slate-200 bg-slate-50 text-slate-800">
                        {req.fieldName}
                      </span>
                    </td>

                    <td className="p-3.5 font-mono text-slate-400">
                      <span className="line-through">{req.currentValue || '(none)'}</span>
                    </td>

                    <td className="p-3.5 font-mono font-bold text-indigo-700">
                      {req.requestedValue}
                    </td>

                    <td className="p-3.5 max-w-xs truncate text-slate-600" title={req.reason}>
                      {req.reason}
                    </td>

                    <td className="p-3.5 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      {req.createdAt ? req.createdAt.replace('T', ' ').substring(0, 10) : 'Recent'}
                    </td>

                    <td className="p-3.5">
                      <Badge status={req.status} />
                    </td>

                    <td className="p-3.5 text-right">
                      {req.status === 'PENDING' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleApprove(req)}
                            disabled={actionSubmitting || req.requestedBy === currentUser?.username}
                            title={req.requestedBy === currentUser?.username ? 'Cannot approve own request' : 'Approve Profile Change'}
                            className="btn-primary flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold shadow-xs disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>

                          <button
                            onClick={() => openRejectModal(req)}
                            disabled={actionSubmitting || req.requestedBy === currentUser?.username}
                            title={req.requestedBy === currentUser?.username ? 'Cannot reject own request' : 'Reject Profile Change'}
                            className="btn-danger flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold shadow-xs disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      ) : (
                        <div className="text-[11px] text-right text-slate-500">
                          {req.status === 'APPROVED' ? (
                            <span className="text-emerald-700 font-medium">Approved by {req.reviewer}</span>
                          ) : (
                            <span className="text-rose-700 font-medium" title={req.rejectionReason}>
                              Rejected ({req.rejectionReason || 'No reason'})
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reject Modal */}
      <Modal
        isOpen={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        title={`Reject Profile Change for ${selectedRequest?.employeeName}`}
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4 text-xs">
          <div className="p-3 rounded-xl border border-rose-100 bg-rose-50/50 text-rose-800 space-y-1">
            <span className="font-bold flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
              Document Rejection Justification
            </span>
            <p className="text-[11px] text-rose-700">
              The employee will be notified with this reason. The master employee database will remain unchanged.
            </p>
          </div>

          <div>
            <label className="block font-medium mb-1 text-slate-700">
              Rejection Reason *
            </label>
            <textarea
              required
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Please provide official department confirmation or contact HR administrator."
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowRejectModal(false)}
              className="btn-secondary px-4 py-2 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionSubmitting}
              className="btn-danger px-5 py-2 rounded-xl text-white text-xs font-bold shadow-sm transition disabled:opacity-50"
            >
              {actionSubmitting ? 'Rejecting...' : 'Confirm Rejection'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProfileChangeRequestsPage;
