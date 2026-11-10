import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Save,
  RefreshCw,
  Compass,
  ShieldCheck,
  Building2,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  Navigation,
  AlertTriangle,
} from 'lucide-react';
import officeLocationApi from '../../api/officeLocationApi';
import Modal from '../../components/common/Modal';
import { useNotification } from '../../context/NotificationContext';

export const OfficeLocationSettings = () => {
  const [offices, setOffices] = useState([]);
  const [activeOffice, setActiveOffice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [locationDetected, setLocationDetected] = useState(false);
  const [locationAccuracy, setLocationAccuracy] = useState(null);

  // Form data for editing or creating office location
  const [formData, setFormData] = useState({
    id: null,
    officeName: 'HQ Main Office',
    latitude: '37.7749',
    longitude: '-122.4194',
    allowedRadiusMeters: '100',
    active: true,
  });

  const { showToast } = useNotification();

  const fetchOfficeLocations = async () => {
    setLoading(true);
    try {
      const [activeRes, allRes] = await Promise.allSettled([
        officeLocationApi.getActive(),
        officeLocationApi.getAll(),
      ]);

      let currentActive = null;
      if (activeRes.status === 'fulfilled' && activeRes.value?.data) {
        currentActive = activeRes.value.data;
        setActiveOffice(currentActive);
      }

      if (allRes.status === 'fulfilled' && allRes.value?.data) {
        const list = allRes.value.data;
        setOffices(list);

        // Preload form with active office or first office
        const target = currentActive || (list.length > 0 ? list[0] : null);
        if (target) {
          setFormData({
            id: target.id,
            officeName: target.officeName,
            latitude: String(target.latitude),
            longitude: String(target.longitude),
            allowedRadiusMeters: String(target.allowedRadiusMeters || 100),
            active: target.active ?? true,
          });
        }
      }
    } catch (err) {
      console.error('Failed to load office location settings:', err);
      showToast('Failed to load office geofence', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOfficeLocations();
  }, []);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by this browser.', 'error');
      return;
    }

    setDetectingGps(true);
    setLocationDetected(false);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lon = pos.coords.longitude.toFixed(6);
        const acc = pos.coords.accuracy ? Math.round(pos.coords.accuracy) : null;

        setFormData((prev) => ({
          ...prev,
          latitude: lat,
          longitude: lon,
        }));
        setLocationAccuracy(acc);
        setDetectingGps(false);
        setLocationDetected(true);
        showToast('Location Detected successfully! Please review and click Save to persist.', 'success');

        // Reset the "Location Detected" label back to "Use My Current Location" after 4 seconds
        setTimeout(() => {
          setLocationDetected(false);
        }, 4000);
      },
      (err) => {
        setDetectingGps(false);
        setLocationDetected(false);
        if (err.code === 1 || err.code === err.PERMISSION_DENIED) {
          showToast('Location permission was denied. Please allow location access in your browser and try again.', 'error');
        } else {
          showToast('Unable to detect your current location. Please try again.', 'error');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        officeName: formData.officeName,
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude),
        allowedRadiusMeters: parseFloat(formData.allowedRadiusMeters || 100),
        active: formData.active,
      };

      if (formData.id) {
        await officeLocationApi.update(formData.id, payload);
        showToast('Office geofence settings updated successfully', 'success');
      } else {
        await officeLocationApi.create(payload);
        showToast('New office location established', 'success');
      }
      fetchOfficeLocations();
    } catch (err) {
      showToast(err.message || 'Failed to update location', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectOfficeToEdit = (office) => {
    setFormData({
      id: office.id,
      officeName: office.officeName,
      latitude: String(office.latitude),
      longitude: String(office.longitude),
      allowedRadiusMeters: String(office.allowedRadiusMeters || 100),
      active: office.active ?? true,
    });
    setLocationDetected(false);
  };

  const handleAddNewOffice = () => {
    setFormData({
      id: null,
      officeName: 'New Branch Office',
      latitude: '37.7749',
      longitude: '-122.4194',
      allowedRadiusMeters: '100',
      active: true,
    });
    setLocationDetected(false);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Office Geofencing & Perimeter Configuration
          </h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Configure physical office GPS coordinates and allowed check-in radius. Employees must be physically inside this radius during attendance verification.
          </p>
        </div>

        <button
          onClick={handleAddNewOffice}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-white text-xs font-bold transition shadow-sm hover:scale-105"
          style={{
            background: 'var(--accent-gradient)',
          }}
        >
          <Plus className="w-4 h-4" />
          <span>New Location</span>
        </button>
      </div>

      {/* Geofence Status Banner */}
      <div
        className="glass-card rounded-2xl p-5 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-glass-card)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-emerald-50 text-emerald-700 border border-emerald-100">
                Geofence Verification Enforced
              </span>
              <span className="text-xs font-bold font-mono text-indigo-600">
                ±{formData.allowedRadiusMeters || 100}m Tolerance
              </span>
            </div>
            <h3 className="text-base font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>
              Active Perimeter: {formData.officeName || 'HQ Office'}
            </h3>
            <p className="text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>
              Lat: {formData.latitude || '0.000000'} • Lon: {formData.longitude || '0.000000'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {formData.active ? (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Perimeter Active</span>
            </span>
          ) : (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-500 border border-rose-500/20 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>Perimeter Disabled</span>
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left: Office Locations List */}
        <div
          className="glass-card rounded-2xl p-5 border space-y-3"
          style={{
            backgroundColor: 'var(--bg-glass-card)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
              Configured Locations ({offices.length})
            </span>
            <button
              onClick={fetchOfficeLocations}
              className="p-1 rounded hover:bg-[var(--accent-light)] transition"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} style={{ color: 'var(--text-secondary)' }} />
            </button>
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto">
            {offices.length === 0 ? (
              <p className="text-xs py-4 text-center" style={{ color: 'var(--text-muted)' }}>
                No office locations saved
              </p>
            ) : (
              offices.map((loc) => {
                const isSelected = formData.id === loc.id;
                return (
                  <div
                    key={loc.id}
                    onClick={() => handleSelectOfficeToEdit(loc)}
                    className={`p-3 rounded-xl border cursor-pointer transition text-xs space-y-1 ${
                      isSelected ? 'ring-2 ring-indigo-600' : 'hover:bg-slate-50'
                    }`}
                    style={{
                      backgroundColor: isSelected ? 'var(--accent-light)' : 'var(--input-bg)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                        {loc.officeName}
                      </span>
                      {loc.active ? (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600">
                          Active
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-500">
                          Inactive
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                      Radius: {loc.allowedRadiusMeters || 100}m
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Geofence Configuration Form */}
        <div
          className="md:col-span-2 glass-panel rounded-2xl p-6 border space-y-5"
          style={{
            backgroundColor: 'var(--bg-glass)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              {formData.id ? `Edit Location: ${formData.officeName}` : 'Add New Office Geofence'}
            </h3>
            
            {/* Prominent Use My Current Location button */}
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={detectingGps}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-sm ${
                locationDetected
                  ? 'bg-emerald-500/15 text-emerald-700 border border-emerald-500/30'
                  : 'text-white'
              }`}
              style={{
                background: locationDetected ? undefined : 'var(--accent-gradient)',
              }}
              title="Detect and populate GPS coordinates using your current browser location"
            >
              <Compass className={`w-4 h-4 ${detectingGps ? 'animate-spin' : ''}`} />
              <span>
                {detectingGps
                  ? 'Detecting Location...'
                  : locationDetected
                  ? 'Location Detected'
                  : 'Use My Current Location'}
              </span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Office Name / Facility Title *
              </label>
              <input
                type="text"
                required
                value={formData.officeName}
                onChange={(e) => setFormData({ ...formData, officeName: e.target.value })}
                placeholder="e.g. Headquarters Campus - Main Facility"
                className="w-full px-3 py-2 rounded-xl focus:outline-none"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  color: 'var(--input-text)',
                  borderColor: 'var(--input-border)',
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Latitude *
                </label>
                <input
                  type="number"
                  step="0.000001"
                  required
                  value={formData.latitude}
                  onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                  placeholder="e.g. 11.0168"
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
                  Longitude *
                </label>
                <input
                  type="number"
                  step="0.000001"
                  required
                  value={formData.longitude}
                  onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                  placeholder="e.g. 76.9558"
                  className="w-full px-3 py-2 rounded-xl font-mono focus:outline-none"
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    color: 'var(--input-text)',
                    borderColor: 'var(--input-border)',
                  }}
                />
              </div>
            </div>

            {/* Quick helper action row under coordinates */}
            <div className="flex items-center justify-between p-2.5 rounded-xl border bg-slate-50/60" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                <span>
                  {locationAccuracy
                    ? `GPS Accuracy: ±${locationAccuracy} meters`
                    : 'Click "Use My Current Location" to auto-populate GPS coordinates'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={detectingGps}
                className="px-2.5 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition disabled:opacity-50"
              >
                {detectingGps ? 'Detecting Location...' : 'Use My Current Location'}
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Geofence Radius (Meters) *
                </label>
                <span className="font-mono font-bold text-indigo-600">
                  {formData.allowedRadiusMeters || 100} meters
                </span>
              </div>
              <input
                type="number"
                min="10"
                max="5000"
                required
                value={formData.allowedRadiusMeters}
                onChange={(e) => setFormData({ ...formData, allowedRadiusMeters: e.target.value })}
                placeholder="100"
                className="w-full px-3 py-2 rounded-xl font-mono focus:outline-none"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  color: 'var(--input-text)',
                  borderColor: 'var(--input-border)',
                }}
              />
              <span className="text-[11px] mt-1 block" style={{ color: 'var(--text-muted)' }}>
                Recommended: 50m – 150m for multi-floor corporate office buildings.
              </span>
            </div>

            {/* Active / Inactive Status Toggle */}
            <div className="pt-2">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.active}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-0"
                />
                <span className="font-semibold text-xs" style={{ color: 'var(--text-primary)' }}>
                  Set as Active Geofence Area (Enforced during check-in)
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-md transition hover:scale-105 disabled:opacity-50"
                style={{
                  background: 'var(--accent-gradient)',
                }}
              >
                <Save className="w-4 h-4" />
                <span>{submitting ? 'Saving Coordinates...' : 'Save Geofence Settings'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default OfficeLocationSettings;
