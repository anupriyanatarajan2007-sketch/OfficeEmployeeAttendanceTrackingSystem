import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Users,
  Eye,
  Clock,
  Mail,
  ShieldAlert,
} from 'lucide-react';
import departmentApi from '../../api/departmentApi';
import employeeApi from '../../api/employeeApi';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import { useNotification } from '../../context/NotificationContext';

export const DepartmentList = () => {
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  // Create / Edit modal state
  const [showModal, setShowModal] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // View employees in department modal state
  const [viewingDept, setViewingDept] = useState(null);

  const { showToast } = useNotification();

  // =========================
  // FETCH DEPARTMENTS & EMPLOYEES
  // =========================
  const fetchDepartmentsAndEmployees = async () => {
    setLoading(true);
    try {
      const [deptRes, empRes] = await Promise.allSettled([
        departmentApi.getAll(false),
        employeeApi.getAll({ size: 200 }),
      ]);

      if (deptRes.status === 'fulfilled' && deptRes.value?.data) {
        setDepartments(deptRes.value.data);
      }
      if (empRes.status === 'fulfilled' && empRes.value?.data?.content) {
        setEmployees(empRes.value.data.content);
      }
    } catch (err) {
      console.error('Failed to load departments or employees:', err);
      showToast('Failed to load departments', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartmentsAndEmployees();
  }, []);

  // Helper: Get employees belonging to a department
  const getEmployeesForDepartment = (dept) => {
    if (!dept) return [];
    return employees.filter(
      (e) =>
        (e.departmentId && Number(e.departmentId) === Number(dept.id)) ||
        (e.department && e.department.toLowerCase() === dept.departmentName.toLowerCase())
    );
  };

  // =========================
  // CREATE / UPDATE
  // =========================
  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (editingDept) {
        await departmentApi.update(editingDept.id, {
          departmentName: name,
          description,
        });
        showToast('Department updated successfully', 'success');
      } else {
        await departmentApi.create({
          departmentName: name,
          description,
        });
        showToast('Department created successfully', 'success');
      }

      setShowModal(false);
      setEditingDept(null);
      setName('');
      setDescription('');
      fetchDepartmentsAndEmployees();
    } catch (err) {
      showToast(err.message || 'Failed to save department', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // =========================
  // OPEN EDIT
  // =========================
  const openEdit = (dept) => {
    setEditingDept(dept);
    setName(dept.departmentName);
    setDescription(dept.description || '');
    setShowModal(true);
  };

  // =========================
  // ACTIVATE DEPARTMENT
  // =========================
  const handleActivate = async (id, deptName) => {
    if (!window.confirm(`Are you sure you want to activate department "${deptName}"?`)) {
      return;
    }
    try {
      await departmentApi.activate(id);
      showToast(`${deptName} activated successfully`, 'success');
      fetchDepartmentsAndEmployees();
    } catch (err) {
      showToast(err.message || 'Failed to activate department', 'error');
    }
  };

  // =========================
  // DEACTIVATE DEPARTMENT
  // =========================
  const handleDeactivate = async (id, deptName) => {
    if (!window.confirm(`Are you sure you want to deactivate department "${deptName}"?`)) {
      return;
    }
    try {
      await departmentApi.deactivate(id);
      showToast(`${deptName} deactivated successfully`, 'info');
      fetchDepartmentsAndEmployees();
    } catch (err) {
      showToast(err.message || 'Failed to deactivate department', 'error');
    }
  };

  // =========================
  // DELETE DEPARTMENT (WITH SAFETY CHECK)
  // =========================
  const handleDelete = async (dept) => {
    const deptEmployees = getEmployeesForDepartment(dept);
    if (deptEmployees.length > 0) {
      if (
        !window.confirm(
          `Warning: Department "${dept.departmentName}" currently has ${deptEmployees.length} assigned employee(s). Are you sure you want to proceed with deletion?`
        )
      ) {
        return;
      }
    } else {
      if (!window.confirm(`Delete department "${dept.departmentName}"?`)) {
        return;
      }
    }

    try {
      await departmentApi.delete(dept.id);
      showToast('Department deleted successfully', 'info');
      fetchDepartmentsAndEmployees();
    } catch (err) {
      showToast(err.message || 'Failed to delete department', 'error');
    }
  };

  const viewingDeptEmployees = viewingDept ? getEmployeesForDepartment(viewingDept) : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Departments & Organizational Units
          </h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Configure corporate departments, view workforce distribution, and inspect employees assigned per unit.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingDept(null);
            setName('');
            setDescription('');
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-bold transition shadow-md hover:scale-105"
          style={{
            background: 'var(--accent-gradient)',
            boxShadow: '0 4px 14px var(--accent-glow)',
          }}
        >
          <Plus className="w-4 h-4" />
          <span>Add Department</span>
        </button>
      </div>

      {/* Department Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-3 text-center py-12 text-xs" style={{ color: 'var(--text-muted)' }}>
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
            Loading departments and staffing counts...
          </div>
        ) : departments.length === 0 ? (
          <div className="col-span-3 text-center py-12 text-xs" style={{ color: 'var(--text-muted)' }}>
            No departments configured yet. Click "Add Department" to establish the first operational unit.
          </div>
        ) : (
          departments.map((dept) => {
            const deptEmps = getEmployeesForDepartment(dept);
            return (
              <div
                key={dept.id}
                className="glass-card-interactive rounded-2xl p-5 space-y-4 relative flex flex-col justify-between"
                style={{
                  backgroundColor: 'var(--bg-glass-card)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {/* Top Section */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                      <Building2 className="w-5 h-5" />
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openEdit(dept)}
                        title="Edit Department"
                        className="p-1.5 rounded-lg border transition hover:bg-[var(--accent-light)]"
                        style={{
                          backgroundColor: 'var(--input-bg)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      {dept.active ? (
                        <button
                          onClick={() => handleDeactivate(dept.id, dept.departmentName)}
                          title="Deactivate Department"
                          className="p-1.5 rounded-lg border transition bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border-rose-500/20"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          onClick={() => handleActivate(dept.id, dept.departmentName)}
                          title="Activate Department"
                          className="p-1.5 rounded-lg border transition bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border-emerald-500/20"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        onClick={() => handleDelete(dept)}
                        title="Delete Department"
                        className="p-1.5 rounded-lg border transition hover:bg-rose-500/20 text-rose-500 border-rose-500/20"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                        {dept.departmentName}
                      </h3>
                      {dept.active ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                          ACTIVE
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-500 border border-rose-500/20">
                          INACTIVE
                        </span>
                      )}
                    </div>
                    <p className="text-xs mt-1 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                      {dept.description || 'No description provided for this department unit.'}
                    </p>
                  </div>
                </div>

                {/* Bottom Stats & Employee Action */}
                <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="flex items-center gap-1.5 font-medium text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <Users className="w-4 h-4 text-indigo-600" />
                    <span className="font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
                      {deptEmps.length}
                    </span>
                    <span>{deptEmps.length === 1 ? 'Employee' : 'Employees'}</span>
                  </div>

                  <button
                    onClick={() => setViewingDept(dept)}
                    className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border transition hover:bg-[var(--accent-light)]"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--accent-color)',
                    }}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Staff ({deptEmps.length})</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* =========================================================================
          VIEW EMPLOYEES IN DEPARTMENT MODAL
          ========================================================================= */}
      <Modal
        isOpen={!!viewingDept}
        onClose={() => setViewingDept(null)}
        title={`Staff Roster - ${viewingDept?.departmentName || ''} (${viewingDeptEmployees.length})`}
      >
        <div className="space-y-4 text-xs">
          <p style={{ color: 'var(--text-secondary)' }}>
            List of all employees currently assigned to the <strong>{viewingDept?.departmentName}</strong> department:
          </p>

          <div
            className="max-h-80 overflow-y-auto divide-y rounded-xl border"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--input-bg)',
            }}
          >
            {viewingDeptEmployees.length === 0 ? (
              <div className="py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                No employees are currently assigned to this department.
              </div>
            ) : (
              viewingDeptEmployees.map((emp) => (
                <div key={emp.id} className="p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs border"
                      style={{
                        backgroundColor: 'var(--accent-light)',
                        color: 'var(--accent-color)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      {emp.name ? emp.name[0] : 'E'}
                    </div>
                    <div>
                      <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
                        {emp.name}
                      </div>
                      <div className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                        {emp.empCode} • {emp.designation || 'Staff'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right hidden sm:block">
                      <div className="flex items-center gap-1 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        <Clock className="w-3 h-3 text-indigo-600" />
                        <span>{emp.shiftName || 'Day Shift'}</span>
                      </div>
                    </div>
                    <Badge status={emp.status} />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="flex justify-end pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              onClick={() => setViewingDept(null)}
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
          CREATE / EDIT MODAL
          ========================================================================= */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingDept ? 'Edit Department' : 'Create Department'}
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Department Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Operations & Logistics"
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
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Operational responsibilities, scope, and objectives of this department..."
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
              {submitting ? 'Saving...' : editingDept ? 'Update Department' : 'Create Department'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default DepartmentList;