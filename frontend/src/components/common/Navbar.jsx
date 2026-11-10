import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  LogOut,
  Shield,
  Search,
  ChevronDown,
  User,
  CheckCheck,
  FileEdit,
  Menu,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';

export const Navbar = ({ onToggleSidebar }) => {
  const { user, logout, isAdmin, isHr } = useAuth();
  const { unreadCount, notifications, fetchNotifications, markAsRead, markAllAsRead } = useNotification();
  const location = useLocation();
  const navigate = useNavigate();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Compute breadcrumbs and page title based on current location
  const getPageMeta = (pathname) => {
    const routeMap = {
      '/dashboard': { section: 'Overview', title: 'Dashboard' },
      '/attendance/check-in': { section: 'Attendance', title: 'Check-In Wizard' },
      '/attendance/check-out': { section: 'Attendance', title: 'Shift Check-Out' },
      '/attendance/my': { section: 'Attendance', title: 'My Attendance' },
      '/attendance/manage': { section: 'Attendance', title: 'Attendance Records' },
      '/profile': { section: 'Account', title: 'My Profile' },
      '/profile-requests': { section: 'People', title: 'Profile Requests' },
      '/employees': { section: 'People', title: 'Employee Directory' },
      '/departments': { section: 'Organization', title: 'Departments' },
      '/shifts': { section: 'Organization', title: 'Shift Policies' },
      '/holidays': { section: 'Organization', title: 'Company Holidays' },
      '/leaves/my': { section: 'Leaves', title: 'My Leaves' },
      '/leaves/requests': { section: 'Leaves', title: 'Leave Requests' },
      '/anomalies': { section: 'Security', title: 'Anomaly Center' },
      '/audit-logs': { section: 'Security', title: 'System Audit Logs' },
      '/reports': { section: 'Analytics', title: 'Reports & Exports' },
      '/office-location': { section: 'Office', title: 'Office Geofencing' },
      '/qr/live': { section: 'Office', title: 'Live Kiosk QR' },
      '/admin-management': { section: 'Security', title: 'Admin Management' },
      '/hr-management': { section: 'Security', title: 'HR Management' },
      '/notifications': { section: 'System', title: 'Notifications' },
    };

    return routeMap[pathname] || { section: 'Portal', title: 'AttendFlow' };
  };

  const meta = getPageMeta(location.pathname);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    if (isAdmin || isHr) {
      navigate(`/employees?search=${encodeURIComponent(searchQuery)}`);
    } else {
      navigate(`/attendance/my`);
    }
  };

  const roleLabel = isAdmin ? 'System Admin' : isHr ? 'HR Officer' : 'Employee';

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between transition-colors shadow-2xs">
      {/* Left: Mobile Toggle + Breadcrumb & Page Title */}
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition lg:hidden"
            title="Toggle Sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div className="flex flex-col">
          {/* Breadcrumb */}
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <span>{meta.section}</span>
            <ChevronRight className="w-3 h-3 text-slate-300" />
            <span className="text-slate-600 font-semibold">{meta.title}</span>
          </div>
          <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-none mt-0.5">
            {meta.title}
          </h1>
        </div>
      </div>

      {/* Center: Search Bar */}
      <div className="hidden md:flex items-center max-w-xs lg:max-w-sm w-full mx-4">
        <form onSubmit={handleSearchSubmit} className="relative w-full">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search directory, records, logs..."
            className="w-full pl-9 pr-8 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition"
          />
          <kbd className="hidden lg:inline-flex absolute right-2.5 top-2 px-1.5 py-0.5 text-[9px] font-mono text-slate-400 bg-slate-200/60 rounded">
            /
          </kbd>
        </form>
      </div>

      {/* Right Controls: Notifications & User Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Notifications Popover */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => {
              if (!showNotifications) {
                fetchNotifications();
              }
              setShowNotifications(!showNotifications);
            }}
            aria-label="Notifications"
            className={`p-2 rounded-xl relative transition ${
              showNotifications
                ? 'bg-indigo-50 text-indigo-600'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Bell className="w-4.5 h-4.5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-88 bg-white rounded-2xl border border-slate-200 shadow-xl p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.2 bg-indigo-50 text-indigo-600 text-[10px] font-semibold rounded-full border border-indigo-100">
                      {unreadCount} unread
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-[11px] flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700 transition"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 py-1">
                {notifications.length === 0 ? (
                  <p className="text-xs text-center py-8 text-slate-400">
                    No new notifications
                  </p>
                ) : (
                  notifications.map((n) => {
                    const isItemRead = n.isRead !== undefined ? n.isRead : !!n.read;
                    return (
                      <div
                        key={n.id}
                        onClick={() => !isItemRead && markAsRead(n.id)}
                        className={`py-2.5 px-2 rounded-xl cursor-pointer transition text-xs ${
                          isItemRead
                            ? 'hover:bg-slate-50 text-slate-600'
                            : 'bg-indigo-50/50 hover:bg-indigo-50 text-slate-900 font-medium'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2">
                          <span className="font-semibold text-slate-900">{n.title}</span>
                          {!isItemRead && (
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 mt-1 flex-shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          {n.message}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div className="relative pl-1 sm:pl-2 border-l border-slate-200" ref={profileRef}>
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-2.5 p-1 rounded-xl hover:bg-slate-100 transition group cursor-pointer"
          >
            {/* Avatar with deep navy / violet accent */}
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-slate-900 to-indigo-700 text-white flex items-center justify-center text-xs font-bold shadow-xs">
              {user?.employeeName ? user.employeeName[0].toUpperCase() : user?.username?.[0]?.toUpperCase() || 'U'}
            </div>

            <div className="hidden sm:block text-left">
              <p className="text-xs font-bold text-slate-900 leading-tight group-hover:text-indigo-600 transition-colors">
                {user?.employeeName || user?.username}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] font-semibold text-slate-500">
                  {roleLabel}
                </span>
                {user?.department && (
                  <>
                    <span className="text-[9px] text-slate-300">•</span>
                    <span className="text-[10px] text-slate-400 truncate max-w-[90px]">
                      {user.department}
                    </span>
                  </>
                )}
              </div>
            </div>

            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                showProfileMenu ? 'rotate-180 text-indigo-600' : ''
              }`}
            />
          </button>

          {/* Profile Dropdown */}
          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-2 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-900">
                  {user?.employeeName || user?.username}
                </p>
                <p className="text-[10px] text-slate-400 font-mono truncate">
                  {user?.email || (user?.employeeCode ? `ID: ${user.employeeCode}` : user?.username)}
                </p>
                <span className="inline-block mt-1 text-[9px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {roleLabel}
                </span>
              </div>

              <div className="py-1 space-y-0.5">
                <Link
                  to="/profile"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 transition"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>My Profile</span>
                </Link>

                <Link
                  to="/profile-requests"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 transition"
                >
                  <FileEdit className="w-3.5 h-3.5" />
                  <span>Profile Requests</span>
                </Link>
              </div>

              <div className="pt-1 border-t border-slate-100">
                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
