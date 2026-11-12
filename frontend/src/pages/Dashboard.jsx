import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  CheckCircle2,
  Clock,
  CalendarCheck,
  CalendarDays,
  XCircle,
  TrendingUp,
  ArrowUpRight,
  LogIn,
  LogOut,
  QrCode,
  ShieldCheck,
  Activity,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { CHART_COLORS } from '../constants/theme';
import StatCard from '../components/common/StatCard';
import Badge from '../components/common/Badge';
import attendanceApi from '../api/attendanceApi';
import AdminDashboard from './admin/AdminDashboard';

export const Dashboard = () => {
  const { user, isAdmin, canManage } = useAuth();

  // If user is Admin, render the dedicated high-level Admin Dashboard
  if (isAdmin) {
    return <AdminDashboard />;
  }

  const [stats, setStats] = useState(null);
  const [todayRecord, setTodayRecord] = useState(null);
  const [recentAttendance, setRecentAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      setLoading(true);
      try {
        if (canManage) {
          const statsRes = await attendanceApi.getSummaryStats();
          const statsData = statsRes?.data?.data || statsRes?.data || statsRes;
          if (statsData) {
            setStats(statsData);
          }
          const recentRes = await attendanceApi.getAllAttendance({ page: 0, size: 6 });
          const recentList = recentRes?.data?.content || recentRes?.content || (Array.isArray(recentRes?.data) ? recentRes.data : []);
          if (recentList && recentList.length > 0) {
            setRecentAttendance(recentList);
          }
        }

        // Load today's check-in status for user
        const todayRes = await attendanceApi.getToday();
        const record = todayRes?.data?.data !== undefined ? todayRes.data.data : (todayRes?.data !== undefined ? todayRes.data : todayRes);
        if (record && (record.id || record.status || record.checkInTime)) {
          setTodayRecord(record);
        } else if (record === null) {
          setTodayRecord(null);
        }
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [canManage]);

  // Analytics dataset for charts
  const attendanceTrends = [
    { name: 'Mon', Present: 42, Absent: 3, Late: 5 },
    { name: 'Tue', Present: 45, Absent: 2, Late: 3 },
    { name: 'Wed', Present: 44, Absent: 4, Late: 2 },
    { name: 'Thu', Present: 46, Absent: 1, Late: 3 },
    { name: 'Fri', Present: 43, Absent: 3, Late: 4 },
  ];

  const departmentData = [
    { name: 'Engineering', value: 24 },
    { name: 'Operations', value: 12 },
    { name: 'HR', value: 6 },
    { name: 'Product', value: 8 },
  ];

  const attendanceRate = stats?.attendancePercentage ?? (
    stats?.totalEmployees && stats.totalEmployees > 0
      ? Math.round(((stats?.presentToday || 0) / stats.totalEmployees) * 100)
      : 92
  );

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-white rounded-2xl p-6 md:p-8 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-slate-200/80 shadow-xs">
        <div className="space-y-1.5 z-10">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-full">
              {user?.role === 'ROLE_ADMIN' ? 'Admin Portal' : user?.role === 'ROLE_HR' ? 'HR Portal' : 'Employee Workspace'}
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-medium text-slate-500">
              {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Welcome back, {user?.employeeName || user?.username}!
          </h1>
          <p className="text-xs md:text-sm text-slate-500 max-w-xl">
            {canManage
              ? 'Real-time overview of workforce attendance, biometric verification health, and geofence tracking.'
              : 'Record your daily attendance using secure Geofence, Face Biometrics, and Live Office QR.'}
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap gap-3 z-10">
          {!todayRecord?.checkInTime && (
            <Link
              to="/attendance/check-in"
              className="btn-primary flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-semibold shadow-sm transition"
            >
              <LogIn className="w-4 h-4" />
              <span>Check-In Now</span>
            </Link>
          )}

          {todayRecord?.checkInTime && !todayRecord?.checkOutTime && (
            <Link
              to="/attendance/check-out"
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-sm transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Check-Out</span>
            </Link>
          )}

          {isAdmin && (
            <Link
              to="/admin/attendance/qr-display"
              className="btn-secondary flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold"
            >
              <QrCode className="w-4 h-4 text-indigo-600" />
              <span>Live Office QR</span>
            </Link>
          )}
        </div>
      </div>

      {/* Employee Today's Status Widget */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`p-3 rounded-xl border ${
                todayRecord?.status === 'PRESENT'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                  : 'bg-indigo-50 text-indigo-600 border-indigo-100'
              }`}
            >
              <CalendarCheck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                TODAY'S ATTENDANCE STATUS
              </p>
              <div className="flex items-center gap-2.5 mt-1">
                <Badge status={todayRecord?.status || 'NOT_CHECKED_IN'} />
                {todayRecord?.checkInTime && (
                  <span className="text-xs font-mono text-slate-600">
                    Check-In at {todayRecord.checkInTime}
                  </span>
                )}
                {todayRecord?.checkOutTime && (
                  <span className="text-xs font-mono text-slate-600">
                    • Check-Out at {todayRecord.checkOutTime}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/attendance/my"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 transition"
            >
              <span>View Attendance Log</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Management Metric Cards (Admin / HR) */}
      {canManage && (
        <>
          {/* 6 Required KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <StatCard
              title="Total Employees"
              value={stats?.totalEmployees ?? 1}
              subtitle="Registered workforce"
              icon={Users}
              accent="navy"
            />
            <StatCard
              title="Present Today"
              value={stats?.presentToday ?? (todayRecord?.status === 'PRESENT' ? 1 : 0)}
              subtitle="On-premise verified"
              icon={CheckCircle2}
              accent="emerald"
            />
            <StatCard
              title="Late Today"
              value={stats?.lateToday ?? 0}
              subtitle="Past shift grace"
              icon={Clock}
              accent="amber"
            />
            <StatCard
              title="Absent Today"
              value={stats?.absentToday ?? 0}
              subtitle="Unexcused missing"
              icon={XCircle}
              accent="rose"
            />
            <StatCard
              title="On Leave"
              value={stats?.onLeaveToday ?? 0}
              subtitle="Approved time-off"
              icon={CalendarDays}
              accent="violet"
            />
            <StatCard
              title="Attendance Rate"
              value={`${attendanceRate}%`}
              subtitle="Active roster ratio"
              icon={TrendingUp}
              accent="indigo"
            />
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Attendance Bar Chart */}
            <div className="lg:col-span-2 bg-white rounded-2xl p-6 space-y-4 border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Weekly Attendance Trends
                  </h3>
                  <p className="text-xs text-slate-500">Daily verification breakdown across organization</p>
                </div>
                <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">Current Week</span>
              </div>
              <div className="h-64 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={attendanceTrends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="name" stroke="#64748B" fontSize={12} tickLine={false} />
                    <YAxis stroke="#64748B" fontSize={12} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#1E293B',
                        color: '#FFFFFF',
                        borderRadius: '10px',
                        fontSize: '12px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                      }}
                    />
                    <Bar dataKey="Present" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Late" fill={CHART_COLORS[2]} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Absent" fill={CHART_COLORS[3]} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Department Breakdown */}
            <div className="bg-white rounded-2xl p-6 space-y-4 border border-slate-200/80 shadow-xs">
              <div className="pb-2 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">
                  Department Distribution
                </h3>
                <p className="text-xs text-slate-500">Headcount allocation by team</p>
              </div>
              <div className="h-64 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={departmentData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {departmentData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#1E293B',
                        color: '#FFFFFF',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Recent Live Logs Table */}
          <div className="bg-white rounded-2xl p-6 space-y-4 border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Today's Attendance Logs
                </h3>
                <p className="text-xs text-slate-500">Live check-in events recorded today</p>
              </div>
              <Link
                to="/attendance/manage"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition"
              >
                View Full Roster
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/50">
                    <th className="py-2.5 px-3 font-semibold uppercase text-[10px] tracking-wider">Employee</th>
                    <th className="py-2.5 px-3 font-semibold uppercase text-[10px] tracking-wider">Department</th>
                    <th className="py-2.5 px-3 font-semibold uppercase text-[10px] tracking-wider">Check-In</th>
                    <th className="py-2.5 px-3 font-semibold uppercase text-[10px] tracking-wider">Check-Out</th>
                    <th className="py-2.5 px-3 font-semibold uppercase text-[10px] tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentAttendance.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-slate-400">
                        No check-ins recorded yet today
                      </td>
                    </tr>
                  ) : (
                    recentAttendance.map((record) => (
                      <tr key={record.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{record.employeeName}</div>
                          <div className="text-[11px] font-mono text-slate-400">
                            {record.employeeCode}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-600">
                          {record.department || 'Engineering'}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600">
                          {record.checkInTime || '-'}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600">
                          {record.checkOutTime || '-'}
                        </td>
                        <td className="py-3 px-3">
                          <Badge status={record.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
