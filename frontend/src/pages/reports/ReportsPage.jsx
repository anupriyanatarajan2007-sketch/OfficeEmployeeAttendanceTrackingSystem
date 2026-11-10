import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Download,
  Filter,
  RefreshCw,
  Eye,
  Calendar,
  Building2,
  User,
  AlertTriangle,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import reportApi from '../../api/reportApi';
import departmentApi from '../../api/departmentApi';
import { useNotification } from '../../context/NotificationContext';

export const ReportsPage = () => {
  const [reportType, setReportType] = useState('DAILY');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [employeeCode, setEmployeeCode] = useState('');
  const [department, setDepartment] = useState('');
  const [departments, setDepartments] = useState([]);
  const [previewData, setPreviewData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [downloadingExcel, setDownloadingExcel] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const { showToast } = useNotification();

  useEffect(() => {
    const loadDepartments = async () => {
      try {
        const res = await departmentApi.getAll(true);
        if (res && res.data) {
          setDepartments(res.data);
        }
      } catch (err) {
        console.error('Failed to load departments for report filter:', err);
      }
    };
    loadDepartments();
    handlePreview();
  }, []);

  const handlePreview = async () => {
    setLoading(true);
    try {
      const res = await reportApi.getPreview({
        reportType,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        employeeCode: employeeCode || undefined,
        department: department || undefined,
      });
      if (res && res.data) {
        setPreviewData(res.data);
      }
    } catch (err) {
      showToast(err.message || 'Failed to generate report preview', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadExcel = async () => {
    setDownloadingExcel(true);
    try {
      const blob = await reportApi.downloadExcel({
        reportType,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        employeeCode: employeeCode || undefined,
        department: department || undefined,
      });
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Attendance_Report_${reportType.toLowerCase()}_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast('Excel report downloaded successfully', 'success');
    } catch (err) {
      showToast('Excel export failed: ' + err.message, 'error');
    } finally {
      setDownloadingExcel(false);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const blob = await reportApi.downloadPdf({
        reportType,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        employeeCode: employeeCode || undefined,
        department: department || undefined,
      });
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Attendance_Report_${reportType.toLowerCase()}_${new Date().toISOString().split('T')[0]}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast('PDF report downloaded successfully', 'success');
    } catch (err) {
      showToast('PDF export failed: ' + err.message, 'error');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const reportCategories = [
    { type: 'DAILY', label: 'Daily Attendance', desc: 'Single-day check-in logs and status' },
    { type: 'MONTHLY', label: 'Monthly Attendance', desc: 'Aggregated monthly performance' },
    { type: 'EMPLOYEE', label: 'Employee-wise Report', desc: 'Individual attendance and hour logs' },
    { type: 'DEPARTMENT', label: 'Department-wise Report', desc: 'Unit-by-unit attendance metrics' },
    { type: 'LATE_ARRIVALS', label: 'Late Employees', desc: 'Staff arrivals exceeding grace period' },
    { type: 'ABSENTEES', label: 'Absent Employees', desc: 'Unrecorded or unauthorized absences' },
    { type: 'LEAVE', label: 'Leave Reports', desc: 'Authorized time-off requests and types' },
    { type: 'ANOMALIES', label: 'Attendance Anomalies', desc: 'Security, geofence, and QR flags' },
  ];

  const columns = previewData.length > 0 ? Object.keys(previewData[0]) : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Attendance Reports & Compliance Exports
          </h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Generate and export custom administrative reports for daily/monthly attendance, late arrivals, absentees, leaves, and anomalies in Excel (.xlsx) and PDF format.
          </p>
        </div>

        {/* Export Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadExcel}
            disabled={downloadingExcel || loading}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-white text-xs font-bold transition shadow-sm hover:scale-105 disabled:opacity-50"
            style={{
              backgroundColor: '#10b981',
            }}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{downloadingExcel ? 'Exporting...' : 'Export Excel (.xlsx)'}</span>
          </button>

          <button
            onClick={handleDownloadPdf}
            disabled={downloadingPdf || loading}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-white text-xs font-bold transition shadow-sm hover:scale-105 disabled:opacity-50"
            style={{
              backgroundColor: '#ef4444',
            }}
          >
            <Download className="w-4 h-4" />
            <span>{downloadingPdf ? 'Exporting...' : 'Export PDF'}</span>
          </button>
        </div>
      </div>

      {/* Report Categories Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        {reportCategories.map((c) => {
          const isSelected = reportType === c.type;
          return (
            <div
              key={c.type}
              onClick={() => setReportType(c.type)}
              className={`p-3.5 rounded-2xl border cursor-pointer transition space-y-1 ${
                isSelected ? 'ring-2 ring-indigo-600 shadow-md' : 'hover:bg-[var(--table-row-hover)]'
              }`}
              style={{
                backgroundColor: isSelected ? 'var(--accent-light)' : 'var(--bg-glass-card)',
                borderColor: isSelected ? 'var(--border-focus)' : 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className={`font-bold ${isSelected ? 'text-indigo-600' : ''}`} style={{ color: isSelected ? 'var(--accent-color)' : 'var(--text-primary)' }}>
                  {c.label}
                </span>
                {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />}
              </div>
              <p className="text-[11px] line-clamp-1" style={{ color: 'var(--text-muted)' }}>
                {c.desc}
              </p>
            </div>
          );
        })}
      </div>

      {/* Filter Options */}
      <div
        className="glass-panel rounded-2xl p-4 border"
        style={{
          backgroundColor: 'var(--bg-glass)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl focus:outline-none"
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
            />
          </div>

          <div>
            <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl focus:outline-none"
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
            />
          </div>

          <div>
            <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              Filter by Department
            </label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3 py-2 rounded-xl focus:outline-none"
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.departmentName}>
                  {d.departmentName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              Employee Code (Optional)
            </label>
            <input
              type="text"
              value={employeeCode}
              onChange={(e) => setEmployeeCode(e.target.value)}
              placeholder="e.g. EMP001"
              className="w-full px-3 py-2 rounded-xl focus:outline-none"
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={handlePreview}
              disabled={loading}
              className="w-full py-2.5 rounded-xl text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition hover:scale-105 disabled:opacity-50"
              style={{
                background: 'var(--accent-gradient)',
              }}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Generate Preview</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Report Preview Data Table */}
      <div
        className="glass-panel rounded-3xl border overflow-hidden shadow-sm"
        style={{
          backgroundColor: 'var(--bg-glass)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="p-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-color)' }}>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
              Live Report Preview ({previewData.length} records)
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase">
              {reportType}
            </span>
          </div>

          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Showing records between {startDate} and {endDate}
          </span>
        </div>

        <div className="overflow-x-auto max-h-[500px]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr
                className="border-b font-semibold sticky top-0 z-10"
                style={{
                  borderColor: 'var(--border-color)',
                  backgroundColor: 'var(--table-header-bg)',
                  color: 'var(--text-secondary)',
                }}
              >
                {columns.map((col) => (
                  <th key={col} className="p-3.5 whitespace-nowrap">
                    {col.replace(/([A-Z])/g, ' $1').trim()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {loading ? (
                <tr>
                  <td colSpan={columns.length || 6} className="p-12 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    Generating dynamic report preview...
                  </td>
                </tr>
              ) : previewData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length || 6} className="p-12 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    No report records found matching selected filter criteria.
                  </td>
                </tr>
              ) : (
                previewData.map((row, idx) => (
                  <tr key={idx} className="transition hover:bg-[var(--table-row-hover)]">
                    {columns.map((col) => {
                      const val = String(row[col] ?? '-');
                      const isStatus = col.toLowerCase().includes('status');
                      const isSeverity = col.toLowerCase().includes('severity');
                      return (
                        <td key={col} className="p-3.5 whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>
                          {isStatus || isSeverity ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              {val}
                            </span>
                          ) : (
                            val
                          )}
                        </td>
                      );
                    })}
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

export default ReportsPage;
