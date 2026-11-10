import React, { useState, useEffect } from 'react';
import { Calendar, Clock, RefreshCw, Filter } from 'lucide-react';
import attendanceApi from '../../api/attendanceApi';
import Badge from '../../components/common/Badge';

export const MyAttendance = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const fetchRecords = async (pageNum = 0) => {
    setLoading(true);
    try {
      const res = await attendanceApi.getMyAttendance({ page: pageNum, size: 12 });
      if (res && res.data) {
        setRecords(res.data.content || []);
        setTotalPages(res.data.totalPages || 1);
        setPage(pageNum);
      }
    } catch (err) {
      console.error('Failed to fetch attendance history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords(0);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">My Attendance History</h1>
          <p className="text-xs text-slate-500 mt-0.5">Complete log of your daily attendance, working durations, and verification stamps</p>
        </div>
        <button
          onClick={() => fetchRecords(page)}
          className="btn-secondary flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-500">
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Date</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Shift</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Check-In</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Check-Out</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Work Hours</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Status</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Late</th>
                <th className="p-3.5 font-semibold uppercase text-[10px] tracking-wider">Overtime</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-xs text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    Loading attendance history...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-xs text-slate-400">
                    No attendance records found
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3.5 font-medium text-slate-900 font-mono">{r.date}</td>
                    <td className="p-3.5 text-slate-600">{r.shiftName || 'General'}</td>
                    <td className="p-3.5 font-mono text-slate-700">{r.checkInTime || '-'}</td>
                    <td className="p-3.5 font-mono text-slate-700">{r.checkOutTime || '-'}</td>
                    <td className="p-3.5 font-mono text-slate-800 font-semibold">
                      {r.workingMinutes > 0
                        ? `${Math.floor(r.workingMinutes / 60)}h ${r.workingMinutes % 60}m`
                        : '-'}
                    </td>
                    <td className="p-3.5">
                      <Badge status={r.status} />
                    </td>
                    <td className="p-3.5">
                      {r.lateMinutes > 0 ? (
                        <span className="text-amber-700 font-bold font-mono">{r.lateMinutes}m</span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="p-3.5">
                      {r.overtimeMinutes > 0 ? (
                        <span className="text-indigo-700 font-bold font-mono">+{r.overtimeMinutes}m</span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex justify-between items-center text-xs text-slate-500">
            <span>
              Page {page + 1} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={page === 0}
                onClick={() => fetchRecords(page - 1)}
                className="btn-secondary px-3 py-1.5 rounded-lg text-xs disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages - 1}
                onClick={() => fetchRecords(page + 1)}
                className="btn-secondary px-3 py-1.5 rounded-lg text-xs disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyAttendance;
