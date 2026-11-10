import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  Check,
  Search,
  MapPin,
  Scan,
  QrCode,
  Clock,
  XCircle,
} from 'lucide-react';
import anomalyApi from '../../api/anomalyApi';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { useNotification } from '../../context/NotificationContext';

export const AnomalyList = () => {
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Filter states
  const [selectedSeverity, setSelectedSeverity] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL', 'UNRESOLVED', 'RESOLVED'
  const [keyword, setKeyword] = useState('');

  // Anomaly resolution modal
  const [resolvingAnomaly, setResolvingAnomaly] = useState(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [submittingResolution, setSubmittingResolution] = useState(false);

  const { showToast } = useNotification();

  const fetchAnomalies = async (pageNum = 0) => {
    setLoading(true);
    try {
      const res = await anomalyApi.getAll({ page: pageNum, size: 25 });
      if (res && res.data) {
        setAnomalies(res.data.content || []);
        setTotalPages(res.data.totalPages || 1);
        setPage(pageNum);
      }
    } catch (err) {
      console.error('Failed to load anomalies:', err);
      showToast('Failed to load anomalies', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnomalies(0);
  }, []);

  const handleResolve = async (e) => {
    e.preventDefault();
    if (!resolvingAnomaly) return;
    setSubmittingResolution(true);
    try {
      await anomalyApi.resolve(
        resolvingAnomaly.id,
        resolutionNote || 'Verified and resolved by system administrator'
      );
      showToast('Anomaly marked as resolved', 'success');
      setResolvingAnomaly(null);
      setResolutionNote('');
      fetchAnomalies(page);
    } catch (err) {
      showToast(err.message || 'Failed to resolve anomaly', 'error');
    } finally {
      setSubmittingResolution(false);
    }
  };

  // Filter anomalies client-side based on category, severity, status, and search
  const filteredAnomalies = anomalies.filter((a) => {
    if (statusFilter === 'UNRESOLVED' && a.resolved) return false;
    if (statusFilter === 'RESOLVED' && !a.resolved) return false;
    if (selectedSeverity && a.severity !== selectedSeverity) return false;

    if (selectedCategory) {
      const t = (a.anomalyType || '').toLowerCase();
      const d = (a.description || '').toLowerCase();
      if (selectedCategory === 'LOCATION' && !t.includes('location') && !t.includes('geofence') && !d.includes('location') && !d.includes('geofence')) return false;
      if (selectedCategory === 'FACE' && !t.includes('face') && !t.includes('biometric') && !d.includes('face') && !d.includes('biometric')) return false;
      if (selectedCategory === 'QR' && !t.includes('qr') && !d.includes('qr')) return false;
      if (selectedCategory === 'TIME' && !t.includes('late') && !t.includes('check-out') && !t.includes('missing') && !d.includes('late') && !d.includes('check-out') && !d.includes('missing')) return false;
      if (selectedCategory === 'ATTEMPTS' && !t.includes('attempt') && !t.includes('multiple') && !d.includes('attempt') && !d.includes('multiple')) return false;
    }

    if (keyword) {
      const kw = keyword.toLowerCase();
      const matchEmp = a.employee?.name?.toLowerCase().includes(kw) || a.employee?.empCode?.toLowerCase().includes(kw);
      const matchType = a.anomalyType?.toLowerCase().includes(kw);
      const matchDesc = a.description?.toLowerCase().includes(kw);
      if (!matchEmp && !matchType && !matchDesc) return false;
    }

    return true;
  });

  const totalCount = anomalies.length;
  const unresolvedCount = anomalies.filter((a) => !a.resolved).length;
  const highSeverityCount = anomalies.filter((a) => a.severity === 'HIGH' && !a.resolved).length;
  const resolvedCount = anomalies.filter((a) => a.resolved).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Attendance & Security Anomaly Center
          </h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Real-time monitoring and resolution for missing check-outs, late check-ins, invalid/expired QR codes, failed geofences, and biometric mismatches.
          </p>
        </div>

        <button
          onClick={() => fetchAnomalies(page)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border transition hover:bg-[var(--accent-light)] text-xs font-semibold"
          style={{
            backgroundColor: 'var(--bg-glass-card)',
            color: 'var(--text-secondary)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Feed</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div
          className="p-4 rounded-2xl border flex items-center justify-between"
          style={{
            backgroundColor: 'var(--bg-glass-card)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div>
            <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Total Anomalies</span>
            <p className="text-2xl font-extrabold font-mono mt-0.5" style={{ color: 'var(--text-primary)' }}>
              {totalCount}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>

        <div
          className="p-4 rounded-2xl border flex items-center justify-between"
          style={{
            backgroundColor: 'var(--bg-glass-card)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div>
            <span className="text-[11px] text-amber-500 font-semibold">Unresolved Flags</span>
            <p className="text-2xl font-extrabold font-mono text-amber-500 mt-0.5">
              {unresolvedCount}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div
          className="p-4 rounded-2xl border flex items-center justify-between"
          style={{
            backgroundColor: 'var(--bg-glass-card)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div>
            <span className="text-[11px] text-rose-500 font-semibold">High Severity</span>
            <p className="text-2xl font-extrabold font-mono text-rose-500 mt-0.5">
              {highSeverityCount}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20">
            <XCircle className="w-5 h-5" />
          </div>
        </div>

        <div
          className="p-4 rounded-2xl border flex items-center justify-between"
          style={{
            backgroundColor: 'var(--bg-glass-card)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div>
            <span className="text-[11px] text-emerald-500 font-semibold">Resolved Cases</span>
            <p className="text-2xl font-extrabold font-mono text-emerald-500 mt-0.5">
              {resolvedCount}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Category Tabs Bar */}
      <div
        className="glass-panel rounded-2xl p-4 border space-y-3"
        style={{
          backgroundColor: 'var(--bg-glass)',
          borderColor: 'var(--border-color)',
        }}
      >
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            Category:
          </span>
          {[
            { id: '', label: 'All Inconsistencies' },
            { id: 'LOCATION', label: 'Failed Location / Geofence', icon: MapPin },
            { id: 'FACE', label: 'Failed Face Biometrics', icon: Scan },
            { id: 'QR', label: 'Invalid / Expired QR', icon: QrCode },
            { id: 'TIME', label: 'Missing Check-Out / Late', icon: Clock },
            { id: 'ATTEMPTS', label: 'Multiple Failed Attempts', icon: AlertTriangle },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl font-medium transition text-xs border flex items-center gap-1.5 ${
                selectedCategory === cat.id ? 'font-bold shadow-sm' : ''
              }`}
              style={{
                backgroundColor: selectedCategory === cat.id ? 'var(--accent-light)' : 'transparent',
                color: selectedCategory === cat.id ? 'var(--accent-color)' : 'var(--text-secondary)',
                borderColor: selectedCategory === cat.id ? 'var(--border-focus)' : 'var(--border-subtle)',
              }}
            >
              {cat.icon && <cat.icon className="w-3.5 h-3.5" />}
              <span>{cat.label}</span>
            </button>
          ))}
        </div>

        {/* Search & Status Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="sm:col-span-2 relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search anomalies by employee, type, description..."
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
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
              className="w-full px-3 py-2 rounded-xl focus:outline-none"
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
            >
              <option value="">All Severities</option>
              <option value="HIGH">High Severity</option>
              <option value="MEDIUM">Medium Severity</option>
              <option value="LOW">Low Severity</option>
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl focus:outline-none"
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
            >
              <option value="ALL">All Statuses</option>
              <option value="UNRESOLVED">Unresolved Only</option>
              <option value="RESOLVED">Resolved Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Anomalies Table */}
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
                <th className="p-4">Detected At</th>
                <th className="p-4">Severity</th>
                <th className="p-4">Anomaly Type</th>
                <th className="p-4">Employee</th>
                <th className="p-4">Inconsistency Details</th>
                <th className="p-4">Resolution Status</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {loading ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    Loading anomaly events...
                  </td>
                </tr>
              ) : filteredAnomalies.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    <div className="flex items-center justify-center gap-2 text-emerald-500 font-medium">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>No anomalies found matching current criteria. System integrity is healthy.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredAnomalies.map((a) => (
                  <tr key={a.id} className="transition hover:bg-[var(--table-row-hover)]">
                    <td className="p-4 font-mono text-[11px] whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                      {a.detectedAt ? a.detectedAt.replace('T', ' ').substring(0, 16) : '-'}
                    </td>
                    <td className="p-4">
                      <Badge status={a.severity} />
                    </td>
                    <td className="p-4 font-bold" style={{ color: 'var(--text-primary)' }}>
                      {a.anomalyType}
                    </td>
                    <td className="p-4" style={{ color: 'var(--text-secondary)' }}>
                      {a.employee ? (
                        <div>
                          <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {a.employee.name}
                          </div>
                          <div className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                            {a.employee.empCode}
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>System Wide Event</span>
                      )}
                    </td>
                    <td className="p-4 max-w-sm" style={{ color: 'var(--text-secondary)' }}>
                      <div>{a.description}</div>
                      {a.resolved && a.resolutionNote && (
                        <div className="mt-1 text-[11px] p-1.5 rounded-lg border bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                          <span className="font-bold">Note: </span>
                          <span>{a.resolutionNote}</span>
                        </div>
                      )}
                    </td>
                    <td className="p-4">
                      <Badge status={a.resolved ? 'RESOLVED' : 'PENDING'} />
                    </td>
                    <td className="p-4 text-right">
                      {!a.resolved ? (
                        <button
                          onClick={() => {
                            setResolvingAnomaly(a);
                            setResolutionNote('');
                          }}
                          className="px-3 py-1.5 rounded-lg text-white font-semibold text-[11px] transition inline-flex items-center gap-1 shadow-sm hover:scale-105"
                          style={{
                            background: 'var(--accent-gradient)',
                          }}
                        >
                          <Check className="w-3 h-3" />
                          <span>Resolve</span>
                        </button>
                      ) : (
                        <span className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                          Audited
                        </span>
                      )}
                    </td>
                  </tr>
                ))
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
                onClick={() => fetchAnomalies(page - 1)}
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
                onClick={() => fetchAnomalies(page + 1)}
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

      {/* Resolution Modal */}
      <Modal
        isOpen={!!resolvingAnomaly}
        onClose={() => setResolvingAnomaly(null)}
        title="Resolve Attendance Inconsistency"
      >
        <form onSubmit={handleResolve} className="space-y-4 text-xs">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                {resolvingAnomaly?.anomalyType}
              </span>
              <Badge status={resolvingAnomaly?.severity || 'HIGH'} />
            </div>
            <p
              className="p-3 rounded-xl border text-xs"
              style={{
                backgroundColor: 'var(--input-bg)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {resolvingAnomaly?.description}
            </p>
          </div>

          <div>
            <label className="block font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Administrator Resolution Note *
            </label>
            <textarea
              required
              rows={3}
              value={resolutionNote}
              onChange={(e) => setResolutionNote(e.target.value)}
              placeholder="e.g. Verified by Admin: Employee confirmed device network error; manual verification accepted."
              className="w-full px-3 py-2 rounded-xl focus:outline-none"
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => setResolvingAnomaly(null)}
              className="px-4 py-2 rounded-xl border text-xs font-semibold"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingResolution}
              className="px-5 py-2 rounded-xl text-white text-xs font-bold shadow-md transition disabled:opacity-50"
              style={{
                background: 'var(--accent-gradient)',
              }}
            >
              {submittingResolution ? 'Saving...' : 'Confirm Resolution'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AnomalyList;
