// AttendFlow Single Fixed Premium Theme Constants
export const APP_THEME = {
  id: 'ENTERPRISE_NAVY',
  name: 'Enterprise Navy & Violet',
  primary: '#0F172A',
  secondary: '#4F46E5',
  accent: '#7C3AED',
  background: '#F8FAFC',
  card: '#FFFFFF',
  text: '#0F172A',
  secondaryText: '#475569',
  border: '#E2E8F0',
};

// Cohesive charts palette: Deep Navy, Indigo, Violet, Purple, Amber, Crimson
export const CHART_COLORS = [
  '#4F46E5', // Indigo (Present)
  '#6366F1', // Violet
  '#F59E0B', // Amber (Late)
  '#EF4444', // Crimson (Absent)
  '#8B5CF6', // Purple (On Leave)
  '#1E293B', // Deep Slate
];

export const STATUS_COLORS = {
  ACTIVE: { bg: '#EEF2FF', text: '#4338CA', border: '#C7D2FE' },
  INACTIVE: { bg: '#F1F5F9', text: '#64748B', border: '#CBD5E1' },
  PRESENT: { bg: '#ECFDF5', text: '#059669', border: '#A7F3D0' },
  ABSENT: { bg: '#FEF2F2', text: '#DC2626', border: '#FECACA' },
  LATE: { bg: '#FFFBEB', text: '#D97706', border: '#FDE68A' },
  ON_LEAVE: { bg: '#F5F3FF', text: '#7C3AED', border: '#DDD6FE' },
  PENDING: { bg: '#FFF7ED', text: '#EA580C', border: '#FED7AA' },
  APPROVED: { bg: '#ECFDF5', text: '#059669', border: '#A7F3D0' },
  REJECTED: { bg: '#FEF2F2', text: '#DC2626', border: '#FECACA' },
  FACE_REGISTERED: { bg: '#EEF2FF', text: '#4F46E5', border: '#C7D2FE' },
  FACE_NOT_REGISTERED: { bg: '#FFF1F2', text: '#E11D48', border: '#FECDD3' },
};
