import React, { useEffect } from 'react';
import { Bell, CheckCheck, RefreshCw } from 'lucide-react';
import { useNotification } from '../../context/NotificationContext';

export const NotificationPage = () => {
  const { notifications, fetchNotifications, markAsRead, markAllAsRead } = useNotification();

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Notification Center</h1>
          <p className="text-xs text-slate-500 mt-0.5">Real-time attendance alerts, leave review status, and system notices</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={markAllAsRead}
            className="btn-secondary flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold"
          >
            <CheckCheck className="w-3.5 h-3.5 text-indigo-600" />
            <span>Mark All Read</span>
          </button>
          <button
            onClick={fetchNotifications}
            className="btn-secondary p-2 rounded-xl"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4 text-slate-600" />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden divide-y divide-slate-100">
        {notifications.length === 0 ? (
          <div className="text-center py-16 text-slate-400 text-xs space-y-2">
            <Bell className="w-8 h-8 text-slate-300 mx-auto" />
            <p>No notifications at this time</p>
          </div>
        ) : (
          notifications.map((n) => {
            const isItemRead = n.isRead !== undefined ? n.isRead : !!n.read;
            return (
              <div
                key={n.id}
                onClick={() => !isItemRead && markAsRead(n.id)}
                className={`p-4 transition cursor-pointer flex items-start justify-between gap-4 ${
                  isItemRead ? 'opacity-65 hover:bg-slate-50' : 'bg-indigo-50/40 hover:bg-indigo-50/70'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {!isItemRead && <span className="w-2 h-2 rounded-full bg-indigo-600 flex-shrink-0" />}
                    <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                  </div>
                  <p className="text-xs text-slate-600">{n.message}</p>
                  <span className="text-[10px] text-slate-400 font-mono block pt-1">
                    {n.createdAt ? n.createdAt.replace('T', ' ').substring(0, 19) : ''}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default NotificationPage;
