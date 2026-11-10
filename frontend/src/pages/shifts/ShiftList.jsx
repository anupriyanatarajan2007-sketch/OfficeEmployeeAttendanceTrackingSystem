import React, { useState, useEffect } from 'react';
import {
  Clock,
  Plus,
  Edit2,
  Trash2,
  Moon,
  Sun,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Users,
  UserCheck,
  ShieldCheck,
  Eye,
} from 'lucide-react';
import shiftApi from '../../api/shiftApi';
import employeeApi from '../../api/employeeApi';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import { useNotification } from '../../context/NotificationContext';

export const ShiftList = () => {
  const [shifts, setShifts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [editingShift, setEditingShift] = useState(null);
  const [assigningShift, setAssigningShift] = useState(null);
  const [viewingShiftStaff, setViewingShiftStaff] = useState(null);

  // Form data for create/edit
  const [formData, setFormData] = useState({
    shiftName: '',
    startTime: '09:00',
    endTime: '18:00',
    gracePeriodMinutes: 15,
    minimumWorkingMinutes: 480,
    overnight: false,
    active: true,
  });
  const [submitting, setSubmitting] = useState(false);

  // Assign shift state
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [assigningLoading, setAssigningLoading] = useState(false);

  const { showToast } = useNotification();

  const fetchShiftsAndEmployees = async () => {
    setLoading(true);
    try {
      const [shiftRes, empRes] = await Promise.allSettled([
        shiftApi.getAll(false),
        employeeApi.getAll({ size: 200 }),
      ]);
      if (shiftRes.status === 'fulfilled' && shiftRes.value?.data) {
        setShifts(shiftRes.value.data);
      }
      if (empRes.status === 'fulfilled' && empRes.value?.data?.content) {
        setEmployees(empRes.value.data.content);
      }
    } catch (err) {
      console.error('Failed to load shift policies or employees:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShiftsAndEmployees();
  }, []);

  const getEmployeesForShift = (shift) => {
    if (!shift) return [];
    return employees.filter(
      (e) =>
        (e.shiftId && Number(e.shiftId) === Number(shift.id)) ||
        (e.shiftName && e.shiftName.toLowerCase() === shift.shiftName.toLowerCase())
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        gracePeriodMinutes: Number(formData.gracePeriodMinutes),
        minimumWorkingMinutes: Number(formData.minimumWorkingMinutes),
      };

      if (editingShift) {
        await shiftApi.update(editingShift.id, payload);
        showToast('Shift policy updated successfully', 'success');
      } else {
        await shiftApi.create(payload);
        showToast('New shift policy configured successfully', 'success');
      }
      setShowModal(false);
      setEditingShift(null);
      fetchShiftsAndEmployees();
    } catch (err) {
      showToast(err.message || 'Failed to save shift policy', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (s) => {
    setEditingShift(s);
    setFormData({
      shiftName: s.shiftName,
      startTime: s.startTime,
      endTime: s.endTime,
      gracePeriodMinutes: s.gracePeriodMinutes ?? 15,
      minimumWorkingMinutes: s.minimumWorkingMinutes ?? 480,
      overnight: s.overnight ?? false,
      active: s.active ?? true,
    });
    setShowModal(true);
  };

  const handleToggleActive = async (s) => {
    const newActiveState = !s.active;
    try {
      await shiftApi.update(s.id, {
        ...s,
        active: newActiveState,
      });
      showToast(`Shift policy "${s.shiftName}" ${newActiveState ? 'activated' : 'deactivated'}`, 'info');
      fetchShiftsAndEmployees();
    } catch (err) {
      showToast(err.message || 'Failed to update shift status', 'error');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete shift policy "${name}"? Employees assigned to this shift may need reassignment.`)) {
      return;
    }
    try {
      await shiftApi.delete(id);
      showToast('Shift policy deleted successfully', 'success');
      fetchShiftsAndEmployees();
    } catch (err) {
      showToast(err.message || 'Failed to delete shift', 'error');
    }
  };

  const handleAssignShiftToEmployee = async (e) => {
    e.preventDefault();
    if (!selectedEmpId || !assigningShift) return;
    setAssigningLoading(true);
    try {
      const emp = employees.find((e) => String(e.id) === String(selectedEmpId));
      if (!emp) throw new Error('Employee not found');

      await employeeApi.update(emp.id, {
        ...emp,
        shiftId: assigningShift.id,
      });
      showToast(`Assigned "${assigningShift.shiftName}" to ${emp.name}`, 'success');
      setAssigningShift(null);
      setSelectedEmpId('');
      fetchShiftsAndEmployees();
    } catch (err) {
      showToast(err.message || 'Failed to assign shift', 'error');
    } finally {
      setAssigningLoading(false);
    }
  };

  const viewingStaffList = viewingShiftStaff ? getEmployeesForShift(viewingShiftStaff) : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Shift Policies & Working Hours
          </h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Admin console: configure shift start/end times, grace cutoff periods, minimum required work hours, and assign policies to employees.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingShift(null);
            setFormData({
              shiftName: '',
              startTime: '09:00',
              endTime: '18:00',
              gracePeriodMinutes: 15,
              minimumWorkingMinutes: 480,
              overnight: false,
              active: true,
            });
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-bold transition shadow-md hover:scale-105"
          style={{
            background: 'var(--accent-gradient)',
            boxShadow: '0 4px 14px var(--accent-glow)',
          }}
        >
          <Plus className="w-4 h-4" />
          <span>Create Shift Policy</span>
        </button>
      </div>

      {/* Shift Policy Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-3 text-center py-12 text-xs" style={{ color: 'var(--text-muted)' }}>
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
            Loading shift policies and schedules...
          </div>
        ) : shifts.length === 0 ? (
          <div className="col-span-3 text-center py-12 text-xs" style={{ color: 'var(--text-muted)' }}>
            No shift policies configured yet.
          </div>
        ) : (
          shifts.map((s) => {
            const shiftEmps = getEmployeesForShift(s);
            const minHours = Math.floor((s.minimumWorkingMinutes || 480) / 60);
            const minMins = (s.minimumWorkingMinutes || 480) % 60;

            return (
              <div
                key={s.id}
                className="glass-card-interactive rounded-2xl p-5 space-y-4 relative flex flex-col justify-between"
                style={{
                  backgroundColor: 'var(--bg-glass-card)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {/* Header section */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className="p-3 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
                        {s.overnight ? <Moon className="w-5 h-5 text-indigo-400" /> : <Sun className="w-5 h-5" />}
                      </div>
                      <div>
                        <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                          {s.shiftName}
                        </h3>
                        {s.overnight && (
                          <span className="text-[10px] font-mono font-semibold text-indigo-400 block">
                            🌙 Overnight Shift
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openEdit(s)}
                        title="Edit Shift"
                        className="p-1.5 rounded-lg border transition hover:bg-[var(--accent-light)]"
                        style={{
                          backgroundColor: 'var(--input-bg)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      {s.active ? (
                        <button
                          onClick={() => handleToggleActive(s)}
                          title="Deactivate Shift"
                          className="p-1.5 rounded-lg border transition bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border-rose-500/20"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          onClick={() => handleToggleActive(s)}
                          title="Activate Shift"
                          className="p-1.5 rounded-lg border transition bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border-emerald-500/20"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        onClick={() => handleDelete(s.id, s.shiftName)}
                        title="Delete Shift"
                        className="p-1.5 rounded-lg border transition hover:bg-rose-500/20 text-rose-500 border-rose-500/20"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Shift Times Display */}
                  <div className="p-3 rounded-xl border flex items-center justify-between" style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                        Start Time
                      </span>
                      <span className="text-sm font-mono font-bold" style={{ color: 'var(--text-primary)' }}>
                        {s.startTime}
                      </span>
                    </div>
                    <div className="text-center">
                      <span className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                        →
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                        End Time
                      </span>
                      <span className="text-sm font-mono font-bold" style={{ color: 'var(--text-primary)' }}>
                        {s.endTime}
                      </span>
                    </div>
                  </div>

                  {/* Policy Parameters */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl border" style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}>
                      <span className="text-[10px] font-medium block" style={{ color: 'var(--text-muted)' }}>
                        Grace Period
                      </span>
                      <span className="font-bold font-mono text-amber-500">
                        {s.gracePeriodMinutes ?? 15} mins
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl border" style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}>
                      <span className="text-[10px] font-medium block" style={{ color: 'var(--text-muted)' }}>
                        Required Hours
                      </span>
                      <span className="font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
                        {minHours}h {minMins > 0 ? `${minMins}m` : ''}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Staff & Assignment Actions */}
                <div className="pt-3 border-t space-y-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                      <Users className="w-3.5 h-3.5 text-indigo-600" />
                      <span className="font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
                        {shiftEmps.length}
                      </span>
                      <span>Assigned Staff</span>
                    </div>
                    {s.active ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                        ACTIVE
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-500 border border-rose-500/20">
                        INACTIVE
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setViewingShiftStaff(s)}
                      className="flex-1 py-1.5 px-2 rounded-lg border font-semibold text-xs flex items-center justify-center gap-1 transition hover:bg-[var(--accent-light)]"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Staff</span>
                    </button>

                    <button
                      onClick={() => {
                        setAssigningShift(s);
                        setSelectedEmpId('');
                      }}
                      className="flex-1 py-1.5 px-2 rounded-lg font-semibold text-xs text-white flex items-center justify-center gap-1 shadow-sm transition hover:scale-105"
                      style={{
                        background: 'var(--accent-gradient)',
                      }}
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Assign Staff</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* =========================================================================
          VIEW ASSIGNED STAFF MODAL
          ========================================================================= */}
      <Modal
        isOpen={!!viewingShiftStaff}
        onClose={() => setViewingShiftStaff(null)}
        title={`Assigned Employees - ${viewingShiftStaff?.shiftName || ''} (${viewingStaffList.length})`}
      >
        <div className="space-y-4 text-xs">
          <p style={{ color: 'var(--text-secondary)' }}>
            Employees scheduled under <strong>{viewingShiftStaff?.shiftName}</strong> ({viewingShiftStaff?.startTime} – {viewingShiftStaff?.endTime}):
          </p>

          <div
            className="max-h-80 overflow-y-auto divide-y rounded-xl border"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--input-bg)',
            }}
          >
            {viewingStaffList.length === 0 ? (
              <div className="py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                No employees are currently assigned to this shift policy.
              </div>
            ) : (
              viewingStaffList.map((emp) => (
                <div key={emp.id} className="p-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
                      {emp.name}
                    </div>
                    <div className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                      {emp.empCode} • {emp.department || 'General'}
                    </div>
                  </div>
                  <Badge status={emp.status} />
                </div>
              ))
            )}
          </div>

          <div className="flex justify-end pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              onClick={() => setViewingShiftStaff(null)}
              className="px-4 py-2 rounded-xl text-white font-bold"
              style={{
                background: 'var(--accent-gradient)',
              }}
            >
              Close
            </button>
          </div>
        </div>
      </Modal>

      {/* =========================================================================
          ASSIGN SHIFT TO EMPLOYEE MODAL
          ========================================================================= */}
      <Modal
        isOpen={!!assigningShift}
        onClose={() => setAssigningShift(null)}
        title={`Assign Shift: ${assigningShift?.shiftName || ''}`}
      >
        <form onSubmit={handleAssignShiftToEmployee} className="space-y-4 text-xs">
          <div>
            <p className="mb-2" style={{ color: 'var(--text-secondary)' }}>
              Select an employee to assign to the <strong>{assigningShift?.shiftName}</strong> schedule ({assigningShift?.startTime} - {assigningShift?.endTime}, {assigningShift?.gracePeriodMinutes}m grace period):
            </p>
            <label className="block font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
              Select Employee *
            </label>
            <select
              required
              value={selectedEmpId}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl focus:outline-none"
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
            >
              <option value="">-- Choose Employee --</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.empCode}) - Current Shift: {emp.shiftName || 'Day Shift'}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => setAssigningShift(null)}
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
              disabled={assigningLoading || !selectedEmpId}
              className="px-5 py-2 rounded-xl text-white text-xs font-bold shadow-md transition disabled:opacity-50"
              style={{
                background: 'var(--accent-gradient)',
              }}
            >
              {assigningLoading ? 'Assigning...' : 'Confirm Shift Assignment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* =========================================================================
          CREATE / EDIT SHIFT MODAL
          ========================================================================= */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingShift ? 'Edit Shift Policy' : 'Configure New Shift Policy'}
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Shift Policy Name *
            </label>
            <input
              type="text"
              required
              value={formData.shiftName}
              onChange={(e) => setFormData({ ...formData, shiftName: e.target.value })}
              placeholder="e.g. Morning Shift A"
              className="w-full px-3 py-2 rounded-xl focus:outline-none"
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Start Time *
              </label>
              <input
                type="time"
                required
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                className="w-full px-3 py-2 rounded-xl focus:outline-none"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  color: 'var(--input-text)',
                  borderColor: 'var(--input-border)',
                }}
              />
            </div>
            <div>
              <label className="block font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                End Time *
              </label>
              <input
                type="time"
                required
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                className="w-full px-3 py-2 rounded-xl focus:outline-none"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  color: 'var(--input-text)',
                  borderColor: 'var(--input-border)',
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Grace Period (Minutes) *
              </label>
              <input
                type="number"
                min="0"
                max="60"
                required
                value={formData.gracePeriodMinutes}
                onChange={(e) => setFormData({ ...formData, gracePeriodMinutes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl focus:outline-none"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  color: 'var(--input-text)',
                  borderColor: 'var(--input-border)',
                }}
              />
            </div>
            <div>
              <label className="block font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Minimum Working Minutes *
              </label>
              <input
                type="number"
                min="60"
                max="720"
                step="30"
                required
                value={formData.minimumWorkingMinutes}
                onChange={(e) => setFormData({ ...formData, minimumWorkingMinutes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl focus:outline-none"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  color: 'var(--input-text)',
                  borderColor: 'var(--input-border)',
                }}
              />
              <span className="text-[10px] mt-0.5 block" style={{ color: 'var(--text-muted)' }}>
                480 mins = 8 hours full day
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6 pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.overnight}
                onChange={(e) => setFormData({ ...formData, overnight: e.target.checked })}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-0"
              />
              <span style={{ color: 'var(--text-primary)' }}>Overnight Shift (Crosses Midnight)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.active}
                onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-0"
              />
              <span style={{ color: 'var(--text-primary)' }}>Active Policy</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => setShowModal(false)}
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
              disabled={submitting}
              className="px-5 py-2 rounded-xl text-white text-xs font-bold shadow-md transition disabled:opacity-50"
              style={{
                background: 'var(--accent-gradient)',
              }}
            >
              {submitting ? 'Saving...' : editingShift ? 'Update Shift' : 'Create Shift'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ShiftList;
