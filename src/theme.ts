// Semua warna dan font di satu tempat, mengikuti prototype hi-fi di report:
// dasar hijau, merah hanya untuk Hoax, Reject dan emergency (Nielsen 3.3.8).

export const theme = {
  font: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  primary: '#1F9D55', // tombol utama, Me too
  primaryText: '#FFFFFF',
  primarySoft: '#DDF7E7', // header dan latar mint seperti di prototype
  text: '#1A1A1A',
  textMuted: '#6B7280',
  surface: '#FFFFFF',
  background: '#F1F5F2',
  border: '#E2E8E4',
  danger: '#DC2626', // Hoax, Reject, emergency
  warning: '#D97706',
};

export type Status = 'Submitted' | 'Under Review' | 'In Progress' | 'Resolved' | 'Rejected';

export const STATUSES: Status[] = ['Submitted', 'Under Review', 'In Progress', 'Resolved', 'Rejected'];

// Warna chip dan pin per status (FR6, FR10)
export const statusColor: Record<Status, string> = {
  Submitted: '#6B7280',
  'Under Review': '#D97706',
  'In Progress': '#2563EB',
  Resolved: '#1F9D55',
  Rejected: '#DC2626',
};

// Tingkat keparahan (FR21), label dan warna seperti di screen Report 2
export type Seriousness = 'Low' | 'Moderate' | 'High';
export const SERIOUSNESS: Seriousness[] = ['Low', 'Moderate', 'High'];
export const seriousnessColor: Record<Seriousness, string> = {
  Low: '#86E3A4',
  Moderate: '#F5E663',
  High: '#F87171',
};
export const seriousnessHint: Record<Seriousness, string> = {
  Low: 'Low: minor, no one is at risk.',
  Moderate: 'Moderate: affects travel, but the road is passable.',
  High: 'High: someone could get hurt now.',
};
