
import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
} from 'lucide-react';

import leaveApi from '../../api/leaveApi';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';

export const LeaveRequests = () => {
  const { user, isAdmin, isHr } = useAuth();

  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterPending, setFilterPending] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedType, setSelectedType] = useState('');

  const { showToast } = useNotification();

  // Role-based leave visibility
  const fetchLeaves = async () => {
    setLoading(true);

    try {
      const res = filterPending
        ? await leaveApi.getPending({ page: 0, size: 50 })
        : await leaveApi.getAll({ page: 0, size: 50 });

      if (res && res.data?.content) {
        const allLeaves = res.data.content;

        // HR: Show only Employee leave requests, never own
        // Admin: Show only HR leave requests, never Employee
        const roleFilteredLeaves = allLeaves.filter((leave) => {
          const rawRole = (leave.applicantRole || leave.employeeRole || leave.role || '').toUpperCase();
          const normalizedRole = rawRole.replace('ROLE_', '');

          if (isAdmin) {
            return normalizedRole === 'HR';
          }

          if (isHr) {
            const isOwn = (leave.username && user?.username && leave.username.toLowerCase() === user.username.toLowerCase()) ||
                          (leave.employeeCode && user?.employeeCode && leave.employeeCode === user.employeeCode);
            return !isOwn && (normalizedRole === 'EMPLOYEE' || normalizedRole === '' || normalizedRole === 'USER');
          }

          return false;
        });

        setLeaves(roleFilteredLeaves);
      } else {
        setLeaves([]);
      }
    } catch (err) {
      console.error('Failed to load leave requests:', err);
      showToast('Failed to load leave requests', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, [filterPending, isAdmin, isHr]);

  const handleApprove = async (id, empName) => {
    try {
      await leaveApi.approve(id);
      showToast(`Approved leave request for ${empName}`, 'success');
      fetchLeaves();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReject = async (id, empName) => {
    const reason = window.prompt(
      `Rejection reason for ${empName}'s leave application:`
    );

    if (reason === null) return;

    try {
      await leaveApi.reject(
        id,
        reason || 'Denied by review authority'
      );

      showToast(`Rejected leave request for ${empName}`, 'info');
      fetchLeaves();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const filteredLeaves = leaves.filter((l) => {
    if (searchKeyword) {
      const kw = searchKeyword.toLowerCase();

      const matchName = l.employeeName?.toLowerCase().includes(kw);
      const matchCode = l.employeeCode?.toLowerCase().includes(kw);
      const matchDept = l.department?.toLowerCase().includes(kw);

      if (!matchName && !matchCode && !matchDept) return false;
    }

    if (selectedType && l.leaveType !== selectedType) {
      return false;
    }

    return true;
  });

  const totalCount = leaves.length;
  const pendingCount = leaves.filter(
    (l) => l.status === 'PENDING'
  ).length;
  const approvedCount = leaves.filter(
    (l) => l.status === 'APPROVED'
  ).length;
  const rejectedCount = leaves.filter(
    (l) => l.status === 'REJECTED'
  ).length;

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-extrabold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Leave Monitoring & Applications
          </h1>

          <p
            className="text-xs"
            style={{ color: 'var(--text-secondary)' }}
          >
            {isAdmin
              ? 'Review and authorize HR leave requests.'
              : 'Review and authorize employee leave requests.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="flex rounded-xl p-1 border text-xs"
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <button
              onClick={() => setFilterPending(false)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                !filterPending ? 'text-white shadow-sm' : ''
              }`}
              style={{
                backgroundColor: !filterPending
                  ? 'var(--accent-color)'
                  : 'transparent',
                color: !filterPending
                  ? '#ffffff'
                  : 'var(--text-secondary)',
              }}
            >
              All Requests ({totalCount})
            </button>

            <button
              onClick={() => setFilterPending(true)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                filterPending ? 'text-white shadow-sm' : ''
              }`}
              style={{
                backgroundColor: filterPending
                  ? 'var(--accent-color)'
                  : 'transparent',
                color: filterPending
                  ? '#ffffff'
                  : 'var(--text-secondary)',
              }}
            >
              Pending ({pendingCount})
            </button>
          </div>

          <button
            onClick={fetchLeaves}
            className="p-2 rounded-xl border transition hover:bg-[var(--accent-light)]"
            style={{
              backgroundColor: 'var(--bg-glass-card)',
              color: 'var(--text-secondary)',
              borderColor: 'var(--border-subtle)',
            }}
            title="Refresh"
          >
            <RefreshCw
              className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        {[
          { label: 'Total Submissions', value: totalCount },
          { label: 'Pending Review', value: pendingCount },
          { label: 'Approved', value: approvedCount },
          { label: 'Rejected / Cancelled', value: rejectedCount },
        ].map((item) => (
          <div
            key={item.label}
            className="p-3.5 rounded-2xl border flex items-center justify-between"
            style={{
              backgroundColor: 'var(--bg-glass-card)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <span style={{ color: 'var(--text-secondary)' }}>
              {item.label}
            </span>
            <span
              className="font-bold font-mono text-sm"
              style={{ color: 'var(--text-primary)' }}
            >
              {item.value}
            </span>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div
        className="glass-panel rounded-2xl p-4 border flex flex-col sm:flex-row gap-3"
        style={{
          backgroundColor: 'var(--bg-glass)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="flex-1 relative">
          <Search
            className="w-3.5 h-3.5 absolute left-3 top-2.5"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            placeholder="Search by employee name, code, department..."
            className="w-full pl-8 pr-3 py-2 rounded-xl text-xs focus:outline-none"
            style={{
              backgroundColor: 'var(--input-bg)',
              color: 'var(--input-text)',
              borderColor: 'var(--input-border)',
            }}
          />
        </div>

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs focus:outline-none"
          style={{
            backgroundColor: 'var(--input-bg)',
            color: 'var(--input-text)',
            borderColor: 'var(--input-border)',
          }}
        >
          <option value="">All Leave Types</option>
          <option value="SICK">Sick Leave</option>
          <option value="CASUAL">Casual Leave</option>
          <option value="ANNUAL">Annual Leave</option>
          <option value="UNPAID">Unpaid Leave</option>
        </select>
      </div>

      {/* Table */}
      <div
        className="glass-panel rounded-3xl border overflow-hidden shadow-sm"
        style={{
          backgroundColor: 'var(--bg-glass)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr
                className="border-b font-semibold"
                style={{
                  borderColor: 'var(--border-color)',
                  backgroundColor: 'var(--table-header-bg)',
                  color: 'var(--text-secondary)',
                }}
              >
                <th className="p-4">Employee</th>
                <th className="p-4">Department</th>
                <th className="p-4">Leave Type</th>
                <th className="p-4">Duration (Dates)</th>
                <th className="p-4">Reason</th>
                <th className="p-4">Submitted Date</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody
              className="divide-y"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
                    Loading leave requests...
                  </td>
                </tr>
              ) : filteredLeaves.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="p-8 text-center"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    No leave requests found
                  </td>
                </tr>
              ) : (
                filteredLeaves.map((l) => (
                  <tr
                    key={l.id}
                    className="transition hover:bg-[var(--table-row-hover)]"
                  >
                    <td className="p-4">
                      <div
                        className="font-bold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {l.employeeName}
                      </div>
                      <div
                        className="text-[11px] font-mono"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {l.employeeCode}
                      </div>
                    </td>

                    <td className="p-4" style={{ color: 'var(--text-secondary)' }}>
                      {l.department || 'General'}
                    </td>

                    <td className="p-4 font-bold">
                      {l.leaveType}
                    </td>

                    <td className="p-4 font-mono">
                      {l.startDate} to {l.endDate}
                    </td>

                    <td className="p-4 max-w-xs truncate">
                      {l.reason || 'No reason provided'}
                    </td>

                    <td className="p-4 font-mono">
                      {l.appliedAt
                        ? l.appliedAt.replace('T', ' ').substring(0, 16)
                        : '-'}
                    </td>

                    <td className="p-4">
                      <Badge status={l.status} />
                    </td>

                    <td className="p-4 text-right">
                      {l.status === 'PENDING' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleApprove(l.id, l.employeeName)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-500 text-[11px] flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Approve
                          </button>

                          <button
                            onClick={() => handleReject(l.id, l.employeeName)}
                            className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-500 text-[11px] flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>
                          Reviewed
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default LeaveRequests;
