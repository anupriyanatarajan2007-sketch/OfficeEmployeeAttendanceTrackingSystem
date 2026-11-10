import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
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
} from 'lucide-react';
import userApi from '../../api/userApi';
import departmentApi from '../../api/departmentApi';
import shiftApi from '../../api/shiftApi';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import FaceEnrollmentModal from '../employees/FaceEnrollmentModal';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';

export const AdminManagement = () => {
  const [admins, setAdmins] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  // Modals state
  const [showModal, setShowModal] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);

  // Biometric modal state
  const [biometricTarget, setBiometricTarget] = useState(null);
  const [biometricMode, setBiometricMode] = useState('enroll');

  // Form state
  const [formData, setFormData] = useState({
    empCode: '',
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    phone: '',
    departmentId: '',
    designation: 'System Administrator',
    shiftId: '',
    password: '',
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const { showToast } = useNotification();
  const { user: currentUser } = useAuth();

  const fetchAdmins = async () => {
    setLoading(true);
    try {
      const res = await userApi.getAdmins();
      if (res && res.data) {
        setAdmins(res.data);
      }
    } catch (err) {
      console.error('Failed to load admin accounts:', err);
      showToast(err.message || 'Failed to load admins', 'error');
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
    fetchAdmins();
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
      designation: 'System Administrator',
      shiftId: '',
      password: '',
    });
    setFormError('');
    setEditingAdmin(null);
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (admin) => {
    setEditingAdmin(admin);
    setFormData({
      empCode: admin.empCode || '',
      firstName: admin.firstName || (admin.name ? admin.name.split(' ')[0] : ''),
      lastName: admin.lastName || (admin.name ? admin.name.split(' ').slice(1).join(' ') : ''),
      username: admin.username || '',
      email: admin.email || '',
      phone: admin.phone || '',
      departmentId: admin.departmentId || '',
      designation: admin.designation || 'System Administrator',
      shiftId: admin.shiftId || '',
      password: '',
    });
    setFormError('');
    setShowModal(true);
  };

  const handleSaveAdmin = async (e) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError('');

    try {
      if (editingAdmin) {
        await userApi.updateAdmin(editingAdmin.id, formData);
        showToast(`Administrator ${formData.username} updated successfully`, 'success');
      } else {
        await userApi.createAdmin(formData);
        showToast(`Administrator ${formData.username} created successfully`, 'success');
      }
      setShowModal(false);
      resetForm();
      fetchAdmins();
    } catch (err) {
      setFormError(err.message || 'Operation failed');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleActivate = async (admin) => {
    try {
      await userApi.activateAdmin(admin.id);
      showToast(`Admin account ${admin.username} activated`, 'success');
      fetchAdmins();
    } catch (err) {
      showToast(err.message || 'Failed to activate admin', 'error');
    }
  };

  const handleDeactivate = async (admin) => {
    if (admin.username === currentUser?.username) {
      showToast('You cannot deactivate your own active admin account', 'error');
      return;
    }
    if (!window.confirm(`Are you sure you want to revoke admin access for ${admin.name || admin.username}?`)) {
      return;
    }
    try {
      await userApi.deactivateAdmin(admin.id);
      showToast(`Admin account ${admin.username} deactivated`, 'success');
      fetchAdmins();
    } catch (err) {
      showToast(err.message || 'Failed to deactivate admin', 'error');
    }
  };

  const filteredAdmins = admins.filter((admin) => {
    const q = keyword.toLowerCase();
    const matchesKeyword =
      !keyword ||
      (admin.name && admin.name.toLowerCase().includes(q)) ||
      (admin.empCode && admin.empCode.toLowerCase().includes(q)) ||
      (admin.username && admin.username.toLowerCase().includes(q)) ||
      (admin.email && admin.email.toLowerCase().includes(q));

    const matchesStatus =
      !selectedStatus ||
      (selectedStatus === 'ACTIVE' && admin.active) ||
      (selectedStatus === 'INACTIVE' && !admin.active);

    return matchesKeyword && matchesStatus;
  });

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Admin Management
          </h1>
          <p className="text-xs text-slate-500">
            Provision, manage, and configure root administrators with biometric credentials
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="btn-primary text-xs py-2 px-4 self-start sm:self-auto flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add System Admin</span>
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
                fetchAdmins();
              }}
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition"
              title="Reset Filters"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Admin Accounts Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600">
                <th className="p-3.5 font-bold uppercase tracking-wider text-[11px]">Profile</th>
                <th className="p-3.5 font-bold uppercase tracking-wider text-[11px]">Admin ID</th>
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
                    Loading system administrators...
                  </td>
                </tr>
              ) : filteredAdmins.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-xs text-slate-400">
                    No administrators found
                  </td>
                </tr>
              ) : (
                filteredAdmins.map((admin) => {
                  const isFaceRegistered = !!admin.faceEnrolled;
                  const adminDisplayName = admin.name || `${admin.firstName || ''} ${admin.lastName || ''}`.trim() || admin.username;

                  return (
                    <tr key={admin.id} className="transition hover:bg-slate-50/80">
                      {/* Profile Avatar */}
                      <td className="p-3.5">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-slate-900 to-indigo-700 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                          {adminDisplayName ? adminDisplayName[0].toUpperCase() : 'A'}
                        </div>
                      </td>

                      {/* Admin ID */}
                      <td className="p-3.5 font-mono font-semibold text-slate-700">
                        {admin.empCode || `ADM-${admin.id}`}
                      </td>

                      {/* Name & Username */}
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900">{adminDisplayName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          @{admin.username} • {admin.email}
                        </div>
                      </td>

                      {/* Department */}
                      <td className="p-3.5 text-slate-600">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                          {admin.department || 'Executive'}
                        </span>
                      </td>

                      {/* Role */}
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 inline-flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3 text-indigo-600" />
                          <span>ROLE_ADMIN</span>
                        </span>
                      </td>

                      {/* Status */}
                      <td className="p-3.5">
                        <Badge status={admin.active ? 'ACTIVE' : 'INACTIVE'} />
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
                                  setBiometricTarget(admin);
                                  setBiometricMode('view');
                                }}
                                title="View Enrolled Face"
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 text-indigo-600 transition"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setBiometricTarget(admin);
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
                                setBiometricTarget(admin);
                                setBiometricMode('enroll');
                              }}
                              title="Register Face"
                              className="px-2 py-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-[10px] inline-flex items-center gap-1 transition"
                            >
                              <Scan className="w-3 h-3" />
                              <span>Register Face</span>
                            </button>
                          )}

                          {/* Edit Admin */}
                          <button
                            onClick={() => openEditModal(admin)}
                            title="Edit Admin Account"
                            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 transition"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Toggle Active / Deactivate */}
                          {admin.active ? (
                            <button
                              onClick={() => handleDeactivate(admin)}
                              disabled={admin.username === currentUser?.username}
                              title="Deactivate Admin"
                              className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 transition disabled:opacity-40"
                            >
                              <PowerOff className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleActivate(admin)}
                              title="Activate Admin"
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

      {/* Biometric Face Modal for Admin */}
      {biometricTarget && (
        <FaceEnrollmentModal
          isOpen={!!biometricTarget}
          onClose={() => setBiometricTarget(null)}
          employee={biometricTarget}
          initialMode={biometricMode}
          onEnrolled={() => {
            fetchAdmins();
          }}
        />
      )}

      {/* Create / Edit Admin Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingAdmin ? `Edit Admin Account: ${editingAdmin.username}` : 'Add New System Administrator'}
        subtitle="Configure root security credentials and administrative access parameters"
      >
        <form onSubmit={handleSaveAdmin} className="space-y-4 text-xs font-sans">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Admin ID / Employee Code *
              </label>
              <input
                type="text"
                required
                value={formData.empCode}
                onChange={(e) => setFormData({ ...formData, empCode: e.target.value })}
                placeholder="e.g. ADM001"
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
                disabled={!!editingAdmin}
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder="sysadmin"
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
                placeholder="Alex"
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
                placeholder="Morgan"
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
                placeholder="admin@attendflow.com"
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
                placeholder="+1 555-0100"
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
                <option value="">Executive / Operations</option>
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
                <option value="">Default Administration Shift</option>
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
              {editingAdmin ? 'Update Password (leave blank to retain)' : 'Password *'}
            </label>
            <input
              type="password"
              required={!editingAdmin}
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder={editingAdmin ? '••••••••' : 'Minimum 6 characters'}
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
              {formSubmitting ? 'Saving...' : editingAdmin ? 'Update Administrator' : 'Create Administrator'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminManagement;
