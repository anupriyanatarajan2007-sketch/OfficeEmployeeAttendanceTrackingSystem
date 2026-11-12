import React, { useState, useEffect } from 'react';
import {
  User,
  Plus,
  Search,
  Scan,
  Edit2,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Eye,
  Mail,
  Phone,
  Building2,
  Clock,
  UserCheck,
  RotateCw,
} from 'lucide-react';
import employeeApi from '../../api/employeeApi';
import departmentApi from '../../api/departmentApi';
import shiftApi from '../../api/shiftApi';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import FaceEnrollmentModal from './FaceEnrollmentModal';
import { useNotification } from '../../context/NotificationContext';

// Resolve a display name safely regardless of which fields the API returns
const getDisplayName = (emp) => {
  if (!emp) return '';
  return (
    emp.name ||
    `${emp.firstName || ''} ${emp.lastName || ''}`.trim() ||
    emp.username ||
    ''
  );
};

const EMPTY_FORM = {
  empCode: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  designation: '',
  departmentId: '',
  shiftId: '',
  username: '',
  password: '',
  joiningDate: '',
  dateOfBirth: '',
  gender: '',
  address: '',
};

export const EmployeeList = () => {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [enrollingEmp, setEnrollingEmp] = useState(null);
  const [enrollMode, setEnrollMode] = useState('enroll');
  const [editingEmp, setEditingEmp] = useState(null);
  const [viewingEmp, setViewingEmp] = useState(null);

  // Form state
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const { showToast } = useNotification();

  // Accepts optional filter overrides so Reset can fetch with cleared filters
  // immediately, without waiting for state updates to flush.
  const fetchEmployees = async (
    pageNum = 0,
    filters = { keyword, department: selectedDept, status: selectedStatus }
  ) => {
    setLoading(true);
    try {
      const res = await employeeApi.getAll({
        page: pageNum,
        size: 10,
        keyword: filters.keyword || undefined,
        department: filters.department || undefined,
        status: filters.status || undefined,
      });
      if (res && res.data) {
        setEmployees(res.data.content || []);
        setTotalPages(res.data.totalPages || 1);
        setPage(pageNum);
      }
    } catch (err) {
      console.error('Failed to load employees:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadMetadata = async () => {
      try {
        const [dRes, sRes] = await Promise.all([
          departmentApi.getAll(true),
          shiftApi.getAll(true),
        ]);
        if (dRes && dRes.data) setDepartments(dRes.data);
        if (sRes && sRes.data) setShifts(sRes.data);
      } catch (err) {
        console.error('Failed to load departments/shifts:', err);
      }
    };
    loadMetadata();
    fetchEmployees(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchEmployees(0);
  };

  const handleResetFilters = () => {
    setKeyword('');
    setSelectedDept('');
    setSelectedStatus('');
    fetchEmployees(0, { keyword: '', department: '', status: '' });
  };

  const resetForm = () => setFormData(EMPTY_FORM);

  const handleSaveEmployee = async (e) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError('');

    try {
      const payload = {
        ...formData,
        departmentId: formData.departmentId ? Number(formData.departmentId) : undefined,
        shiftId: formData.shiftId ? Number(formData.shiftId) : undefined,
      };

      if (editingEmp) {
        await employeeApi.update(editingEmp.id, payload);
        showToast('Employee updated successfully', 'success');
      } else {
        await employeeApi.create(payload);
        showToast('New employee onboarded successfully', 'success');
      }

      setShowAddModal(false);
      setEditingEmp(null);
      resetForm();
      fetchEmployees(page);
    } catch (err) {
      setFormError(err.message || 'Failed to save employee');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleActivate = async (id, name) => {
    if (!window.confirm(`Are you sure you want to activate ${name}?`)) return;

    try {
      await employeeApi.activate(id);
      showToast(`${name} activated`, 'success');
      fetchEmployees(page);
      if (viewingEmp && viewingEmp.id === id) {
        setViewingEmp({ ...viewingEmp, status: 'ACTIVE' });
      }
    } catch (err) {
      showToast(err.message || 'Failed to activate employee', 'error');
    }
  };

  const handleDeactivate = async (id, name) => {
    if (!window.confirm(`Are you sure you want to deactivate ${name}?`)) return;
    try {
      await employeeApi.delete(id);
      showToast(`${name} deactivated`, 'info');
      fetchEmployees(page);
      if (viewingEmp && viewingEmp.id === id) {
        setViewingEmp({ ...viewingEmp, status: 'INACTIVE' });
      }
    } catch (err) {
      showToast(err.message || 'Failed to deactivate employee', 'error');
    }
  };

  const openEditModal = (emp) => {
    setEditingEmp(emp);
    setFormData({
      empCode: emp.empCode || '',
      firstName: emp.firstName || emp.name?.split(' ')[0] || '',
      lastName: emp.lastName || emp.name?.split(' ')[1] || '',
      email: emp.email || '',
      phone: emp.phone || '',
      designation: emp.designation || '',
      departmentId: emp.departmentId || '',
      shiftId: emp.shiftId || '',
      username: emp.username || emp.empCode || '',
      password: '',
      joiningDate: emp.joiningDate || '',
      dateOfBirth: emp.dateOfBirth || '',
      gender: emp.gender || '',
      address: emp.address || '',
    });
    setShowAddModal(true);
  };

  const openViewDetails = (emp) => {
    setViewingEmp(emp);
  };

  const viewingName = getDisplayName(viewingEmp);
  const editingName = getDisplayName(editingEmp);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Employee Directory & Workforce Management
          </h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Admin console: manage staff profiles, assign departments & shifts, monitor biometric enrollment, and toggle account activations.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingEmp(null);
            resetForm();
            setShowAddModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-bold shadow-md transition hover:scale-105"
          style={{
            background: 'var(--accent-gradient)',
            boxShadow: '0 4px 14px var(--accent-glow)',
          }}
        >
          <Plus className="w-4 h-4" />
          <span>Add New Employee</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div
        className="glass-panel rounded-2xl p-4 border"
        style={{
          backgroundColor: 'var(--bg-glass)',
          borderColor: 'var(--border-color)',
        }}
      >
        <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-2.5" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search by name, code, designation..."
              className="w-full pl-10 pr-3 py-2 rounded-xl text-xs focus:outline-none"
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
            />
          </div>

          <div>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs focus:outline-none"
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
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs focus:outline-none"
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="w-full py-2 rounded-xl text-white text-xs font-bold transition shadow-sm"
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

      {/* Employee Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600">
                <th className="p-3.5 font-bold uppercase tracking-wider text-[11px]">Profile</th>
                <th className="p-3.5 font-bold uppercase tracking-wider text-[11px]">Employee ID</th>
                <th className="p-3.5 font-bold uppercase tracking-wider text-[11px]">Name</th>
                <th className="p-3.5 font-bold uppercase tracking-wider text-[11px]">Department</th>
                <th className="p-3.5 font-bold uppercase tracking-wider text-[11px]">Role</th>
                <th className="p-3.5 font-bold uppercase tracking-wider text-[11px]">Status</th>
                <th className="p-3.5 font-bold uppercase tracking-wider text-[11px]">Face Enrollment</th>
                <th className="p-3.5 font-bold uppercase tracking-wider text-[11px] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-xs text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    Loading employee directory...
                  </td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-xs text-slate-400">
                    No employees found matching criteria
                  </td>
                </tr>
              ) : (
                employees.map((emp) => {
                  const isFaceRegistered = !!emp.faceEnrolled;
                  const empDisplayName = getDisplayName(emp);

                  return (
                    <tr key={emp.id} className="transition hover:bg-slate-50/80">
                      {/* Profile Avatar */}
                      <td className="p-3.5">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-slate-900 to-indigo-700 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                          {empDisplayName ? empDisplayName[0].toUpperCase() : 'E'}
                        </div>
                      </td>

                      {/* Employee ID */}
                      <td className="p-3.5 font-mono font-semibold text-slate-700">
                        {emp.empCode || `EMP-${emp.id}`}
                      </td>

                      {/* Name & Contact */}
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900">{empDisplayName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{emp.email}</div>
                      </td>

                      {/* Department */}
                      <td className="p-3.5 text-slate-600">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                          {emp.department || 'Unassigned'}
                        </span>
                      </td>

                      {/* Role */}
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 inline-flex items-center gap-1">
                          <UserCheck className="w-3 h-3 text-indigo-600" />
                          <span>{emp.role || 'ROLE_EMPLOYEE'}</span>
                        </span>
                      </td>

                      {/* Status */}
                      <td className="p-3.5">
                        <Badge status={emp.status} />
                      </td>

                      {/* Face Enrollment */}
                      <td className="p-3.5">
                        {isFaceRegistered ? (
                          <Badge status="FACE_REGISTERED" text="Face Registered" />
                        ) : (
                          <Badge status="FACE_NOT_REGISTERED" text="Face Not Registered" />
                        )}
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Face Biometric Actions */}
                          {isFaceRegistered ? (
                            <>
                              <button
                                onClick={() => {
                                  setEnrollingEmp(emp);
                                  setEnrollMode('view');
                                }}
                                title="View Enrolled Face"
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 text-indigo-600 transition"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setEnrollingEmp(emp);
                                  setEnrollMode('enroll');
                                }}
                                title="Re-register Face"
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 text-indigo-600 transition"
                              >
                                <RotateCw className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => {
                                setEnrollingEmp(emp);
                                setEnrollMode('enroll');
                              }}
                              title="Register Face"
                              className="px-2 py-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-[10px] inline-flex items-center gap-1 transition"
                            >
                              <Scan className="w-3 h-3" />
                              <span>Register Face</span>
                            </button>
                          )}

                          {/* View Profile */}
                          <button
                            onClick={() => openViewDetails(emp)}
                            title="View Employee Details"
                            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 transition"
                          >
                            <User className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit Employee */}
                          <button
                            onClick={() => openEditModal(emp)}
                            title="Edit Details"
                            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 transition"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Activate / Deactivate Toggle */}
                          {emp.status === 'ACTIVE' ? (
                            <button
                              onClick={() => handleDeactivate(emp.id, empDisplayName)}
                              title="Deactivate Employee"
                              className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 transition"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleActivate(emp.id, empDisplayName)}
                              title="Activate Employee"
                              className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 transition"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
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
            <span>
              Page {page + 1} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={page === 0}
                onClick={() => fetchEmployees(page - 1)}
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
                onClick={() => fetchEmployees(page + 1)}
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
          VIEW EMPLOYEE DETAILS MODAL (Admin Profile View)
          ========================================================================= */}
      <Modal
        isOpen={!!viewingEmp}
        onClose={() => setViewingEmp(null)}
        title={`Employee Profile - ${viewingName}`}
      >
        {viewingEmp && (
          <div className="space-y-5 text-xs">
            {/* Header info */}
            <div
              className="flex items-center gap-4 p-4 rounded-2xl border"
              style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}
            >
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center font-extrabold text-xl shadow-md border"
                style={{
                  backgroundColor: 'var(--accent-light)',
                  color: 'var(--accent-color)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {viewingName ? viewingName[0].toUpperCase() : 'E'}
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                    {viewingName}
                  </h3>
                  <Badge status={viewingEmp.status} />
                </div>
                <p className="font-mono text-xs text-indigo-600 font-semibold">{viewingEmp.empCode}</p>
                <p style={{ color: 'var(--text-muted)' }}>{viewingEmp.designation || 'Staff'}</p>
              </div>
            </div>

            {/* Profile Field Grid */}
            <div className="grid grid-cols-2 gap-3.5">
              <div
                className="p-3 rounded-xl border space-y-1"
                style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                  Email Address
                </span>
                <div className="flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                  <Mail className="w-3.5 h-3.5 text-indigo-600" />
                  <span className="font-medium truncate">{viewingEmp.email || 'N/A'}</span>
                </div>
              </div>

              <div
                className="p-3 rounded-xl border space-y-1"
                style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                  Phone Number
                </span>
                <div className="flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                  <Phone className="w-3.5 h-3.5 text-indigo-600" />
                  <span className="font-medium font-mono">{viewingEmp.phone || 'N/A'}</span>
                </div>
              </div>

              <div
                className="p-3 rounded-xl border space-y-1"
                style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                  Department
                </span>
                <div className="flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                  <Building2 className="w-3.5 h-3.5 text-purple-400" />
                  <span className="font-semibold">{viewingEmp.department || 'General'}</span>
                </div>
              </div>

              <div
                className="p-3 rounded-xl border space-y-1"
                style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                  Assigned Shift
                </span>
                <div className="flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                  <span className="font-semibold">{viewingEmp.shiftName || 'General Day Shift'}</span>
                </div>
              </div>

              <div
                className="p-3 rounded-xl border space-y-1"
                style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                  Face Biometric Status
                </span>
                <div className="flex items-center gap-1.5">
                  <Scan className="w-3.5 h-3.5 text-indigo-600" />
                  {viewingEmp.faceEnrolled ? (
                    <span className="text-emerald-500 font-bold">Biometrics Enrolled</span>
                  ) : (
                    <span className="text-amber-500 font-bold">Not Enrolled</span>
                  )}
                </div>
              </div>

              <div
                className="p-3 rounded-xl border space-y-1"
                style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)' }}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                  User Account Username
                </span>
                <div className="flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                  <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                  <span className="font-mono font-medium">{viewingEmp.username || viewingEmp.empCode}</span>
                </div>
              </div>
            </div>

            {/* Quick Profile Actions inside Modal */}
            <div className="flex justify-between items-center pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const emp = viewingEmp;
                    setViewingEmp(null);
                    setEnrollingEmp(emp);
                    setEnrollMode('enroll');
                  }}
                  className="px-3 py-1.5 rounded-xl border font-semibold flex items-center gap-1.5 transition hover:bg-[var(--accent-light)]"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--accent-color)',
                  }}
                >
                  <Scan className="w-3.5 h-3.5" />
                  <span>{viewingEmp.faceEnrolled ? 'Re-enroll Face' : 'Enroll Face'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const emp = viewingEmp;
                    setViewingEmp(null);
                    openEditModal(emp);
                  }}
                  className="px-3 py-1.5 rounded-xl border font-semibold flex items-center gap-1.5 transition hover:bg-[var(--accent-light)]"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setViewingEmp(null)}
                className="px-4 py-1.5 rounded-xl text-white font-bold"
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

      {/* =========================================================================
          ADD / EDIT EMPLOYEE MODAL
          ========================================================================= */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title={editingEmp ? `Edit Employee - ${editingName}` : 'Onboard New Employee'}
      >
        <form onSubmit={handleSaveEmployee} className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 font-medium">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Employee Code *
              </label>
              <input
                type="text"
                required
                disabled={!!editingEmp}
                value={formData.empCode}
                onChange={(e) => setFormData({ ...formData, empCode: e.target.value })}
                placeholder="EMP002"
                className="w-full px-3 py-2 rounded-xl font-mono focus:outline-none"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  color: 'var(--input-text)',
                  borderColor: 'var(--input-border)',
                }}
              />
            </div>
            <div>
              <label className="block font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Email Address *
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="name@company.com"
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
                First Name *
              </label>
              <input
                type="text"
                required
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                placeholder="Jane"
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
                Last Name
              </label>
              <input
                type="text"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                placeholder="Doe"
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
                Assign Department
              </label>
              <select
                value={formData.departmentId}
                onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl focus:outline-none"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  color: 'var(--input-text)',
                  borderColor: 'var(--input-border)',
                }}
              >
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.departmentName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Assign Shift Policy
              </label>
              <select
                value={formData.shiftId}
                onChange={(e) => setFormData({ ...formData, shiftId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl focus:outline-none"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  color: 'var(--input-text)',
                  borderColor: 'var(--input-border)',
                }}
              >
                <option value="">Select Shift</option>
                {shifts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shiftName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Designation
              </label>
              <input
                type="text"
                value={formData.designation}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                placeholder="Software Engineer"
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
                Phone
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+1 555-0199"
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
                Joining Date
              </label>
              <input
                type="date"
                value={formData.joiningDate || ''}
                onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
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
                Date of Birth
              </label>
              <input
                type="date"
                value={formData.dateOfBirth || ''}
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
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
                Gender
              </label>
              <select
                value={formData.gender || ''}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-3 py-2 rounded-xl focus:outline-none"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  color: 'var(--input-text)',
                  borderColor: 'var(--input-border)',
                }}
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Address
              </label>
              <input
                type="text"
                value={formData.address || ''}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="123 Office Street, Suite 400"
                className="w-full px-3 py-2 rounded-xl focus:outline-none"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  color: 'var(--input-text)',
                  borderColor: 'var(--input-border)',
                }}
              />
            </div>
          </div>

          {!editingEmp && (
            <div className="grid grid-cols-2 gap-3 pt-1 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <div>
                <label className="block font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  User Account Username
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="Defaults to employee code if blank"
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
                  Password *
                </label>
                <input
                  type="password"
                  required={!editingEmp}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="Enter secure password"
                  className="w-full px-3 py-2 rounded-xl focus:outline-none"
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    color: 'var(--input-text)',
                    borderColor: 'var(--input-border)',
                  }}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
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
              disabled={formSubmitting}
              className="px-5 py-2 rounded-xl text-white text-xs font-bold shadow-md transition disabled:opacity-50"
              style={{
                background: 'var(--accent-gradient)',
              }}
            >
              {formSubmitting ? 'Saving...' : editingEmp ? 'Update Employee' : 'Onboard Employee'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Face Biometric Enrollment Modal */}
      {enrollingEmp && (
        <FaceEnrollmentModal
          isOpen={!!enrollingEmp}
          employee={enrollingEmp}
          initialMode={enrollMode}
          onClose={() => setEnrollingEmp(null)}
          onEnrolled={() => {
            fetchEmployees(page);
            setEnrollingEmp(null);
          }}
        />
      )}
    </div>
  );
};

export default EmployeeList;