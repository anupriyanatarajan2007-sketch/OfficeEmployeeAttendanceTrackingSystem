import React, { useState, useEffect } from 'react';
import {
  CalendarDays,
  Plus,
  Edit2,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  PowerOff,
  CheckCircle2,
} from 'lucide-react';
import holidayApi from '../../api/holidayApi';
import Modal from '../../components/common/Modal';
import { useNotification } from '../../context/NotificationContext';

export const HolidayList = () => {
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterView, setFilterView] = useState('ALL'); // 'ALL', 'UPCOMING', 'ACTIVE', 'INACTIVE'

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState(null);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useNotification();

  const fetchHolidays = async () => {
    setLoading(true);
    try {
      const res = await holidayApi.getAll();
      if (res && res.data) {
        setHolidays(res.data);
      }
    } catch (err) {
      console.error('Failed to load company holidays:', err);
      showToast('Failed to load holidays', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHolidays();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        holidayName: name,
        holidayDate: date,
        description,
        active: editingHoliday ? editingHoliday.active : true,
      };

      if (editingHoliday) {
        await holidayApi.update(editingHoliday.id, payload);
        showToast('Holiday updated successfully', 'success');
      } else {
        await holidayApi.create(payload);
        showToast('Holiday registered to corporate calendar', 'success');
      }

      setShowModal(false);
      setEditingHoliday(null);
      setName('');
      setDate('');
      setDescription('');
      fetchHolidays();
    } catch (err) {
      showToast(err.message || 'Failed to save holiday', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (h) => {
    setEditingHoliday(h);
    setName(h.holidayName);
    setDate(h.holidayDate);
    setDescription(h.description || '');
    setShowModal(true);
  };

  const handleDeactivate = async (id, holidayName) => {
    try {
      await holidayApi.deactivate(id);
      showToast(`Holiday "${holidayName}" deactivated`, 'info');
      fetchHolidays();
    } catch (err) {
      showToast(err.message || 'Failed to deactivate holiday', 'error');
    }
  };

  const handleActivate = async (id, holidayName) => {
    try {
      await holidayApi.activate(id);
      showToast(`Holiday "${holidayName}" activated`, 'success');
      fetchHolidays();
    } catch (err) {
      showToast(err.message || 'Failed to activate holiday', 'error');
    }
  };

  // Helper to determine relative countdown string
  const getRelativeDayLabel = (holidayDateStr) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(holidayDateStr + 'T00:00:00');
    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return { text: 'Today', status: 'TODAY' };
    if (diffDays === 1) return { text: 'Tomorrow', status: 'TOMORROW' };
    if (diffDays > 1 && diffDays <= 7) return { text: `In ${diffDays} days`, status: 'SOON' };
    if (diffDays > 7) return { text: `In ${diffDays} days`, status: 'UPCOMING' };
    return { text: `${Math.abs(diffDays)} days ago`, status: 'PAST' };
  };

  const todayStr = new Date().toISOString().split('T')[0];

  const upcomingHolidays = holidays
    .filter((h) => h.active && h.holidayDate >= todayStr)
    .sort((a, b) => a.holidayDate.localeCompare(b.holidayDate));

  const activeHolidays = holidays.filter((h) => h.active);
  const inactiveHolidays = holidays.filter((h) => !h.active);

  let displayedHolidays = holidays;
  if (filterView === 'UPCOMING') {
    displayedHolidays = upcomingHolidays;
  } else if (filterView === 'ACTIVE') {
    displayedHolidays = activeHolidays;
  } else if (filterView === 'INACTIVE') {
    displayedHolidays = inactiveHolidays;
  } else {
    displayedHolidays = holidays;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Company Holidays & Corporate Calendar
          </h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Configure official corporate holidays. Active holidays are automatically exempted from automated absent marking.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Tab Filter */}
          <div
            className="flex rounded-xl p-1 border text-xs flex-wrap"
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <button
              onClick={() => setFilterView('ALL')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                filterView === 'ALL' ? 'text-white shadow-sm' : ''
              }`}
              style={{
                backgroundColor: filterView === 'ALL' ? 'var(--accent-color)' : 'transparent',
                color: filterView === 'ALL' ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              All ({holidays.length})
            </button>
            <button
              onClick={() => setFilterView('UPCOMING')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                filterView === 'UPCOMING' ? 'text-white shadow-sm' : ''
              }`}
              style={{
                backgroundColor: filterView === 'UPCOMING' ? 'var(--accent-color)' : 'transparent',
                color: filterView === 'UPCOMING' ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              Upcoming ({upcomingHolidays.length})
            </button>
            <button
              onClick={() => setFilterView('ACTIVE')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                filterView === 'ACTIVE' ? 'text-white shadow-sm' : ''
              }`}
              style={{
                backgroundColor: filterView === 'ACTIVE' ? 'var(--accent-color)' : 'transparent',
                color: filterView === 'ACTIVE' ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              Active ({activeHolidays.length})
            </button>
            <button
              onClick={() => setFilterView('INACTIVE')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                filterView === 'INACTIVE' ? 'text-white shadow-sm' : ''
              }`}
              style={{
                backgroundColor: filterView === 'INACTIVE' ? 'var(--accent-color)' : 'transparent',
                color: filterView === 'INACTIVE' ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              Inactive ({inactiveHolidays.length})
            </button>
          </div>

          <button
            onClick={() => {
              setEditingHoliday(null);
              setName('');
              setDate('');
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
            <span>Add Holiday</span>
          </button>
        </div>
      </div>

      {/* Featured Next Upcoming Active Holiday Banner */}
      {upcomingHolidays.length > 0 && (
        <div
          className="glass-card rounded-2xl p-5 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          style={{
            backgroundColor: 'var(--bg-glass-card)',
            borderColor: 'var(--accent-color)',
          }}
        >
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-purple-500/15 text-purple-400 border border-purple-500/30">
                  Next Official Holiday
                </span>
                <span className="text-xs font-bold font-mono text-indigo-600">
                  {getRelativeDayLabel(upcomingHolidays[0].holidayDate).text}
                </span>
              </div>
              <h3 className="text-base font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {upcomingHolidays[0].holidayName} — {upcomingHolidays[0].holidayDate}
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {upcomingHolidays[0].description || 'Corporate wide holiday observance.'}
              </p>
            </div>
          </div>

          <div className="text-xs px-3 py-1.5 rounded-xl border flex items-center gap-1.5" style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Exempt from Attendance Calculations</span>
          </div>
        </div>
      )}

      {/* Holidays Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-3 text-center py-12 text-xs" style={{ color: 'var(--text-muted)' }}>
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
            Loading company holiday calendar...
          </div>
        ) : displayedHolidays.length === 0 ? (
          <div className="col-span-3 text-center py-12 text-xs" style={{ color: 'var(--text-muted)' }}>
            {filterView === 'UPCOMING'
              ? 'No upcoming active holidays scheduled. Switch to "All" or "Active" to view corporate calendar.'
              : filterView === 'INACTIVE'
              ? 'No inactive holidays found.'
              : 'No holidays registered. Click "Add Holiday" to register official calendar events.'}
          </div>
        ) : (
          displayedHolidays.map((h) => {
            const rel = getRelativeDayLabel(h.holidayDate);
            const isPast = rel.status === 'PAST';

            return (
              <div
                key={h.id}
                className="glass-card-interactive rounded-2xl p-5 space-y-3 relative flex flex-col justify-between"
                style={{
                  backgroundColor: 'var(--bg-glass-card)',
                  borderColor: 'var(--border-subtle)',
                  opacity: !h.active ? 0.75 : isPast ? 0.85 : 1,
                }}
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                      <CalendarDays className="w-5 h-5" />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openEdit(h)}
                        title="Edit Holiday"
                        className="p-1.5 rounded-lg border transition hover:bg-[var(--accent-light)]"
                        style={{
                          backgroundColor: 'var(--input-bg)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      {h.active ? (
                        <button
                          onClick={() => handleDeactivate(h.id, h.holidayName)}
                          title="Deactivate Holiday"
                          className="px-2 py-1 rounded-lg border transition bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border-rose-500/20 flex items-center gap-1 text-[11px] font-bold"
                        >
                          <PowerOff className="w-3.5 h-3.5" />
                          <span>Deactivate</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handleActivate(h.id, h.holidayName)}
                          title="Activate Holiday"
                          className="px-2 py-1 rounded-lg border transition bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border-emerald-500/20 flex items-center gap-1 text-[11px] font-bold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Activate</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-purple-400 font-bold">
                        {h.holidayDate}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          !h.active
                            ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                            : isPast
                            ? 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                            : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                        }`}
                      >
                        {!h.active ? 'INACTIVE' : rel.text}
                      </span>
                    </div>

                    <h3 className="text-base font-bold mt-1" style={{ color: 'var(--text-primary)' }}>
                      {h.holidayName}
                    </h3>
                    <p className="text-xs mt-1 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                      {h.description || 'Public official holiday'}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t flex items-center justify-between text-[11px]" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                  <span>Automated Absent Exemption</span>
                  <span className={h.active ? 'text-emerald-500 font-semibold' : 'text-slate-400 font-semibold'}>
                    {h.active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Holiday Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingHoliday ? 'Edit Corporate Holiday' : 'Register Corporate Holiday'}
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Holiday Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Independence Day"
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
              Holiday Date *
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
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
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional notes or holiday description..."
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
              {submitting ? 'Saving...' : editingHoliday ? 'Update Holiday' : 'Add Holiday'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default HolidayList;
