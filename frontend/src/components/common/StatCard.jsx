import React from 'react';

/**
 * Premium Enterprise KPI Card
 * Clean white card, deep navy/slate typography, subtle violet accent.
 */
export const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  accent = 'indigo',
}) => {
  const accentStyles = {
    indigo: {
      iconBg: 'bg-indigo-50 border-indigo-100 text-indigo-600',
      bar: 'bg-indigo-600',
    },
    violet: {
      iconBg: 'bg-violet-50 border-violet-100 text-violet-600',
      bar: 'bg-violet-600',
    },
    navy: {
      iconBg: 'bg-slate-100 border-slate-200 text-slate-800',
      bar: 'bg-slate-900',
    },
    amber: {
      iconBg: 'bg-amber-50 border-amber-100 text-amber-700',
      bar: 'bg-amber-500',
    },
    rose: {
      iconBg: 'bg-rose-50 border-rose-100 text-rose-700',
      bar: 'bg-rose-500',
    },
    emerald: {
      iconBg: 'bg-emerald-50 border-emerald-100 text-emerald-700',
      bar: 'bg-emerald-600',
    },
  };

  const style = accentStyles[accent] || accentStyles.indigo;

  return (
    <div className="glass-card-interactive bg-white rounded-2xl p-5 border border-slate-200 shadow-xs relative overflow-hidden flex flex-col justify-between group">
      {/* Subtle top indicator bar */}
      <div className={`absolute top-0 left-0 right-0 h-0.5 opacity-0 group-hover:opacity-100 transition-opacity ${style.bar}`} />

      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            {title}
          </p>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
            {value}
          </div>
          {subtitle && (
            <p className="text-[11px] text-slate-400 font-medium pt-0.5">
              {subtitle}
            </p>
          )}
        </div>

        <div className={`p-2.5 rounded-xl border flex-shrink-0 transition-transform group-hover:scale-105 ${style.iconBg}`}>
          {Icon && <Icon className="w-5 h-5" />}
        </div>
      </div>

      {trend && (
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center text-xs">
          <span
            className={`font-semibold mr-1.5 ${
              trend.positive ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {trend.value}
          </span>
          <span className="text-slate-500 text-[11px]">{trend.label}</span>
        </div>
      )}
    </div>
  );
};

export default StatCard;
