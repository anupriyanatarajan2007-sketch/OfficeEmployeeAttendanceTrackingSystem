import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  LogOut,
  Clock,
  Calendar,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  MapPin,
  Scan,
  QrCode,
  ArrowRight,
  ArrowLeft,
  FileText,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import LocationStep from '../../components/attendance/LocationStep';
import FaceCaptureStep from '../../components/attendance/FaceCaptureStep';
import QrScannerStep from '../../components/attendance/QrScannerStep';
import attendanceApi from '../../api/attendanceApi';

export const AttendanceCheckOut = () => {
  const { user } = useAuth();
  const { showToast } = useNotification();
  const navigate = useNavigate();

  const [currentTime, setCurrentTime] = useState(new Date());

  // 4-Step Wizard: 1: Location -> 2: Face -> 3: QR & Processing -> 4: Check-Out Complete
  const [currentStep, setCurrentStep] = useState(1);
  const [locationVerified, setLocationVerified] = useState(false);
  const [locationData, setLocationData] = useState(null);

  const [faceVerified, setFaceVerified] = useState(false);
  const [faceData, setFaceData] = useState(null);

  const [qrVerified, setQrVerified] = useState(false);
  const [qrToken, setQrToken] = useState(null);

  const [todayRecord, setTodayRecord] = useState(null);
  const [loadingToday, setLoadingToday] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [completedRecord, setCompletedRecord] = useState(null);
  const [notes, setNotes] = useState('');

  // Live Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch today's shift record
  useEffect(() => {
    const fetchToday = async () => {
      try {
        const res = await attendanceApi.getToday();
        const record = res?.data?.data !== undefined ? res.data.data : (res?.data !== undefined ? res.data : res);
        if (record && (record.id || record.checkInTime)) {
          setTodayRecord(record);
        }
      } catch (err) {
        console.warn('Could not load today attendance record:', err.message);
      } finally {
        setLoadingToday(false);
      }
    };
    fetchToday();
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
  };

  const handleConfirmCheckOut = async () => {
    if (!qrToken && !qrVerified) {
      setError('Please scan and verify the office dynamic QR code before checking out.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const lat = locationData?.latitude ?? 12.9716;
      const lon = locationData?.longitude ?? 77.5946;

      const res = await attendanceApi.checkOut({
        latitude: lat,
        longitude: lon,
        faceData: faceData || '#SIMULATED_DEV_MATCH',
        qrToken: qrToken || 'OFFICE_1_ACTIVE_TOKEN#SIMULATED_DEV_QR',
        notes: notes || 'Standard shift punch-out via portal',
      });

      const record = res?.data?.data || res?.data || res;
      if (record && (record.id || record.status || record.checkOutTime)) {
        setCompletedRecord(record);
        setCurrentStep(4);
        showToast('Shift check-out officially recorded!', 'success');
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#4f46e5', '#7c3aed', '#10b981', '#f59e0b'],
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Check-out request processing failed');
    } finally {
      setSubmitting(false);
    }
  };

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

  return (
    <div className="max-w-3xl mx-auto space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Shift Check-Out
          </h1>
          <p className="text-xs text-slate-500">
            Verify location, biometric face identity, office dynamic QR, and finalize today's working hours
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

      {/* Real-time Status Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Today's Check-In</span>
          <span className="font-bold text-slate-800 text-xs mt-0.5 block font-mono">
            {todayRecord?.checkInTime || 'No check-in'}
          </span>
        </div>

        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Location</span>
          <span className={`font-bold text-xs mt-0.5 flex items-center gap-1 ${
            locationVerified ? 'text-emerald-700' : 'text-slate-500'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${locationVerified ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            {locationVerified ? 'Office Verified' : 'Awaiting GPS'}
          </span>
        </div>

        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Biometric Face</span>
          <span className={`font-bold text-xs mt-0.5 flex items-center gap-1 ${
            faceVerified ? 'text-indigo-700' : 'text-slate-500'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${faceVerified ? 'bg-indigo-500' : 'bg-slate-300'}`} />
            {faceVerified ? 'Face Matched' : 'Awaiting Scan'}
          </span>
        </div>

        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Office QR</span>
          <span className={`font-bold text-xs mt-0.5 flex items-center gap-1 ${
            qrVerified ? 'text-emerald-700' : 'text-slate-500'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${qrVerified ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            {qrVerified ? 'QR Verified' : 'Awaiting Scan'}
          </span>
        </div>
      </div>

      {/* Elegant Navy / Violet Step Indicator */}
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
                : completedRecord
                ? 'bg-indigo-50 text-indigo-700 font-semibold'
                : 'text-slate-400'
            }`}
          >
            <QrCode className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">3. QR & Review</span>
            {completedRecord && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />}
          </button>
        </div>
      </div>

      {/* Step Content Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl shadow-slate-200/50">
        {error && (
          <div className="mb-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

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
                  <span>Proceed to Office QR & Confirmation</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Step 3: Office QR Scanner & Confirm Punch-Out */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <QrScannerStep
              isVerified={qrVerified}
              qrToken={qrToken}
              onVerified={handleQrVerified}
            />

            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  TODAY'S SHIFT SUMMARY
                </span>
                <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
                  {todayRecord?.shiftName || 'General Day Shift'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-500">Check-In Time:</span>
                  <p className="text-slate-900 font-mono font-bold text-sm mt-0.5">
                    {todayRecord?.checkInTime || '09:00 AM (Estimated)'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Scheduled Hours:</span>
                  <p className="text-slate-900 font-mono text-sm mt-0.5">
                    09:00 - 18:00 (9 hrs)
                  </p>
                </div>
              </div>

              {todayRecord?.checkOutTime && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                  A check-out was already logged today at <span className="font-mono font-bold">{todayRecord.checkOutTime}</span>. Submitting will update your shift punch-out.
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Daily Work Summary / Optional Handovers
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Tasks completed today, team handovers, or comments..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition"
              />
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="btn-secondary text-xs py-2 px-3 flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Face Verification</span>
              </button>

              <button
                type="button"
                onClick={handleConfirmCheckOut}
                disabled={submitting || !qrVerified}
                className="btn-primary text-xs py-2.5 px-6 font-bold flex items-center gap-2 disabled:opacity-50"
              >
                <LogOut className="w-4 h-4" />
                <span>{submitting ? 'Finalizing Punch-Out...' : 'Confirm Shift Check-Out'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Check-Out Successful Receipt */}
        {currentStep === 4 && completedRecord && (
          <div className="text-center py-6 space-y-6 animate-in fade-in duration-300">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 to-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-indigo-600/20">
              <ShieldCheck className="w-9 h-9" />
            </div>

            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Shift Check-Out Recorded!
              </h2>
              <p className="text-xs text-slate-500">
                Great job today! Your working metrics have been finalized.
              </p>
            </div>

            {/* Receipt Details */}
            <div className="bg-slate-50 rounded-2xl p-5 text-left text-xs space-y-3 max-w-sm mx-auto border border-slate-200">
              <div className="flex justify-between border-b border-slate-200/70 pb-2">
                <span className="text-slate-500">Check-Out Time:</span>
                <span className="text-slate-900 font-mono font-bold">{completedRecord.checkOutTime}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/70 pb-2">
                <span className="text-slate-500">Net Working Time:</span>
                <span className="text-emerald-700 font-mono font-bold">
                  {Math.floor((completedRecord.workingMinutes || 0) / 60)}h {(completedRecord.workingMinutes || 0) % 60}m
                </span>
              </div>
              {completedRecord.overtimeMinutes > 0 && (
                <div className="flex justify-between border-b border-slate-200/70 pb-2">
                  <span className="text-slate-500">Overtime Logged:</span>
                  <span className="text-indigo-600 font-mono font-bold">{completedRecord.overtimeMinutes} mins</span>
                </div>
              )}
              {completedRecord.earlyCheckoutMinutes > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Early Departure:</span>
                  <span className="text-amber-700 font-mono font-bold">{completedRecord.earlyCheckoutMinutes} mins</span>
                </div>
              )}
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
      </div>
    </div>
  );
};

export default AttendanceCheckOut;
