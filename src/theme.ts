// Semua warna dan font di satu tempat, mengikuti prototype hi-fi di report:
// dasar hijau, merah hanya untuk Hoax, Reject dan emergency (Nielsen 3.3.8).

export const theme = {
  font: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  primary: '#1F9D55', // tombol utama, Me too
  primaryDeep: '#137A40', // ujung gradien tombol utama
  primaryText: '#FFFFFF',
  primarySoft: '#E3F8EB', // header dan latar mint seperti di prototype
  text: '#0F1A14',
  textMuted: '#64748B',
  surface: '#FFFFFF',
  background: '#F3F6F4',
  border: '#E4EAE6',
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
