import React, { useState, useEffect } from 'react';
import { MapPin, CheckCircle2, AlertCircle, RefreshCw, Compass } from 'lucide-react';
import attendanceApi from '../../api/attendanceApi';
import officeLocationApi from '../../api/officeLocationApi';

export const LocationStep = ({ onVerified, isVerified, locationData }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [coords, setCoords] = useState(null);
  const [verificationResult, setVerificationResult] = useState(locationData || null);
  const [activeOffice, setActiveOffice] = useState(null);

  const isDevMode = import.meta.env.DEV || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

  useEffect(() => {
    const fetchActiveOffice = async () => {
      try {
        const res = await officeLocationApi.getActive();
        const office = res?.data?.data || res?.data || res;
        if (office && office.officeName) {
          setActiveOffice(office);
        }
      } catch (err) {
        console.warn('Could not fetch active office configuration:', err);
      }
    };
    fetchActiveOffice();
  }, []);

  const requestLocation = () => {
    setLoading(true);
    setError('');

    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setCoords({ lat, lon });
        await verifyWithBackend(lat, lon);
      },
      (err) => {
        console.warn('Geolocation error:', err.message);
        setError(`Unable to retrieve your location: ${err.message}. Please enable GPS permissions or use test coordinates.`);
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const useTestOfficeCoordinates = async () => {
    setLoading(true);
    setError('');
    const lat = activeOffice?.latitude ?? 12.9716;
    const lon = activeOffice?.longitude ?? 77.5946;
    setCoords({ lat, lon });
    await verifyWithBackend(lat, lon);
  };

  const verifyWithBackend = async (latitude, longitude) => {
    try {
      const res = await attendanceApi.verifyLocation({ latitude, longitude });
      const payloadData = res?.data?.data || res?.data || res;
      if (payloadData) {
        setVerificationResult(payloadData);
        if (payloadData.verified) {
          onVerified({
            latitude,
            longitude,
            distance: payloadData.distanceFromOfficeMeters,
            officeName: payloadData.officeName,
          });
        } else {
          setError(payloadData.message || 'Location falls outside the authorized office boundary');
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Location verification request failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isVerified && !verificationResult) {
      requestLocation();
    }
  }, []);

  return (
    <div className="space-y-4 font-sans">
      <div className="flex items-center justify-between p-3 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 leading-tight">
              Step 1: Geofence Location Verification
            </h3>
            <p className="text-[11px] text-slate-500">
              Confirm physical presence within authorized office perimeter {activeOffice ? `(${activeOffice.officeName})` : ''}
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

      {loading && (
        <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-2">
          <RefreshCw className="w-6 h-6 text-indigo-600 animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-700">Detecting GPS coordinates & verifying geofence...</p>
        </div>
      )}

      {error && !loading && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs space-y-2.5">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600 mt-0.5" />
            <span>{error}</span>
          </div>
          <div className="flex gap-2 pt-1">
            <button
              onClick={requestLocation}
              className="btn-secondary text-xs py-1.5 px-3"
            >
              Retry GPS
            </button>
            {isDevMode && (
              <button
                onClick={useTestOfficeCoordinates}
                className="btn-primary text-xs py-1.5 px-3"
              >
                Simulate Office Location
              </button>
            )}
          </div>
        </div>
      )}

      {isVerified && verificationResult && (
        <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Office Boundary Verified: {verificationResult.officeName}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-white p-3 rounded-xl border border-emerald-100 shadow-2xs">
              <span className="text-slate-500 text-[11px]">Distance from Office:</span>
              <p className="text-slate-900 font-bold mt-0.5">{verificationResult.distanceFromOfficeMeters} meters</p>
            </div>
            <div className="bg-white p-3 rounded-xl border border-emerald-100 shadow-2xs">
              <span className="text-slate-500 text-[11px]">Authorized Perimeter:</span>
              <p className="text-slate-900 font-bold mt-0.5">Within {verificationResult.allowedRadiusMeters} meters</p>
            </div>
          </div>
        </div>
      )}

      {!isVerified && !loading && !error && (
        <div className="pt-2 flex justify-center">
          <button
            onClick={requestLocation}
            className="btn-primary text-xs py-2 px-5 flex items-center gap-2"
          >
            <Compass className="w-4 h-4" />
            <span>Detect Current Location</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default LocationStep;
