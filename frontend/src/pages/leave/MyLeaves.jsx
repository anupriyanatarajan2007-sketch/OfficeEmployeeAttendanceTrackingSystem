import React, { useState, useEffect } from 'react';
import { CalendarDays, Plus, RefreshCw, XCircle } from 'lucide-react';
import leaveApi from '../../api/leaveApi';
import Badge from '../../components/common/Badge';
import ApplyLeaveModal from './ApplyLeaveModal';
import { useNotification } from '../../context/NotificationContext';

export const MyLeaves = () => {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const { showToast } = useNotification();

  const fetchMyLeaves = async () => {
    setLoading(true);
    try {
      const res = await leaveApi.getMyLeaves({ page: 0, size: 20 });
      if (res && res.data?.content) {
        setLeaves(res.data.content);
      }
    } catch (err) {
      console.error('Failed to load leaves:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyLeaves();
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this pending leave request?')) return;
    try {
      await leaveApi.cancel(id);
      showToast('Leave request cancelled', 'info');
      fetchMyLeaves();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">My Leave Applications</h1>
          <p className="text-xs text-slate-500 mt-0.5">View and track your applied time-off requests and approvals</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchMyLeaves}
            className="btn-secondary flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => setShowApplyModal(true)}
            className="btn-primary flex items-center gap-2 px-4 py-2 rounded-xl text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Apply for Leave</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-500">
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Type</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Start Date</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">End Date</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Reason</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Status</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Reviewer</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-xs text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    Loading leave requests...
                  </td>
                </tr>
              ) : leaves.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-xs text-slate-400">
                    No leave applications submitted yet
                  </td>
                </tr>
              ) : (
                leaves.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3.5 font-semibold text-slate-900">{l.leaveType}</td>
                    <td className="p-3.5 font-mono text-slate-600">{l.startDate}</td>
                    <td className="p-3.5 font-mono text-slate-600">{l.endDate}</td>
                    <td className="p-3.5 text-slate-600 max-w-xs truncate">{l.reason}</td>
                    <td className="p-3.5">
                      <Badge status={l.status} />
                    </td>
                    <td className="p-3.5 text-slate-500">{l.approvedBy || '-'}</td>
                    <td className="p-3.5 text-right">
                      {l.status === 'PENDING' && (
                        <button
                          onClick={() => handleCancel(l.id)}
                          className="btn-danger px-2.5 py-1 rounded-lg text-[11px] font-medium"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ApplyLeaveModal
        isOpen={showApplyModal}
        onClose={() => setShowApplyModal(false)}
        onApplied={fetchMyLeaves}
      />
    </div>
  );
};

export default MyLeaves;
