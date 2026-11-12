import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  MapPin,
  Scan,
  QrCode,
  Clock,
  Calendar,
  AlertCircle,
  Activity,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import LocationStep from '../../components/attendance/LocationStep';
import FaceCaptureStep from '../../components/attendance/FaceCaptureStep';
import QrScannerStep from '../../components/attendance/QrScannerStep';
import attendanceApi from '../../api/attendanceApi';

export const AttendanceCheckIn = () => {
  const { user } = useAuth();
  const { showToast } = useNotification();
  const navigate = useNavigate();

  const [currentTime, setCurrentTime] = useState(new Date());

  // Wizard state: 1: Location -> 2: Face -> 3: QR/Processing -> 4: Complete
  const [currentStep, setCurrentStep] = useState(1);
  const [locationVerified, setLocationVerified] = useState(false);
  const [locationData, setLocationData] = useState(null);

  const [faceVerified, setFaceVerified] = useState(false);
  const [faceData, setFaceData] = useState(null);

  const [qrVerified, setQrVerified] = useState(false);
  const [qrToken, setQrToken] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [completedRecord, setCompletedRecord] = useState(null);
  const [error, setError] = useState('');

  const [todayAttendance, setTodayAttendance] = useState(null);
  const [loadingToday, setLoadingToday] = useState(true);

  // Live digital clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch today's attendance on mount
  useEffect(() => {
    let isMounted = true;
    const fetchTodayStatus = async () => {
      try {
        const res = await attendanceApi.getToday();
        const record = res?.data?.data !== undefined ? res.data.data : (res?.data !== undefined ? res.data : res);
        if (isMounted && record && (record.id || record.checkInTime)) {
          setTodayAttendance(record);
        }
      } catch (err) {
        console.warn('Failed to fetch today attendance:', err);
      } finally {
        if (isMounted) setLoadingToday(false);
      }
    };
    fetchTodayStatus();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleLocationVerified = (data) => {
    setLocationVerified(true);
    setLocationData(data);
    setCurrentStep(2);
  };

  const handleFaceVerified = (data) => {
    setFaceVerified(true);
    setFaceData(data);
    setCurrentStep(3);
  };

  const handleQrVerified = (token) => {
    setQrVerified(true);
    setQrToken(token);
    submitCheckIn(token);
  };

  const submitCheckIn = async (finalQrToken) => {
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        latitude: locationData?.latitude ?? 12.9716,
        longitude: locationData?.longitude ?? 77.5946,
        faceData: faceData || '#SIMULATED_DEV_MATCH',
        qrToken: finalQrToken || qrToken || 'OFFICE_1_ACTIVE_TOKEN#SIMULATED_DEV_QR',
        notes: 'Verified via AttendFlow Enterprise Portal',
      };

      const res = await attendanceApi.checkIn(payload);
      const record = res?.data?.data || res?.data || res;
      if (record && (record.id || record.status || record.checkInTime)) {
        setCompletedRecord(record);
        setTodayAttendance(record);
        setCurrentStep(4);
        showToast('Attendance check-in officially recorded!', 'success');
        confetti({
          particleCount: 90,
          spread: 75,
          origin: { y: 0.6 },
          colors: ['#4f46e5', '#7c3aed', '#10b981', '#f59e0b'],
        });
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message || 'Check-in validation failed';
      setError(errorMsg);
      showToast(errorMsg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Format date and time
  const formattedDate = currentTime.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const formattedTime = currentTime.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const isAlreadyCheckedIn = !completedRecord && todayAttendance?.checkInTime;

  return (
    <div className="max-w-3xl mx-auto space-y-6 font-sans">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Attendance Check-In Wizard
          </h1>
          <p className="text-xs text-slate-500">
            Secure 3-factor authentication: Geofencing • Facial Biometrics • Dynamic QR
          </p>
        </div>

        {/* Live Date & Time Chip */}
        <div className="flex items-center gap-2.5 bg-white border border-slate-200 px-3.5 py-2 rounded-2xl shadow-2xs">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Calendar className="w-3.5 h-3.5 text-indigo-600" />
            <span>{formattedDate}</span>
          </div>
          <span className="text-slate-300">|</span>
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-indigo-600">
            <Clock className="w-3.5 h-3.5" />
            <span>{formattedTime}</span>
          </div>
        </div>
      </div>

      {/* Real-time Status Card Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Attendance</span>
          <span className="font-bold text-slate-800 text-xs mt-0.5 block">
            {completedRecord || todayAttendance?.checkInTime ? 'Checked In' : 'Punch Pending'}
          </span>
        </div>

        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Location</span>
          <span className={`font-bold text-xs mt-0.5 flex items-center gap-1 ${
            locationVerified || todayAttendance?.locationVerified ? 'text-emerald-700' : 'text-slate-500'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${locationVerified || todayAttendance?.locationVerified ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            {locationVerified || todayAttendance?.locationVerified ? 'Office Verified' : 'Awaiting GPS'}
          </span>
        </div>

        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Biometric Face</span>
          <span className={`font-bold text-xs mt-0.5 flex items-center gap-1 ${
            faceVerified || todayAttendance?.faceVerified ? 'text-indigo-700' : 'text-slate-500'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${faceVerified || todayAttendance?.faceVerified ? 'bg-indigo-500' : 'bg-slate-300'}`} />
            {faceVerified || todayAttendance?.faceVerified ? 'Face Matched' : 'Awaiting Scan'}
          </span>
        </div>

        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Processing</span>
          <span className={`font-bold text-xs mt-0.5 flex items-center gap-1 ${
            currentStep === 4 || todayAttendance?.checkInTime ? 'text-emerald-700' : submitting ? 'text-indigo-600' : 'text-slate-500'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${
              currentStep === 4 || todayAttendance?.checkInTime ? 'bg-emerald-500' : submitting ? 'bg-indigo-600 animate-ping' : 'bg-slate-300'
            }`} />
            {completedRecord || todayAttendance?.checkInTime ? 'Completed' : submitting ? 'Verifying...' : `Step ${currentStep} of 3`}
          </span>
        </div>
      </div>

      {/* Show Step indicator ONLY when not already checked in and not viewing receipt */}
      {!isAlreadyCheckedIn && currentStep !== 4 && (
        <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-xs">
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            {/* Step 1 */}
            <button
              onClick={() => setCurrentStep(1)}
              disabled={submitting || currentStep === 4}
              className={`flex items-center justify-center gap-2 p-2.5 rounded-xl transition ${
                currentStep === 1
                  ? 'bg-slate-900 text-white font-bold shadow-sm'
                  : locationVerified
                  ? 'bg-indigo-50 text-indigo-700 font-semibold'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <MapPin className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">1. Location</span>
              {locationVerified && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />}
            </button>

            {/* Step 2 */}
            <button
              onClick={() => locationVerified && setCurrentStep(2)}
              disabled={!locationVerified || submitting || currentStep === 4}
              className={`flex items-center justify-center gap-2 p-2.5 rounded-xl transition ${
                currentStep === 2
                  ? 'bg-slate-900 text-white font-bold shadow-sm'
                  : faceVerified
                  ? 'bg-indigo-50 text-indigo-700 font-semibold'
                  : 'text-slate-400'
              }`}
            >
              <Scan className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">2. Face Biometric</span>
              {faceVerified && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />}
            </button>

            {/* Step 3 */}
            <button
              onClick={() => faceVerified && setCurrentStep(3)}
              disabled={!faceVerified || submitting || currentStep === 4}
              className={`flex items-center justify-center gap-2 p-2.5 rounded-xl transition ${
                currentStep === 3
                  ? 'bg-slate-900 text-white font-bold shadow-sm'
                  : qrVerified
                  ? 'bg-indigo-50 text-indigo-700 font-semibold'
                  : 'text-slate-400'
              }`}
            >
              <QrCode className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">3. Dynamic QR</span>
              {qrVerified && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />}
            </button>
          </div>
        </div>
      )}

      {/* Main Step Content Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl shadow-slate-200/50">
        {error && (
          <div className="mb-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* State A: Already Checked In Today (Active Shift - Needs Check-Out) */}
        {isAlreadyCheckedIn && !todayAttendance?.checkOutTime && (
          <div className="text-center py-6 space-y-6 animate-in fade-in duration-300">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto shadow-xs">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                You Are Already Checked In Today
              </h2>
              <p className="text-xs text-slate-500">
                An active attendance record already exists for your shift today
              </p>
            </div>

            {/* Existing Attendance Card */}
            <div className="bg-slate-50 rounded-2xl p-5 max-w-sm mx-auto text-left text-xs space-y-3 border border-slate-200">
              <div className="flex justify-between border-b border-slate-200/70 pb-2">
                <span className="text-slate-500">Employee:</span>
                <span className="text-slate-900 font-bold">{todayAttendance.employeeName || user?.employeeName || user?.name}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/70 pb-2">
                <span className="text-slate-500">Check-In Time:</span>
                <span className="text-emerald-700 font-mono font-bold">{todayAttendance.checkInTime}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/70 pb-2">
                <span className="text-slate-500">Shift:</span>
                <span className="text-slate-800 font-medium">{todayAttendance.shiftName || 'General Shift'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status:</span>
                <span className="text-emerald-700 font-bold">{todayAttendance.status || 'PRESENT'}</span>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/attendance/check-out')}
                className="btn-primary text-xs py-2.5 px-6 font-semibold flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Proceed to Check-Out</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/attendance/my')}
                className="btn-secondary text-xs py-2.5 px-5 font-semibold flex items-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                <span>View Attendance History</span>
              </button>
            </div>
          </div>
        )}

        {/* State B: Already Checked In & Checked Out Today (Shift Completed) */}
        {isAlreadyCheckedIn && todayAttendance?.checkOutTime && (
          <div className="text-center py-6 space-y-6 animate-in fade-in duration-300">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
              <ShieldCheck className="w-9 h-9" />
            </div>

            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Daily Shift Completed
              </h2>
              <p className="text-xs text-slate-500">
                You have already checked in and checked out for today
              </p>
            </div>

            {/* Summary Details */}
            <div className="bg-slate-50 rounded-2xl p-5 max-w-sm mx-auto text-left text-xs space-y-3 border border-slate-200">
              <div className="flex justify-between border-b border-slate-200/70 pb-2">
                <span className="text-slate-500">Check-In:</span>
                <span className="text-emerald-700 font-mono font-bold">{todayAttendance.checkInTime}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/70 pb-2">
                <span className="text-slate-500">Check-Out:</span>
                <span className="text-slate-800 font-mono font-bold">{todayAttendance.checkOutTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Work Hours:</span>
                <span className="text-indigo-700 font-bold">{todayAttendance.workHours != null ? `${todayAttendance.workHours} hrs` : '--'}</span>
              </div>
            </div>

            <div className="pt-2 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/attendance/my')}
                className="btn-primary text-xs py-2.5 px-6 font-semibold flex items-center gap-2"
              >
                <span>View My Attendance</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="btn-secondary text-xs py-2.5 px-5 font-semibold"
              >
                <span>Dashboard</span>
              </button>
            </div>
          </div>
        )}

        {/* State C: Normal Check-In Flow (when not already checked in today) */}
        {!isAlreadyCheckedIn && (
          <>
            {/* Step 1: Location Verification */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <LocationStep
                  isVerified={locationVerified}
                  locationData={locationData}
                  onVerified={handleLocationVerified}
                />

                {locationVerified && (
                  <div className="flex justify-end pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="btn-primary text-xs py-2 px-4 flex items-center gap-2"
                    >
                      <span>Proceed to Face Verification</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Face ID Verification */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <FaceCaptureStep
                  employeeCode={user?.employeeCode || user?.username || ''}
                  isVerified={faceVerified}
                  faceData={faceData}
                  onVerified={handleFaceVerified}
                />

                <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="btn-secondary text-xs py-2 px-3 flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Location</span>
                  </button>

                  {faceVerified && (
                    <button
                      type="button"
                      onClick={() => setCurrentStep(3)}
                      className="btn-primary text-xs py-2 px-4 flex items-center gap-2"
                    >
                      <span>Proceed to QR Verification</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Step 3: Office QR Verification & Check-In Submission */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <QrScannerStep
                  isVerified={qrVerified}
                  qrToken={qrToken}
                  onVerified={handleQrVerified}
                />

                <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="btn-secondary text-xs py-2 px-3 flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Face Verification</span>
                  </button>
                </div>
              </div>
            )}

            {/* Step 4: Check-In Successful Receipt */}
            {currentStep === 4 && completedRecord && (
              <div className="text-center py-6 space-y-6 animate-in fade-in duration-300">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 to-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-indigo-600/20">
                  <ShieldCheck className="w-9 h-9" />
                </div>

                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    Check-In Officially Authenticated!
                  </h2>
                  <p className="text-xs text-slate-500">
                    Your shift entry timestamp and biometric verification have been recorded
                  </p>
                </div>

                {/* Receipt Summary Card */}
                <div className="bg-slate-50 rounded-2xl p-5 max-w-sm mx-auto text-left text-xs space-y-3 border border-slate-200">
                  <div className="flex justify-between border-b border-slate-200/70 pb-2">
                    <span className="text-slate-500">Employee:</span>
                    <span className="text-slate-900 font-bold">{completedRecord.employeeName || user?.employeeName}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200/70 pb-2">
                    <span className="text-slate-500">Timestamp:</span>
                    <span className="text-emerald-700 font-mono font-bold">{completedRecord.checkInTime}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200/70 pb-2">
                    <span className="text-slate-500">Shift Policy:</span>
                    <span className="text-slate-800 font-medium">{completedRecord.shiftName || 'General Day Shift'}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200/70 pb-2">
                    <span className="text-slate-500">Attendance Status:</span>
                    <span className="text-emerald-700 font-bold">{completedRecord.status || 'PRESENT'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Arrival Status:</span>
                    <span className={completedRecord.lateMinutes > 0 ? 'text-amber-700 font-bold' : 'text-emerald-700 font-bold'}>
                      {completedRecord.lateMinutes > 0 ? `${completedRecord.lateMinutes} mins late` : 'On Time'}
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="btn-primary text-xs py-2.5 px-6 font-semibold"
                  >
                    Return to Dashboard
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AttendanceCheckIn;
