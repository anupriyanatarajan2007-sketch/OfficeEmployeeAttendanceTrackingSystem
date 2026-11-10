import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Search,
  Filter,
  RefreshCw,
  Eye,
  ShieldCheck,
  MapPin,
  Scan,
  QrCode,
  Clock,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import attendanceApi from '../../api/attendanceApi';
import departmentApi from '../../api/departmentApi';
import shiftApi from '../../api/shiftApi';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';

export const AttendanceManagement = () => {
  const [records, setRecords] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [date, setDate] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedShift, setSelectedShift] = useState('');
  const [status, setStatus] = useState('');

  // Pagination
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const fetchRecords = async (pageNum = 0) => {
    setLoading(true);
    try {
      const params = {
        page: pageNum,
        size: 15,
        date: date || undefined,
        employeeCode: employeeCode || undefined,
        status: status || undefined,
      };
      const res = await attendanceApi.getAllAttendance(params);
      if (res && res.data) {
        let list = res.data.content || [];

        // Apply clientside department & shift filters if selected
        if (selectedDept) {
          list = list.filter((r) => r.department && r.department.toLowerCase() === selectedDept.toLowerCase());
        }
        if (selectedShift) {
          list = list.filter((r) => r.shiftName && r.shiftName.toLowerCase() === selectedShift.toLowerCase());
        }

        setRecords(list);
        setTotalPages(res.data.totalPages || 1);
        setPage(pageNum);
      }
    } catch (err) {
      console.error('Failed to load attendance records:', err);
    } finally {
      setLoading(false);
    }
  };

  // Load department & shift metadata once on mount
  useEffect(() => {
    let isMounted = true;
    const loadMetadata = async () => {
      try {
        const [dRes, sRes] = await Promise.allSettled([
          departmentApi.getAll(true),
          shiftApi.getAll(true),
        ]);
        if (isMounted) {
          if (dRes.status === 'fulfilled' && dRes.value?.data) setDepartments(dRes.value.data);
          if (sRes.status === 'fulfilled' && sRes.value?.data) setShifts(sRes.value.data);
        }
      } catch (err) {
        console.error('Failed to load departments or shifts:', err);
      }
    };
    loadMetadata();
    return () => { isMounted = false; };
  }, []);

  // Fetch attendance records when filters or query change
  useEffect(() => {
    fetchRecords(0);
  }, [date, status, selectedDept, selectedShift]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchRecords(0);
  };

  const handleResetFilters = () => {
    setDate('');
    setEmployeeCode('');
    setSelectedDept('');
    setSelectedShift('');
    setStatus('');
    fetchRecords(0);
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Attendance Records & Workforce Audits
          </h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Monitor company-wide employee attendance, verify check-in/out hours, shifts, late arrival status, and biometric proofs.
          </p>
        </div>
      </div>

      {/* Filter Bar (Date, Employee, Department, Shift, Status) */}
      <div
        className="glass-panel rounded-2xl p-4 border shadow-sm"
        style={{
          backgroundColor: 'var(--bg-glass)',
          borderColor: 'var(--border-color)',
        }}
      >
        <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
          {/* 1. Date */}
          <div>
            <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl focus:outline-none"
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
            />
          </div>

          {/* 2. Employee Search */}
          <div>
            <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              Employee Code / Name
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5" style={{ color: 'var(--text-muted)' }} />
              <input
                type="text"
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                placeholder="EMP001..."
                className="w-full pl-8 pr-3 py-2 rounded-xl focus:outline-none"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  color: 'var(--input-text)',
                  borderColor: 'var(--input-border)',
                }}
              />
            </div>
          </div>

          {/* 3. Department Filter */}
          <div>
            <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              Department
            </label>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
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

          {/* 4. Shift Filter */}
          <div>
            <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              Shift Policy
            </label>
            <select
              value={selectedShift}
              onChange={(e) => setSelectedShift(e.target.value)}
              className="w-full px-3 py-2 rounded-xl focus:outline-none"
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
            >
              <option value="">All Shifts</option>
              {shifts.map((s) => (
                <option key={s.id} value={s.shiftName}>
                  {s.shiftName}
                </option>
              ))}
            </select>
          </div>

          {/* 5. Status Filter */}
          <div>
            <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              Attendance Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl focus:outline-none"
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
            >
              <option value="">All Statuses</option>
              <option value="PRESENT">Present</option>
              <option value="ABSENT">Absent</option>
              <option value="LATE">Late</option>
              <option value="HALF_DAY">Half Day</option>
              <option value="ON_LEAVE">On Leave</option>
            </select>
          </div>

          {/* 6. Filter & Reset Buttons */}
          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="flex-1 py-2 rounded-xl text-white text-xs font-bold transition shadow-sm"
              style={{
                background: 'var(--accent-gradient)',
              }}
            >
              Filter
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="p-2 rounded-xl border transition hover:bg-[var(--accent-light)]"
              style={{
                backgroundColor: 'var(--bg-glass-card)',
                color: 'var(--text-secondary)',
                borderColor: 'var(--border-subtle)',
              }}
              title="Reset Filters"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>

      {/* Attendance Records Table */}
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
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Employee</th>
                <th className="p-3.5">Department</th>
                <th className="p-3.5">Shift</th>
                <th className="p-3.5">Check-In</th>
                <th className="p-3.5">Check-Out</th>
                <th className="p-3.5">Working Hours</th>
                <th className="p-3.5">Late Status</th>
                <th className="p-3.5">Verification</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {loading ? (
                <tr>
                  <td colSpan="11" className="p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    Loading attendance entries...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan="11" className="p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    No attendance records found matching current criteria
                  </td>
                </tr>
              ) : (
                records.map((r) => {
                  const hours = r.workingMinutes > 0 ? Math.floor(r.workingMinutes / 60) : 0;
                  const minutes = r.workingMinutes > 0 ? r.workingMinutes % 60 : 0;
                  const isLate = r.lateMinutes && r.lateMinutes > 0;

                  return (
                    <tr key={r.id} className="transition hover:bg-[var(--table-row-hover)]">
                      {/* Date */}
                      <td className="p-3.5 font-mono" style={{ color: 'var(--text-secondary)' }}>
                        {r.date}
                      </td>

                      {/* Employee */}
                      <td className="p-3.5">
                        <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
                          {r.employeeName || 'Staff Member'}
                        </div>
                        <div className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                          {r.employeeCode}
                        </div>
                      </td>

                      {/* Department */}
                      <td className="p-3.5" style={{ color: 'var(--text-secondary)' }}>
                        <span className="px-2 py-0.5 rounded-md text-[11px] border" style={{ backgroundColor: 'var(--bg-glass-card)', borderColor: 'var(--border-subtle)' }}>
                          {r.department || 'General'}
                        </span>
                      </td>

                      {/* Shift */}
                      <td className="p-3.5 font-medium" style={{ color: 'var(--text-secondary)' }}>
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-indigo-600" />
                          <span>{r.shiftName || 'Day Shift'}</span>
                        </div>
                      </td>

                      {/* Check-In */}
                      <td className="p-3.5 font-mono font-medium" style={{ color: 'var(--text-primary)' }}>
                        {r.checkInTime || '-'}
                      </td>

                      {/* Check-Out */}
                      <td className="p-3.5 font-mono font-medium" style={{ color: 'var(--text-primary)' }}>
                        {r.checkOutTime || '-'}
                      </td>

                      {/* Working Hours */}
                      <td className="p-3.5 font-mono font-medium" style={{ color: 'var(--text-primary)' }}>
                        {r.workingMinutes > 0 ? `${hours}h ${minutes}m` : '-'}
                      </td>

                      {/* Late Status */}
                      <td className="p-3.5">
                        {isLate ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                            +{r.lateMinutes}m Late
                          </span>
                        ) : r.checkInTime ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                            On-Time
                          </span>
                        ) : (
                          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            -
                          </span>
                        )}
                      </td>

                      {/* Verification Badges */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5" title="Location, Face Biometrics, Dynamic QR">
                          <span
                            className={`p-1 rounded-md text-[10px] border ${
                              r.locationVerified
                                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                                : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                            }`}
                            title={r.locationVerified ? 'Geofence location verified' : 'Location unverified'}
                          >
                            <MapPin className="w-3 h-3" />
                          </span>
                          <span
                            className={`p-1 rounded-md text-[10px] border ${
                              r.faceVerified
                                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                                : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                            }`}
                            title={r.faceVerified ? 'Face biometric verified' : 'Face unverified'}
                          >
                            <Scan className="w-3 h-3" />
                          </span>
                          <span
                            className={`p-1 rounded-md text-[10px] border ${
                              r.qrVerified
                                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                                : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                            }`}
                            title={r.qrVerified ? 'Office dynamic QR verified' : 'QR unverified'}
                          >
                            <QrCode className="w-3 h-3" />
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="p-3.5">
                        <Badge status={r.status} />
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => setSelectedRecord(r)}
                          className="p-1.5 rounded-lg border transition hover:bg-[var(--accent-light)]"
                          style={{
                            backgroundColor: 'var(--bg-glass-card)',
                            color: 'var(--accent-color)',
                            borderColor: 'var(--border-subtle)',
                          }}
                          title="View Attendance Audit Proofs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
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
                onClick={() => fetchRecords(page - 1)}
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
                onClick={() => fetchRecords(page + 1)}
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

      {/* =========================================================================
          VERIFICATION DETAILS MODAL
          ========================================================================= */}
      <Modal
        isOpen={!!selectedRecord}
        onClose={() => setSelectedRecord(null)}
        title={`Verification Details - ${selectedRecord?.employeeName || ''} (${selectedRecord?.date || ''})`}
      >
        {selectedRecord && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl border" style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                  Employee
                </span>
                <span className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                  {selectedRecord.employeeName}
                </span>
                <span className="text-[11px] font-mono block text-indigo-600">
                  {selectedRecord.employeeCode}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                  Department & Shift
                </span>
                <span className="font-semibold block" style={{ color: 'var(--text-primary)' }}>
                  {selectedRecord.department || 'General'}
                </span>
                <span className="text-[11px] block" style={{ color: 'var(--text-secondary)' }}>
                  {selectedRecord.shiftName || 'Day Shift'}
                </span>
              </div>
            </div>

            {/* Check-In & Check-Out Times */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}>
                <span className="text-[10px] font-medium block" style={{ color: 'var(--text-muted)' }}>
                  Check-In
                </span>
                <span className="font-bold font-mono text-sm" style={{ color: 'var(--text-primary)' }}>
                  {selectedRecord.checkInTime || 'None'}
                </span>
              </div>
              <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}>
                <span className="text-[10px] font-medium block" style={{ color: 'var(--text-muted)' }}>
                  Check-Out
                </span>
                <span className="font-bold font-mono text-sm" style={{ color: 'var(--text-primary)' }}>
                  {selectedRecord.checkOutTime || 'Active'}
                </span>
              </div>
              <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}>
                <span className="text-[10px] font-medium block" style={{ color: 'var(--text-muted)' }}>
                  Working Duration
                </span>
                <span className="font-bold font-mono text-sm text-indigo-600">
                  {selectedRecord.workingMinutes > 0
                    ? `${Math.floor(selectedRecord.workingMinutes / 60)}h ${selectedRecord.workingMinutes % 60}m`
                    : '-'}
                </span>
              </div>
            </div>

            {/* Verification Factors Proofs */}
            <div className="space-y-2">
              <span className="font-bold text-xs block" style={{ color: 'var(--text-primary)' }}>
                Multi-Factor Verification Proofs
              </span>

              <div className="space-y-2">
                {/* Geofence */}
                <div className="p-3 rounded-xl border flex items-center justify-between" style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}>
                  <div className="flex items-center gap-2.5">
                    <MapPin className={`w-4 h-4 ${selectedRecord.locationVerified ? 'text-emerald-500' : 'text-slate-400'}`} />
                    <div>
                      <span className="font-bold block" style={{ color: 'var(--text-primary)' }}>
                        Office GPS Geofence Perimeter
                      </span>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        Validated inside configured office radius
                      </span>
                    </div>
                  </div>
                  {selectedRecord.locationVerified ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                      PASSED
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-500 border border-rose-500/20">
                      UNVERIFIED
                    </span>
                  )}
                </div>

                {/* Face Biometric */}
                <div className="p-3 rounded-xl border flex items-center justify-between" style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}>
                  <div className="flex items-center gap-2.5">
                    <Scan className={`w-4 h-4 ${selectedRecord.faceVerified ? 'text-emerald-500' : 'text-slate-400'}`} />
                    <div>
                      <span className="font-bold block" style={{ color: 'var(--text-primary)' }}>
                        Biometric Face Recognition
                      </span>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        Camera frame compared against enrolled facial profile
                      </span>
                    </div>
                  </div>
                  {selectedRecord.faceVerified ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                      MATCHED
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-500 border border-rose-500/20">
                      UNVERIFIED
                    </span>
                  )}
                </div>

                {/* Dynamic QR */}
                <div className="p-3 rounded-xl border flex items-center justify-between" style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}>
                  <div className="flex items-center gap-2.5">
                    <QrCode className={`w-4 h-4 ${selectedRecord.qrVerified ? 'text-emerald-500' : 'text-slate-400'}`} />
                    <div>
                      <span className="font-bold block" style={{ color: 'var(--text-primary)' }}>
                        Office Kiosk Rotating QR Code
                      </span>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        Scanned cryptographic time-bound office token
                      </span>
                    </div>
                  </div>
                  {selectedRecord.qrVerified ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                      VALID
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-500 border border-rose-500/20">
                      UNVERIFIED
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="px-4 py-2 rounded-xl text-white font-bold"
                style={{
                  background: 'var(--accent-gradient)',
                }}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AttendanceManagement;
