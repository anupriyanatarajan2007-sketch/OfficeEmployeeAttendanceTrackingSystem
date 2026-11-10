import React, { useState, useEffect, useRef } from 'react';
import { QrCode, CheckCircle2, AlertCircle, RefreshCw, Camera, Sparkles } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import attendanceApi from '../../api/attendanceApi';
import dynamicQrApi from '../../api/dynamicQrApi';

export const QrScannerStep = ({ onVerified, isVerified, qrToken }) => {
  const [manualToken, setManualToken] = useState(qrToken || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [scannerActive, setScannerActive] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const scannerRef = useRef(null);

  const startScanner = async () => {
    setError('');
    try {
      const scanner = new Html5Qrcode('qr-reader-container');
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        (decodedText) => {
          setManualToken(decodedText);
          stopScanner();
          verifyToken(decodedText);
        },
        () => {}
      );
      setScannerActive(true);
    } catch (err) {
      console.warn('QR scanner camera error:', err);
      setError('Unable to access camera for QR scanning. Please check camera permissions or enter the token manually.');
      setScannerActive(false);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop();
      } catch (err) {
        console.warn('Error stopping scanner:', err);
      }
    }
    setScannerActive(false);
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const verifyToken = async (tokenToVerify) => {
    const token = tokenToVerify || manualToken;
    if (!token || !token.trim()) {
      setError('Please enter or scan a valid QR token');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await attendanceApi.verifyQr({ qrToken: token.trim() });
      const payloadData = res?.data?.data || res?.data || res;
      if (payloadData) {
        setVerificationResult(payloadData);
        if (payloadData.verified) {
          onVerified(token.trim());
        } else {
          setError(payloadData.message || 'QR verification failed: token expired or invalid');
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Invalid or expired QR token');
    } finally {
      setLoading(false);
    }
  };

  // Automatically sync current live QR from reception/office system
  const syncOfficeQr = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dynamicQrApi.getActiveQr();
      const qrInfo = res?.data?.data || res?.data || res;
      if (qrInfo?.qrToken) {
        setManualToken(qrInfo.qrToken);
        await verifyToken(qrInfo.qrToken);
      } else {
        setError('No active office QR token found from reception monitor.');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to fetch active office QR token. You can enter or simulate token.');
    } finally {
      setLoading(false);
    }
  };

  // Simulated office QR match for testing/development
  const simulateOfficeQr = async () => {
    const devToken = 'OFFICE_1_ACTIVE_TOKEN#SIMULATED_DEV_QR';
    setManualToken(devToken);
    await verifyToken(devToken);
  };

  return (
    <div className="space-y-4 font-sans">
      <div className="flex items-center justify-between p-3 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 leading-tight">
              Step 3: Office QR Authenticator
            </h3>
            <p className="text-[11px] text-slate-500">
              Scan rotating dynamic QR code displayed on the office common system monitor
            </p>
          </div>
        </div>

        {isVerified && (
          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Verified</span>
          </span>
        )}
      </div>

      {/* QR scanner camera container */}
      <div className="space-y-3">
        <div
          id="qr-reader-container"
          className={`w-full max-w-sm mx-auto overflow-hidden rounded-2xl border border-slate-300 bg-slate-900 ${
            scannerActive ? 'block min-h-[260px]' : 'hidden'
          }`}
        />

        {!scannerActive && !isVerified && (
          <div className="flex flex-wrap justify-center gap-2.5">
            <button
              onClick={startScanner}
              className="btn-primary text-xs py-2 px-5 flex items-center gap-2 shadow-xs"
            >
              <Camera className="w-4 h-4" />
              <span>Open Rear Camera Scanner</span>
            </button>
          </div>
        )}

        {scannerActive && (
          <div className="text-center">
            <button
              onClick={stopScanner}
              className="btn-danger text-xs py-1.5 px-4"
            >
              Close Camera Scanner
            </button>
          </div>
        )}
      </div>

      {/* Manual Token Input / Confirmation */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2.5">
        <label className="block text-xs font-semibold text-slate-700">
          Or Enter Dynamic QR Token Payload
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
            disabled={isVerified || loading}
            placeholder="HMAC dynamic token from reception screen..."
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-600 font-mono transition"
          />
          {!isVerified && (
            <button
              onClick={() => verifyToken()}
              disabled={loading || !manualToken}
              className="btn-primary text-xs py-2 px-4 whitespace-nowrap"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Verify'}
            </button>
          )}
        </div>

        {!isVerified && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={syncOfficeQr}
              disabled={loading}
              className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5 font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-indigo-600 ${loading ? 'animate-spin' : ''}`} />
              <span>Sync Active Office QR</span>
            </button>
            <button
              type="button"
              onClick={simulateOfficeQr}
              disabled={loading}
              className="btn-outline text-xs py-1.5 px-3 flex items-center gap-1.5 font-semibold text-slate-600"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Simulate Office QR</span>
            </button>
          </div>
        )}
      </div>

      {error && !loading && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {isVerified && (
        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between text-xs text-emerald-800">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Dynamic QR Token Authenticated</span>
          </div>
          {verificationResult?.officeName && (
            <span className="bg-white px-2.5 py-0.5 rounded-full text-emerald-700 border border-emerald-200 font-semibold shadow-2xs">
              {verificationResult.officeName}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default QrScannerStep;
