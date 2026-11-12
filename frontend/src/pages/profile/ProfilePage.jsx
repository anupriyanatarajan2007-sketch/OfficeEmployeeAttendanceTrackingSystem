import React, { useState, useEffect } from 'react';
import {
  User,
  Mail,
  Phone,
  Building2,
  Clock,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  Scan,
  RefreshCw,
  Send,
  FileEdit,
  AlertCircle,
  Clock3,
  XCircle,
  ChevronRight,
  Sparkles,
  Camera,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import employeeApi from '../../api/employeeApi';
import profileApi from '../../api/profileApi';
import departmentApi from '../../api/departmentApi';
import shiftApi from '../../api/shiftApi';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import FaceEnrollmentModal from '../employees/FaceEnrollmentModal';
import { useNotification } from '../../context/NotificationContext';

export const ProfilePage = () => {
  const { user: authUser, isAdmin, isHr } = useAuth();
  const [profile, setProfile] = useState(null);
  const [requests, setRequests] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFaceModal, setShowFaceModal] = useState(false);

  // Request modal state
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requestForm, setRequestForm] = useState({
    fieldName: 'Department',
    currentValue: '',
    requestedValue: '',
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const { showToast } = useNotification();

  const loadProfileData = async () => {
    setLoading(true);
    try {
      const [empRes, reqRes] = await Promise.allSettled([
        employeeApi.getMyProfile(),
        profileApi.getMyRequests(),
      ]);

      if (empRes.status === 'fulfilled') {
        const empData = empRes.value?.data?.data || empRes.value?.data || empRes.value;
        if (empData && (empData.id || empData.empCode || empData.name)) {
          setProfile(empData);
        }
      }
      if (reqRes.status === 'fulfilled') {
        const reqData = reqRes.value?.data?.data || reqRes.value?.data || reqRes.value;
        if (Array.isArray(reqData)) {
          setRequests(reqData);
        }
      }
    } catch (err) {
      console.error('Failed to load profile data:', err);
      showToast('Failed to load profile information', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const isPrivileged = authUser?.role === 'ROLE_ADMIN' || authUser?.role === 'ADMIN' ||
                         authUser?.role === 'ROLE_HR' || authUser?.role === 'HR';

    if (isPrivileged) {
      const loadMetadata = async () => {
        try {
          const [dRes, sRes] = await Promise.allSettled([
            departmentApi.getAll(true),
            shiftApi.getAll(true),
          ]);
          if (dRes.status === 'fulfilled' && dRes.value?.data) setDepartments(dRes.value.data);
          if (sRes.status === 'fulfilled' && sRes.value?.data) setShifts(sRes.value.data);
        } catch (err) {
          console.error('Failed to load departments/shifts:', err);
        }
      };
      loadMetadata();
    }
    loadProfileData();
  }, [authUser]);

  const openRequestModal = (field = 'Department') => {
    let currentVal = '';
    if (field === 'Department') currentVal = profile?.department || '';
    else if (field === 'Designation') currentVal = profile?.designation || '';
    else if (field === 'Phone') currentVal = profile?.phone || '';
    else if (field === 'Email') currentVal = profile?.email || authUser?.email || '';
    else if (field === 'Shift') currentVal = profile?.shift?.shiftName || 'General Shift';
    else if (field === 'First Name') currentVal = profile?.firstName || profile?.name?.split(' ')[0] || '';
    else if (field === 'Last Name') currentVal = profile?.lastName || profile?.name?.split(' ').slice(1).join(' ') || '';

    setRequestForm({
      fieldName: field,
      currentValue: currentVal,
      requestedValue: '',
      reason: '',
    });
    setFormError('');
    setShowRequestModal(true);
  };

  const handleFieldChange = (newField) => {
    let currentVal = '';
    if (newField === 'Department') currentVal = profile?.department || '';
    else if (newField === 'Designation') currentVal = profile?.designation || '';
    else if (newField === 'Phone') currentVal = profile?.phone || '';
    else if (newField === 'Email') currentVal = profile?.email || authUser?.email || '';
    else if (newField === 'Shift') currentVal = profile?.shift?.shiftName || 'General Shift';
    else if (newField === 'First Name') currentVal = profile?.firstName || profile?.name?.split(' ')[0] || '';
    else if (newField === 'Last Name') currentVal = profile?.lastName || profile?.name?.split(' ').slice(1).join(' ') || '';

    setRequestForm({
      ...requestForm,
      fieldName: newField,
      currentValue: currentVal,
      requestedValue: '',
    });
  };

  const handleProfileChangeSubmit = async (e) => {
    e.preventDefault();
    if (!requestForm.requestedValue.trim()) {
      setFormError('Please provide the new requested value.');
      return;
    }
    if (!requestForm.reason.trim()) {
      setFormError('Please provide a reason for this change request.');
      return;
    }

    setSubmitting(true);
    setFormError('');

    try {
      await profileApi.apply({
        fieldName: requestForm.fieldName,
        currentValue: requestForm.currentValue,
        requestedValue: requestForm.requestedValue.trim(),
        reason: requestForm.reason.trim(),
      });

      const reviewerTarget = isHr ? 'System Administrator' : 'Human Resources';
      showToast(`Profile change request submitted to ${reviewerTarget} for approval`, 'success');
      setShowRequestModal(false);
      loadProfileData();
    } catch (err) {
      setFormError(err.message || 'Failed to submit profile change request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Employee Profile
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            View master personnel details, biometric credentials, and track official profile change requests.
          </p>
        </div>

        <button
          onClick={() => openRequestModal('Department')}
          className="btn-primary flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-semibold shadow-sm transition"
        >
          <FileEdit className="w-4 h-4" />
          <span>Request Profile Change</span>
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
          Loading employee profile...
        </div>
      ) : (
        <>
          {/* Profile Overview Card */}
          <div className="bg-white rounded-2xl p-6 md:p-8 border border-slate-200/80 shadow-xs">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pb-6 border-b border-slate-100">
              <div className="flex items-center gap-5">
                <div className="w-20 h-20 rounded-2xl bg-indigo-50 border-2 border-indigo-100 flex items-center justify-center font-black text-2xl text-indigo-700 shadow-xs flex-shrink-0">
                  {profile?.name ? profile.name[0].toUpperCase() : authUser?.username ? authUser.username[0].toUpperCase() : 'U'}
                </div>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-xl font-extrabold text-slate-900">
                      {profile?.name || authUser?.employeeName || authUser?.username}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100 uppercase tracking-wider">
                      {isAdmin ? 'ROLE_ADMIN' : isHr ? 'ROLE_HR' : 'ROLE_EMPLOYEE'}
                    </span>
                  </div>

                  <p className="text-xs font-mono text-slate-500">
                    ID: {profile?.empCode || 'N/A'} • @{authUser?.username}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-indigo-600" />
                      {profile?.email || authUser?.email}
                    </span>
                    {profile?.phone && (
                      <span className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-indigo-600" />
                        {profile.phone}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Status Badges */}
              <div className="flex flex-wrap sm:flex-col items-start sm:items-end gap-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400 font-medium">Account:</span>
                  <Badge status={profile?.status || 'ACTIVE'} />
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400 font-medium">Biometrics:</span>
                  <Badge status={profile?.faceEnrolled ? 'FACE_REGISTERED' : 'FACE_NOT_REGISTERED'} />
                </div>
              </div>
            </div>

            {/* Profile Detail Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-6 text-xs">
              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-2 mb-1.5 text-slate-500">
                  <Building2 className="w-4 h-4 text-indigo-600" />
                  <span className="font-semibold uppercase text-[10px] tracking-wider">Department</span>
                </div>
                <p className="text-sm font-bold text-slate-900">
                  {profile?.department || 'Not Assigned'}
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-2 mb-1.5 text-slate-500">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  <span className="font-semibold uppercase text-[10px] tracking-wider">Designation</span>
                </div>
                <p className="text-sm font-bold text-slate-900">
                  {profile?.designation || (isAdmin ? 'System Administrator' : isHr ? 'HR Officer' : 'Employee')}
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-2 mb-1.5 text-slate-500">
                  <Clock className="w-4 h-4 text-indigo-600" />
                  <span className="font-semibold uppercase text-[10px] tracking-wider">Shift Policy</span>
                </div>
                <p className="text-sm font-bold text-slate-900">
                  {profile?.shift?.shiftName || 'General Day Shift'}
                </p>
                {profile?.shift && (
                  <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                    {profile.shift.startTime} - {profile.shift.endTime}
                  </p>
                )}
              </div>

              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-2 mb-1.5 text-slate-500">
                  <Calendar className="w-4 h-4 text-indigo-600" />
                  <span className="font-semibold uppercase text-[10px] tracking-wider">Joining Date</span>
                </div>
                <p className="text-sm font-bold text-slate-900">
                  {profile?.joiningDate || 'Standard Employment Record'}
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-2 mb-1.5 text-slate-500">
                  <User className="w-4 h-4 text-indigo-600" />
                  <span className="font-semibold uppercase text-[10px] tracking-wider">Employee ID / Code</span>
                </div>
                <p className="text-sm font-bold font-mono text-slate-900">
                  {profile?.empCode || 'N/A'}
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-2 mb-1.5 text-slate-500">
                  <Scan className="w-4 h-4 text-indigo-600" />
                  <span className="font-semibold uppercase text-[10px] tracking-wider">Face Enrollment Status</span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <p className="text-sm font-bold text-slate-900">
                    {profile?.faceEnrolled ? 'Face Registered' : 'Face Not Registered'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowFaceModal(true)}
                    className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1.5 rounded-lg shadow-2xs font-semibold"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{profile?.faceEnrolled ? 'Re-register Face' : 'Register Face'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Profile Change Requests History */}
          <div className="bg-white rounded-2xl p-6 md:p-8 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Profile Change Requests ({requests.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Audit log of corrections requested for official HR / Administrator verification.
                </p>
              </div>
              <button
                onClick={loadProfileData}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition"
                title="Refresh requests"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {requests.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                <Clock3 className="w-8 h-8 mx-auto mb-2 text-slate-300 opacity-60" />
                No profile change requests submitted yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-500">
                      <th className="p-3 font-semibold uppercase text-[10px] tracking-wider">Field</th>
                      <th className="p-3 font-semibold uppercase text-[10px] tracking-wider">Current Value</th>
                      <th className="p-3 font-semibold uppercase text-[10px] tracking-wider">Requested Value</th>
                      <th className="p-3 font-semibold uppercase text-[10px] tracking-wider">Reason</th>
                      <th className="p-3 font-semibold uppercase text-[10px] tracking-wider">Status</th>
                      <th className="p-3 font-semibold uppercase text-[10px] tracking-wider">Reviewed By & Feedback</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {requests.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3 font-bold text-slate-900">
                          {req.fieldName}
                        </td>
                        <td className="p-3 text-slate-500 font-mono">
                          <span className="line-through">{req.currentValue || '(empty)'}</span>
                        </td>
                        <td className="p-3 font-semibold text-indigo-700 font-mono">
                          {req.requestedValue}
                        </td>
                        <td className="p-3 max-w-xs truncate text-slate-600" title={req.reason}>
                          {req.reason}
                        </td>
                        <td className="p-3">
                          <Badge status={req.status} />
                        </td>
                        <td className="p-3 text-[11px] text-slate-600">
                          {req.status === 'APPROVED' ? (
                            <span className="text-emerald-700 font-medium">Approved by {req.reviewer || 'HR'}</span>
                          ) : req.status === 'REJECTED' ? (
                            <span className="text-rose-700 font-medium" title={req.rejectionReason}>
                              Rejected: {req.rejectionReason || 'No reason provided'}
                            </span>
                          ) : (
                            <span className="text-violet-700 font-medium">
                              Pending review by {isHr ? 'Admin' : 'HR'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Modal: Submit Profile Change Request */}
      <Modal
        isOpen={showRequestModal}
        onClose={() => setShowRequestModal(false)}
        title="Submit Profile Change Request"
      >
        <form onSubmit={handleProfileChangeSubmit} className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium">
              {formError}
            </div>
          )}

          <div className="p-3 rounded-xl border border-indigo-100 bg-indigo-50/50 text-[11px] space-y-1">
            <span className="font-bold text-indigo-900 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-indigo-600" />
              Official Verification: {isHr ? 'HR → System Administrator' : 'Employee → Human Resources'}
            </span>
            <p className="text-indigo-800/80 text-[10px]">
              Master employee records are protected to maintain audit compliance and attendance verification integrity. Your request will be reviewed and updated upon official approval.
            </p>
          </div>

          <div>
            <label className="block font-medium mb-1 text-slate-700">
              Select Field to Correct *
            </label>
            <select
              value={requestForm.fieldName}
              onChange={(e) => handleFieldChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
              <option value="Department">Department</option>
              <option value="Designation">Designation</option>
              <option value="Phone">Phone Number</option>
              <option value="Email">Email Address</option>
              <option value="Shift">Shift Policy</option>
              <option value="First Name">First Name</option>
              <option value="Last Name">Last Name</option>
            </select>
          </div>

          <div>
            <label className="block font-medium mb-1 text-slate-700">
              Current Value (Auto-detected)
            </label>
            <input
              type="text"
              readOnly
              value={requestForm.currentValue || '(none)'}
              className="w-full px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 font-mono cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block font-medium mb-1 text-slate-700">
              Requested New Value *
            </label>
            {requestForm.fieldName === 'Department' ? (
              <select
                required
                value={requestForm.requestedValue}
                onChange={(e) => setRequestForm({ ...requestForm, requestedValue: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                <option value="">Select Target Department...</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.departmentName}>
                    {d.departmentName}
                  </option>
                ))}
              </select>
            ) : requestForm.fieldName === 'Shift' ? (
              <select
                required
                value={requestForm.requestedValue}
                onChange={(e) => setRequestForm({ ...requestForm, requestedValue: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                <option value="">Select Desired Shift Policy...</option>
                {shifts.map((s) => (
                  <option key={s.id} value={s.shiftName}>
                    {s.shiftName} ({s.startTime} - {s.endTime})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={requestForm.fieldName === 'Email' ? 'email' : requestForm.fieldName === 'Phone' ? 'tel' : 'text'}
                required
                value={requestForm.requestedValue}
                onChange={(e) => setRequestForm({ ...requestForm, requestedValue: e.target.value })}
                placeholder={`Enter new ${requestForm.fieldName.toLowerCase()}...`}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            )}
          </div>

          <div>
            <label className="block font-medium mb-1 text-slate-700">
              Reason for Correction *
            </label>
            <textarea
              required
              rows={3}
              value={requestForm.reason}
              onChange={(e) => setRequestForm({ ...requestForm, reason: e.target.value })}
              placeholder="e.g. Transferred to Computer Science & Engineering department per official promotion letter."
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowRequestModal(false)}
              className="btn-secondary px-4 py-2 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary flex items-center gap-1.5 px-5 py-2 rounded-xl text-white text-xs font-bold shadow-sm transition disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Submitting...' : 'Submit Request'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Biometric Face Enrollment Modal */}
      {showFaceModal && (
        <FaceEnrollmentModal
          isOpen={showFaceModal}
          onClose={() => setShowFaceModal(false)}
          employee={profile || authUser}
          isSelfEnrollment={true}
          initialMode={profile?.faceEnrolled ? 'view' : 'enroll'}
          onEnrolled={() => {
            loadProfileData();
          }}
        />
      )}
    </div>
  );
};

export default ProfilePage;
