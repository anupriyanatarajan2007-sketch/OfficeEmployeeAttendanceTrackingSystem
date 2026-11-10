import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  Plus,
  Search,
  RefreshCw,
  Edit2,
  PowerOff,
  CheckCircle2,
  Mail,
  User,
  Lock,
  Phone,
  Building2,
  Clock,
  Scan,
  Eye,
  RotateCw,
  XCircle,
} from 'lucide-react';
import userApi from '../../api/userApi';
import departmentApi from '../../api/departmentApi';
import shiftApi from '../../api/shiftApi';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import FaceEnrollmentModal from '../employees/FaceEnrollmentModal';
import { useNotification } from '../../context/NotificationContext';

export const HrManagement = () => {
  const [hrs, setHrs] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  // Modals state
  const [showModal, setShowModal] = useState(false);
  const [editingHr, setEditingHr] = useState(null);

  // Biometric modal state
  const [biometricTarget, setBiometricTarget] = useState(null);
  const [biometricMode, setBiometricMode] = useState('enroll'); // 'enroll' | 'view'

  // Form state
  const [formData, setFormData] = useState({
    empCode: '',
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    phone: '',
    departmentId: '',
    designation: 'HR Officer',
    shiftId: '',
    password: '',
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const { showToast } = useNotification();

  const fetchHrs = async () => {
    setLoading(true);
    try {
      const res = await userApi.getHrs();
      if (res && res.data) {
        setHrs(res.data);
      }
    } catch (err) {
      console.error('Failed to load HR accounts:', err);
      showToast(err.message || 'Failed to load HR accounts', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadMetadata = async () => {
      try {
        const [dRes, sRes] = await Promise.allSettled([
          departmentApi.getAll(true),
          shiftApi.getAll(true),
        ]);
        if (dRes.status === 'fulfilled' && dRes.value?.data) setDepartments(dRes.value.data);
        if (sRes.status === 'fulfilled' && sRes.value?.data) setShifts(sRes.value.data);
      } catch (err) {
        console.error('Failed to load metadata:', err);
      }
    };
    loadMetadata();
    fetchHrs();
  }, []);

  const resetForm = () => {
    setFormData({
      empCode: '',
      firstName: '',
      lastName: '',
      username: '',
      email: '',
      phone: '',
      departmentId: '',
      designation: 'HR Officer',
      shiftId: '',
      password: '',
    });
    setFormError('');
    setEditingHr(null);
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (hr) => {
    setEditingHr(hr);
    setFormData({
      empCode: hr.empCode || '',
      firstName: hr.firstName || (hr.name ? hr.name.split(' ')[0] : ''),
      lastName: hr.lastName || (hr.name ? hr.name.split(' ').slice(1).join(' ') : ''),
      username: hr.username || '',
      email: hr.email || '',
      phone: hr.phone || '',
      departmentId: hr.departmentId || '',
      designation: hr.designation || 'HR Officer',
      shiftId: hr.shiftId || '',
      password: '',
    });
    setFormError('');
    setShowModal(true);
  };

  const handleSaveHr = async (e) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError('');

    try {
      if (editingHr) {
        await userApi.updateHr(editingHr.id, formData);
        showToast(`HR account ${formData.username} updated successfully`, 'success');
      } else {
        await userApi.createHr(formData);
        showToast(`HR account ${formData.username} created successfully`, 'success');
      }
      setShowModal(false);
      resetForm();
      fetchHrs();
    } catch (err) {
      setFormError(err.message || 'Operation failed');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleActivate = async (hr) => {
    try {
      await userApi.activateHr(hr.id);
      showToast(`HR account ${hr.username} activated`, 'success');
      fetchHrs();
    } catch (err) {
      showToast(err.message || 'Failed to activate HR', 'error');
    }
  };

  const handleDeactivate = async (hr) => {
    if (!window.confirm(`Are you sure you want to deactivate HR officer ${hr.name || hr.username}?`)) {
      return;
    }
    try {
      await userApi.deactivateHr(hr.id);
      showToast(`HR account ${hr.username} deactivated`, 'success');
      fetchHrs();
    } catch (err) {
      showToast(err.message || 'Failed to deactivate HR', 'error');
    }
  };

  const filteredHrs = hrs.filter((hr) => {
    const q = keyword.toLowerCase();
    const matchesKeyword =
      !keyword ||
      (hr.name && hr.name.toLowerCase().includes(q)) ||
      (hr.empCode && hr.empCode.toLowerCase().includes(q)) ||
      (hr.username && hr.username.toLowerCase().includes(q)) ||
      (hr.email && hr.email.toLowerCase().includes(q));

    const matchesStatus =
      !selectedStatus ||
      (selectedStatus === 'ACTIVE' && hr.active) ||
      (selectedStatus === 'INACTIVE' && !hr.active);

    return matchesKeyword && matchesStatus;
  });

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            HR Management
          </h1>
          <p className="text-xs text-slate-500">
            Provision, manage, and configure Human Resources officers with biometric enrollment
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="btn-primary text-xs py-2 px-4 self-start sm:self-auto flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add HR Officer</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-8 relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, employee code, username or email..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-600 transition"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-indigo-600 transition"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
            </select>
          </div>

          <div className="sm:col-span-1 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setKeyword('');
                setSelectedStatus('');
                fetchHrs();
              }}
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition"
              title="Reset Filters"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* HR Accounts Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600">
                <th className="p-3.5 font-bold uppercase tracking-wider text-[11px]">Profile</th>
                <th className="p-3.5 font-bold uppercase tracking-wider text-[11px]">HR ID</th>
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
                    Loading HR accounts...
                  </td>
                </tr>
              ) : filteredHrs.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-xs text-slate-400">
                    No HR accounts found
                  </td>
                </tr>
              ) : (
                filteredHrs.map((hr) => {
                  const isFaceRegistered = !!hr.faceEnrolled;
                  const hrDisplayName = hr.name || `${hr.firstName || ''} ${hr.lastName || ''}`.trim() || hr.username;

                  return (
                    <tr key={hr.id} className="transition hover:bg-slate-50/80">
                      {/* Profile Avatar */}
                      <td className="p-3.5">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-slate-900 to-indigo-700 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                          {hrDisplayName ? hrDisplayName[0].toUpperCase() : 'H'}
                        </div>
                      </td>

                      {/* Employee / HR ID */}
                      <td className="p-3.5 font-mono font-semibold text-slate-700">
                        {hr.empCode || `HR-${hr.id}`}
                      </td>

                      {/* Name & Contact */}
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900">{hrDisplayName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          @{hr.username} • {hr.email}
                        </div>
                      </td>

                      {/* Department */}
                      <td className="p-3.5 text-slate-600">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                          {hr.department || 'Human Resources'}
                        </span>
                      </td>

                      {/* Role */}
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 inline-flex items-center gap-1">
                          <UserCheck className="w-3 h-3 text-indigo-600" />
                          <span>ROLE_HR</span>
                        </span>
                      </td>

                      {/* Status */}
                      <td className="p-3.5">
                        <Badge status={hr.active ? 'ACTIVE' : 'INACTIVE'} />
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
                                  setBiometricTarget(hr);
                                  setBiometricMode('view');
                                }}
                                title="View Enrolled Face"
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 text-indigo-600 transition"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setBiometricTarget(hr);
                                  setBiometricMode('enroll');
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
                                setBiometricTarget(hr);
                                setBiometricMode('enroll');
                              }}
                              title="Register Face"
                              className="px-2 py-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-[10px] inline-flex items-center gap-1 transition"
                            >
                              <Scan className="w-3 h-3" />
                              <span>Register Face</span>
                            </button>
                          )}

                          {/* Edit HR */}
                          <button
                            onClick={() => openEditModal(hr)}
                            title="Edit HR Profile"
                            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 transition"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Toggle Active / Deactivate */}
                          {hr.active ? (
                            <button
                              onClick={() => handleDeactivate(hr)}
                              title="Deactivate HR"
                              className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 transition"
                            >
                              <PowerOff className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleActivate(hr)}
                              title="Activate HR"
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
      </div>

      {/* Biometric Face Modal for HR */}
      {biometricTarget && (
        <FaceEnrollmentModal
          isOpen={!!biometricTarget}
          onClose={() => setBiometricTarget(null)}
          employee={biometricTarget}
          initialMode={biometricMode}
          onEnrolled={() => {
            fetchHrs();
          }}
        />
      )}

      {/* Create / Edit HR Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingHr ? `Edit HR Account: ${editingHr.username}` : 'Add New Human Resources Officer'}
        subtitle="Manage HR credentials, identity, and assigned operational departments"
      >
        <form onSubmit={handleSaveHr} className="space-y-4 text-xs font-sans">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Employee / HR Code *
              </label>
              <input
                type="text"
                required
                value={formData.empCode}
                onChange={(e) => setFormData({ ...formData, empCode: e.target.value })}
                placeholder="e.g. HR001"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Username *
              </label>
              <input
                type="text"
                required
                disabled={!!editingHr}
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder="hr.officer"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-indigo-600 disabled:bg-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                First Name *
              </label>
              <input
                type="text"
                required
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                placeholder="Sarah"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Last Name *
              </label>
              <input
                type="text"
                required
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                placeholder="Jenkins"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Corporate Email *
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="hr@company.com"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+1 555-0199"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Department
              </label>
              <select
                value={formData.departmentId}
                onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              >
                <option value="">Select Department (Default: HR)</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Shift Policy
              </label>
              <select
                value={formData.shiftId}
                onChange={(e) => setFormData({ ...formData, shiftId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              >
                <option value="">Select Shift Policy</option>
                {shifts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shiftName} ({s.startTime} - {s.endTime})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {editingHr ? 'Update Password (leave blank to retain)' : 'Password *'}
            </label>
            <input
              type="password"
              required={!editingHr}
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder={editingHr ? '••••••••' : 'Minimum 6 characters'}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="btn-secondary text-xs py-2 px-3.5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formSubmitting}
              className="btn-primary text-xs py-2 px-4"
            >
              {formSubmitting ? 'Saving...' : editingHr ? 'Update HR Officer' : 'Create HR Officer'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default HrManagement;
