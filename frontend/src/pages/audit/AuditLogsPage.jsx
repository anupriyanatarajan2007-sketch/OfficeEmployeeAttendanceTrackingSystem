import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  RefreshCw,
  Filter,
  Search,
  ShieldCheck,
  User,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Info,
} from 'lucide-react';
import auditApi from '../../api/auditApi';
import Badge from '../../components/common/Badge';

export const AuditLogsPage = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [actionCategory, setActionCategory] = useState('');
  const [keyword, setKeyword] = useState('');

  const fetchLogs = async (pageNum = 0) => {
    setLoading(true);
    try {
      const res = await auditApi.getAllLogs({ page: pageNum, size: 25 });
      if (res && res.data) {
        setLogs(res.data.content || []);
        setTotalPages(res.data.totalPages || 1);
        setPage(pageNum);
      }
    } catch (err) {
      console.error('Failed to load audit trail:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(0);
  }, []);

  // Compute status badge for audit log
  const getAuditStatus = (action) => {
    const act = (action || '').toUpperCase();
    if (act.includes('FAIL') || act.includes('DELETE') || act.includes('REJECT') || act.includes('DEACTIVATE')) {
      return { label: 'WARNING', color: 'rose' };
    }
    if (act.includes('LOGIN') || act.includes('QR') || act.includes('VIEW')) {
      return { label: 'INFO', color: 'blue' };
    }
    return { label: 'SUCCESS', color: 'emerald' };
  };

  // Filter client-side by category and keyword
  const filteredLogs = logs.filter((log) => {
    if (actionCategory) {
      const act = (log.action || '').toUpperCase();
      if (actionCategory === 'EMPLOYEE' && !act.includes('EMPLOYEE')) return false;
      if (actionCategory === 'DEPARTMENT_SHIFT' && !act.includes('DEPARTMENT') && !act.includes('SHIFT')) return false;
      if (actionCategory === 'ATTENDANCE_LEAVE' && !act.includes('ATTENDANCE') && !act.includes('LEAVE') && !act.includes('ANOMALY')) return false;
      if (actionCategory === 'SECURITY_AUTH' && !act.includes('LOGIN') && !act.includes('QR') && !act.includes('AUTH')) return false;
    }
    if (keyword) {
      const kw = keyword.toLowerCase();
      const matchUser = log.username?.toLowerCase().includes(kw);
      const matchAction = log.action?.toLowerCase().includes(kw);
      const matchDesc = log.description?.toLowerCase().includes(kw);
      const matchEntity = log.entityType?.toLowerCase().includes(kw) || log.entityId?.toLowerCase().includes(kw);
      if (!matchUser && !matchAction && !matchDesc && !matchEntity) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            System Audit Trail & Compliance Logs
          </h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Immutable administrative log of workforce modifications, shift policies, security events, QR rotations, and authentication actions.
          </p>
        </div>

        <button
          onClick={() => fetchLogs(page)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border transition hover:bg-[var(--accent-light)] text-xs font-semibold"
          style={{
            backgroundColor: 'var(--bg-glass-card)',
            color: 'var(--text-secondary)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Logs</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div
        className="glass-panel rounded-2xl p-4 border"
        style={{
          backgroundColor: 'var(--bg-glass)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="sm:col-span-2 relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search audit trail by user, action, entity, description, IP..."
              className="w-full pl-8 pr-3 py-2 rounded-xl focus:outline-none"
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
            />
          </div>

          <div>
            <select
              value={actionCategory}
              onChange={(e) => setActionCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl focus:outline-none"
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
            >
              <option value="">All Action Domains</option>
              <option value="EMPLOYEE">Employee Actions (Created, Updated, Activated)</option>
              <option value="DEPARTMENT_SHIFT">Departments & Shift Configurations</option>
              <option value="ATTENDANCE_LEAVE">Attendance & Leave Actions</option>
              <option value="SECURITY_AUTH">Security, QR & Authentication Events</option>
            </select>
          </div>
        </div>
      </div>

      {/* Audit Logs Table */}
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
                <th className="p-4">Date / Time</th>
                <th className="p-4">User</th>
                <th className="p-4">Action</th>
                <th className="p-4">Entity</th>
                <th className="p-4">Description</th>
                <th className="p-4">Status</th>
                <th className="p-4">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {loading ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    Loading audit trail...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    No audit records logged matching criteria
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const statusInfo = getAuditStatus(log.action);
                  return (
                    <tr key={log.id} className="transition hover:bg-[var(--table-row-hover)]">
                      {/* Date/Time */}
                      <td className="p-4 font-mono text-[11px] whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                        {log.timestamp ? log.timestamp.replace('T', ' ').substring(0, 19) : '-'}
                      </td>

                      {/* User */}
                      <td className="p-4">
                        <span className="font-bold text-indigo-700 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-indigo-600" />
                          <span>{log.username}</span>
                        </span>
                      </td>

                      {/* Action */}
                      <td className="p-4">
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md border bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/20">
                          {log.action}
                        </span>
                      </td>

                      {/* Entity */}
                      <td className="p-4">
                        <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
                          {log.entityType || '-'}
                        </div>
                        {log.entityId && (
                          <div className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                            ID: {log.entityId}
                          </div>
                        )}
                      </td>

                      {/* Description */}
                      <td className="p-4 max-w-sm" style={{ color: 'var(--text-secondary)' }}>
                        {log.description || '-'}
                      </td>

                      {/* Status */}
                      <td className="p-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            statusInfo.color === 'emerald'
                              ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                              : statusInfo.color === 'rose'
                              ? 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          }`}
                        >
                          {statusInfo.label}
                        </span>
                      </td>

                      {/* IP */}
                      <td className="p-4 font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {log.ipAddress || '127.0.0.1'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div
            className="p-4 border-t flex justify-between items-center text-xs"
            style={{
              borderColor: 'var(--border-color)',
              color: 'var(--text-secondary)',
            }}
          >
            <span>Page {page + 1} of {totalPages}</span>
            <div className="flex gap-2">
              <button
                disabled={page === 0}
                onClick={() => fetchLogs(page - 1)}
                className="px-3 py-1.5 rounded-lg border font-semibold disabled:opacity-40 transition"
                style={{
                  backgroundColor: 'var(--bg-glass-card)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages - 1}
                onClick={() => fetchLogs(page + 1)}
                className="px-3 py-1.5 rounded-lg border font-semibold disabled:opacity-40 transition"
                style={{
                  backgroundColor: 'var(--bg-glass-card)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditLogsPage;
