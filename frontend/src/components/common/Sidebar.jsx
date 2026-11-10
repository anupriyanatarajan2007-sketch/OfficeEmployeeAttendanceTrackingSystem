import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  LogIn,
  LogOut,
  CalendarCheck,
  CalendarDays,
  Users,
  Building2,
  Clock,
  MapPin,
  QrCode,
  AlertTriangle,
  FileSpreadsheet,
  FileText,
  ShieldAlert,
  History,
  ShieldCheck,
  UserCheck,
  User,
  FileEdit,
  ChevronLeft,
  ChevronRight,
  Shield,
  Layers,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Sidebar = ({ isCollapsed: externalCollapsed, onToggleCollapse }) => {
  const { user, isAdmin, isHr } = useAuth();
  const [internalCollapsed, setInternalCollapsed] = useState(false);

  const collapsed = externalCollapsed !== undefined ? externalCollapsed : internalCollapsed;
  const toggleCollapse = onToggleCollapse || (() => setInternalCollapsed(!internalCollapsed));

  // Employee self-service links
  const employeeSelfServiceLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/profile', label: 'My Profile', icon: User },
    { to: '/attendance/check-in', label: 'Check-In Wizard', icon: LogIn },
    { to: '/attendance/check-out', label: 'Check-Out', icon: LogOut },
    { to: '/attendance/my', label: 'My Attendance', icon: History },
    { to: '/leaves/my', label: 'My Leaves', icon: CalendarDays },
  ];

  // HR Management links
  const hrManagementLinks = [
    { to: '/attendance/manage', label: 'Attendance Records', icon: CalendarCheck },
    { to: '/leaves/requests', label: 'Leave Requests', icon: FileText },
    { to: '/profile-requests', label: 'Profile Requests', icon: FileEdit },
    { to: '/employees', label: 'Employee Directory', icon: Users },
    { to: '/departments', label: 'Departments', icon: Building2 },
    { to: '/shifts', label: 'Shift Policies', icon: Clock },
    { to: '/holidays', label: 'Company Holidays', icon: CalendarDays },
    { to: '/anomalies', label: 'Anomaly Center', icon: AlertTriangle },
    { to: '/reports', label: 'Reports & Exports', icon: FileSpreadsheet },
  ];

  // Admin Portal Sections
  const adminSections = [
    {
      title: 'OVERVIEW',
      links: [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/profile', label: 'My Profile', icon: User },
      ],
    },
    {
      title: 'PEOPLE & ORG',
      links: [
        { to: '/employees', label: 'Employee Directory', icon: Users },
        { to: '/profile-requests', label: 'Profile Requests', icon: FileEdit },
        { to: '/departments', label: 'Departments', icon: Building2 },
        { to: '/shifts', label: 'Shift Policies', icon: Clock },
      ],
    },
    {
      title: 'ATTENDANCE',
      links: [
        { to: '/attendance/manage', label: 'Attendance Records', icon: CalendarCheck },
        { to: '/leaves/requests', label: 'Leave Requests', icon: FileText },
        { to: '/holidays', label: 'Company Holidays', icon: CalendarDays },
        { to: '/anomalies', label: 'Anomaly Center', icon: AlertTriangle },
      ],
    },
    {
      title: 'VERIFICATION',
      links: [
        { to: '/admin/attendance/qr-display', label: 'Office Common QR', icon: QrCode },
        { to: '/office-location', label: 'Office Geofencing', icon: MapPin },
      ],
    },
    {
      title: 'ANALYTICS',
      links: [
        { to: '/reports', label: 'Reports & Exports', icon: FileSpreadsheet },
      ],
    },
    {
      title: 'SECURITY',
      links: [
        { to: '/admin-management', label: 'Admin Management', icon: ShieldCheck },
        { to: '/hr-management', label: 'HR Management', icon: UserCheck },
        { to: '/audit-logs', label: 'Audit Logs', icon: ShieldAlert },
      ],
    },
  ];

  const renderNavSection = (title, links) => (
    <div key={title || 'section'} className="space-y-1 py-2">
      {title && !collapsed && (
        <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400/80 mb-1.5">
          {title}
        </p>
      )}
      {links.map((link) => {
        const Icon = link.icon;
        return (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/dashboard'}
            title={collapsed ? link.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all group relative ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold shadow-md shadow-indigo-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
              } ${collapsed ? 'justify-center px-2' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`w-4 h-4 flex-shrink-0 transition-transform group-hover:scale-105 ${
                    isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                {!collapsed && (
                  <span className="truncate">{link.label}</span>
                )}
                {/* Active indicator dot when collapsed */}
                {collapsed && isActive && (
                  <span className="absolute right-1.5 top-1.5 w-1.5 h-1.5 rounded-full bg-indigo-300" />
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </div>
  );

  const roleText = isAdmin ? 'System Admin' : isHr ? 'HR Console' : 'Employee';

  return (
    <aside
      className={`border-r flex flex-col flex-shrink-0 min-h-[calc(100vh-4rem)] p-3 overflow-y-auto transition-all duration-300 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
      style={{
        backgroundColor: '#0b132b',
        borderColor: '#1e293b',
      }}
    >
      {/* Brand Identity */}
      <div className="pb-3 mb-2 border-b border-slate-800">
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} px-1`}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/20 flex-shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            {!collapsed && (
              <div>
                <span className="text-sm font-black tracking-wider text-white uppercase block leading-none">
                  AttendFlow
                </span>
                <span className="text-[10px] text-indigo-400 font-semibold tracking-wide uppercase">
                  {roleText}
                </span>
              </div>
            )}
          </div>

          {!collapsed && (
            <button
              onClick={toggleCollapse}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title="Collapse Sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Navigation Links */}
      <div className="flex-1 space-y-0.5">
        {isAdmin ? (
          adminSections.map((sec) => renderNavSection(sec.title, sec.links))
        ) : (
          <>
            {renderNavSection('Self Service', employeeSelfServiceLinks)}
            {isHr && renderNavSection('HR Management', hrManagementLinks)}
          </>
        )}
      </div>

      {/* Sidebar Footer with Collapse Toggle & Status */}
      <div className="mt-3 pt-3 border-t border-slate-800 space-y-2">
        {collapsed ? (
          <button
            onClick={toggleCollapse}
            className="w-full py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center transition"
            title="Expand Sidebar"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <div className="bg-slate-900/80 rounded-xl p-2.5 border border-slate-800 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-slate-300 font-medium">Enterprise Online</span>
            </div>
            <span className="text-[10px] font-mono text-indigo-400 font-semibold">v3.0</span>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
