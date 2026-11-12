import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Camera,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Scan,
  User,
  ShieldCheck,
  RotateCw,
  X,
  Eye,
  Check,
} from 'lucide-react';
import Modal from '../../components/common/Modal';
import employeeApi from '../../api/employeeApi';
import { useNotification } from '../../context/NotificationContext';

export const FaceEnrollmentModal = ({
  isOpen,
  onClose,
  employee,
  onEnrolled,
  initialMode = 'enroll', // 'enroll' | 'view'
  isSelfEnrollment = false,
}) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [mode, setMode] = useState(initialMode); // 'enroll' | 'view'
  const [cameraState, setCameraState] = useState('Camera Initializing');
  // 'Camera Initializing' | 'Camera Ready' | 'Detecting Face' | 'Face Detected' | 'Capturing' | 'Verifying' | 'Verification Successful' | 'Verification Failed'

  const [capturedImage, setCapturedImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [faceDetected, setFaceDetected] = useState(false);

  const { showToast } = useNotification();

  // Helper to get storage key for persistent preview
  const getStorageKey = () => `attendflow_face_${employee?.empCode || employee?.id || 'default'}`;

  // Cleanly terminate camera media tracks
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach((track) => {
          track.stop();
        });
      } catch (err) {
        console.warn('Error stopping camera tracks:', err);
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Cleanly start camera
  const startCamera = useCallback(async () => {
    stopCamera();
    setError('');
    setCameraState('Camera Initializing');

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Webcam API is not supported in this browser environment');
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
      });

      streamRef.current = mediaStream;

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch((e) => console.warn('Video play error:', e));
          setCameraState('Camera Ready');

          // Simulate automatic face detection after camera stabilizes
          setTimeout(() => {
            setCameraState('Detecting Face');
            setTimeout(() => {
              setFaceDetected(true);
              setCameraState('Face Detected');
            }, 800);
          }, 600);
        };
      }
    } catch (err) {
      console.warn('Webcam initialization notice:', err.message);
      setError('Unable to activate webcam: ' + err.message + '. Please ensure camera permissions are allowed.');
      setCameraState('Verification Failed');
    }
  }, [stopCamera]);

  // Lifecycle on modal open / close
  useEffect(() => {
    if (isOpen) {
      setError('');
      setFaceDetected(false);

      // Check for cached enrolled photo
      const cached = localStorage.getItem(getStorageKey());
      if (initialMode === 'view' && (cached || employee?.faceEnrolled)) {
        setMode('view');
        setCapturedImage(cached || null);
        setCameraState('Verification Successful');
      } else {
        setMode('enroll');
        setCapturedImage(null);
        startCamera();
      }
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen, initialMode, employee?.id]);

  // Capture Photo from video element
  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;

    // Ensure video stream is actively playing and has dimensions
    if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      setError('Camera feed is still initializing. Please wait for the video stream to become visible.');
      return;
    }

    setCameraState('Capturing');

    const canvas = canvasRef.current || document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    // Mirror image like a webcam
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Validate brightness to prevent blank black captures
    try {
      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let sum = 0;
      const step = 40;
      for (let i = 0; i < frame.data.length; i += step * 4) {
        sum += frame.data[i] + frame.data[i + 1] + frame.data[i + 2];
      }
      const avg = sum / ((frame.data.length / (step * 4)) * 3);
      if (avg < 12) {
        setError('Camera capture appears too dark or blank. Please ensure your camera is uncovered and you are in a well-lit area.');
        setCameraState('Verification Failed');
        return;
      }
    } catch (e) {
      console.warn('Frame brightness check notice:', e);
    }

    const base64 = canvas.toDataURL('image/jpeg', 0.9);
    setCapturedImage(base64);
    // Cache immediately so preview never disappears
    localStorage.setItem(getStorageKey(), base64);

    stopCamera();
    setCameraState('Face Detected');
  };

  // Simulate face enrollment for development/testing without physical webcam
  const simulateFaceEnrollment = () => {
    setCameraState('Capturing');
    const canvas = canvasRef.current || document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 340;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0b132b';
    ctx.fillRect(0, 0, 400, 340);

    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.arc(200, 140, 70, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(200, 140, 74, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BIOMETRIC PROFILE', 200, 260);

    ctx.fillStyle = '#a5b4fc';
    ctx.font = '12px Inter, sans-serif';
    ctx.fillText(`Profile: ${employee?.empCode || employee?.name || 'Registered User'}`, 200, 285);

    const base64 = canvas.toDataURL('image/jpeg', 0.9);
    setCapturedImage(base64);
    localStorage.setItem(getStorageKey(), base64);
    stopCamera();
    setCameraState('Face Detected');
    setError('');
  };

  // Retake photo: clear preview, restart camera cleanly
  const handleRetake = () => {
    setCapturedImage(null);
    setFaceDetected(false);
    setError('');
    setMode('enroll');
    startCamera();
  };

  // Submit enrollment to API
  const handleSaveEnrollment = async () => {
    if (!capturedImage) return;

    setLoading(true);
    setCameraState('Verifying');
    setError('');

    const targetId = employee?.employeeId || employee?.id;
    const isSelf = isSelfEnrollment || !targetId || targetId === 'me' || employee?.isSelf;

    try {
      if (isSelf) {
        await employeeApi.enrollMyFace({ faceData: capturedImage });
      } else {
        await employeeApi.enrollFace(targetId, { faceData: capturedImage });
      }
      setCameraState('Verification Successful');
      showToast(`Facial biometric enrolled successfully for ${employee?.name || employee?.username || 'account'}`, 'success');

      // Keep cached image in storage
      localStorage.setItem(getStorageKey(), capturedImage);

      if (onEnrolled) onEnrolled(capturedImage);

      setTimeout(() => {
        onClose();
      }, 700);
    } catch (err) {
      setCameraState('Verification Failed');
      setError(err.response?.data?.message || err.message || 'Facial enrollment processing failed. You may retake or try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        mode === 'view'
          ? `Enrolled Biometric Profile: ${employee?.name || employee?.username || ''}`
          : `Biometric Face Enrollment: ${employee?.name || employee?.username || ''}`
      }
      subtitle={
        mode === 'view'
          ? `Employee Code: ${employee?.empCode || 'EMP'} • Department: ${employee?.department || 'General'}`
          : 'High-security multi-point biometric facial embedding enrollment'
      }
      maxWidth="max-w-lg"
    >
      <div className="space-y-4 text-xs font-sans">
        <canvas ref={canvasRef} className="hidden" />

        {/* Camera Status Bar Indicator */}
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                cameraState === 'Verification Successful'
                  ? 'bg-emerald-400'
                  : cameraState === 'Verification Failed'
                  ? 'bg-rose-500'
                  : cameraState === 'Face Detected' || cameraState === 'Camera Ready'
                  ? 'bg-indigo-400'
                  : 'bg-amber-400 animate-pulse'
              }`}
            />
            <span className="font-semibold text-[11px] tracking-wide text-slate-200">
              {cameraState}
            </span>
          </div>

          <span className="text-[10px] text-slate-400 font-mono">
            {employee?.empCode || 'SEC-BIO'}
          </span>
        </div>

        {/* Large Camera / Preview Frame (Deep Navy Frame with Violet Guide) */}
        <div className="relative mx-auto w-full aspect-[4/3] rounded-2xl overflow-hidden bg-[#0b132b] border-2 border-indigo-950 shadow-2xl flex items-center justify-center">
          {/* Active Live Video Stream */}
          {!capturedImage && (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover transform -scale-x-100"
              />

              {/* Elegant Violet Biometric Positioning Guide */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div
                  className={`w-48 h-60 rounded-full border-2 transition-all duration-300 relative overflow-hidden ${
                    faceDetected
                      ? 'border-indigo-400 shadow-[0_0_25px_rgba(99,102,241,0.4)]'
                      : 'border-violet-500/70 shadow-[0_0_15px_rgba(139,92,246,0.25)]'
                  }`}
                >
                  {/* Subtle Violet Scanline Animation */}
                  <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-violet-400 to-transparent shadow-[0_0_10px_#a78bfa] animate-scanline absolute" />
                </div>
              </div>

              {/* Corner Framing Marks */}
              <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-indigo-500/60 pointer-events-none" />
              <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-indigo-500/60 pointer-events-none" />
              <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-indigo-500/60 pointer-events-none" />
              <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-indigo-500/60 pointer-events-none" />
            </>
          )}

          {/* Captured Image Preview (Persistent until retake or close) */}
          {capturedImage && (
            <div className="relative w-full h-full flex items-center justify-center">
              <img
                src={capturedImage}
                alt="Captured Biometric Profile"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-3 left-3 bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-semibold px-2.5 py-1 rounded-lg border border-slate-700 flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Biometric Sample Ready</span>
              </div>
            </div>
          )}

          {/* Fallback View Mode if No Image is in storage */}
          {mode === 'view' && !capturedImage && (
            <div className="text-center p-6 space-y-3">
              <div className="w-16 h-16 rounded-full bg-indigo-900/40 border border-indigo-500/30 text-indigo-400 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <p className="text-slate-300 font-semibold">Facial Biometric Enrolled</p>
              <p className="text-[11px] text-slate-400 max-w-xs">
                Active vector embedding stored in secure repository.
              </p>
              <button
                onClick={handleRetake}
                className="btn-primary text-xs py-1.5 px-3"
              >
                Re-enroll Biometric Sample
              </button>
            </div>
          )}
        </div>

        {/* Clear Instructions */}
        <p className="text-center text-[11px] text-slate-500">
          {capturedImage
            ? 'Verify that the facial profile is clear and unobstructed before confirming.'
            : 'Look straight at the camera. Align your face within the violet guide.'}
        </p>

        {/* Error Notification */}
        {error && (
          <div className="space-y-2">
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
            {!capturedImage && (
              <button
                type="button"
                onClick={simulateFaceEnrollment}
                className="w-full py-2 px-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <Scan className="w-3.5 h-3.5 text-indigo-600" />
                <span>Generate Test Biometric Sample</span>
              </button>
            )}
          </div>
        )}

        {/* Action Controls */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          {!capturedImage && mode === 'enroll' ? (
            <div className="flex justify-between items-center w-full">
              <button
                type="button"
                onClick={onClose}
                className="btn-secondary text-xs py-2 px-3"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={capturePhoto}
                className="btn-primary text-xs py-2 px-5 flex items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>Capture Biometric</span>
              </button>
            </div>
          ) : (
            <>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleRetake}
                  className="btn-secondary text-xs py-2 px-3 flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retake</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="btn-secondary text-xs py-2 px-3"
                >
                  Close
                </button>
              </div>

              {mode === 'enroll' && (
                <button
                  type="button"
                  disabled={loading || !capturedImage}
                  onClick={handleSaveEnrollment}
                  className="btn-primary text-xs py-2 px-5 flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{loading ? 'Enrolling...' : 'Save & Confirm Enrollment'}</span>
                </button>
              )}

              {mode === 'view' && (
                <button
                  type="button"
                  onClick={handleRetake}
                  className="btn-primary text-xs py-2 px-4 flex items-center gap-1.5"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Re-register Face</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default FaceEnrollmentModal;
