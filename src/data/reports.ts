import type { Seriousness, Status } from '../theme';

// Tujuh kategori tetap (FR5), dengan bahasa sehari-hari seperti di prototype (Nielsen 3.3.2)
export const CATEGORIES = [
  { key: 'road', label: 'Road or pothole', hint: 'Potholes, cracks or damaged road surfaces' },
  { key: 'streetlight', label: 'Streetlight', hint: 'Lights out, flickering or damaged poles' },
  { key: 'waste', label: 'Waste or illegal dumping', hint: 'Uncollected rubbish or dumped items' },
  { key: 'drain', label: 'Drain or flooding', hint: 'Blocked drains, overflowing water, flash floods' },
  { key: 'sidewalk', label: 'Sidewalk or crossing', hint: 'Uneven paving, broken curbs, faded crossings' },
  { key: 'facility', label: 'Public facility', hint: 'Parks, playgrounds, public toilets, bus stops' },
  { key: 'other', label: 'Other', hint: 'Anything that does not fit above' },
] as const;
export type CategoryKey = (typeof CATEGORIES)[number]['key'];
export const categoryLabel = (k: CategoryKey) => CATEGORIES.find((c) => c.key === k)!.label;

export interface StatusChange {
  status: Status;
  date: string; // YYYY-MM-DD
  note?: string;
}

export interface Comment {
  user: string;
  text: string;
}

export interface Report {
  id: string;
  title: string;
  note: string;
  category: CategoryKey;
  status: Status;
  seriousness: Seriousness;
  lng: number;
  lat: number;
  street: string;
  meToo: number;
  hoax: number;
  createdAt: string;
  history: StatusChange[];
  comments: Comment[];
  mine?: boolean;
  rejectReason?: string;
  forwardedTo?: string;
  mergedInto?: string;
}

// Pilot: Majlis Bandaraya Petaling Jaya (MBPJ)
export const AUTHORITY = 'Majlis Bandaraya Petaling Jaya (MBPJ)';
export const MBPJ_CENTER: [number, number] = [101.625, 3.115];

// Posisi "GPS" warga demo: Seksyen 14, Petaling Jaya
export const USER_LOCATION: [number, number] = [101.6365, 3.1085];
export const USER_STREET = 'Jalan 14/20, Seksyen 14';

const h = (...steps: [Status, string, string?][]): StatusChange[] =>
  steps.map(([status, date, note]) => ({ status, date, note }));

// Data DUMMY untuk demo. Bukan laporan asli.
export const initialReports: Report[] = [
  { id: 'MBPJ-1013', title: 'Pothole near the junction', note: 'Deep pothole by the traffic light, dangerous for motorcycles.', category: 'road', status: 'Submitted', seriousness: 'Moderate', lng: 101.6372, lat: 3.1091, street: 'Jalan 14/20, Seksyen 14', meToo: 5, hoax: 0, createdAt: '2026-12-04', history: h(['Submitted', '2026-12-04']), comments: [{ user: 'User 41', text: 'Still there this morning.' }] },
  { id: 'MBPJ-1001', title: 'Deep pothole on Jalan SS2/24', note: 'Cars swerve to avoid it, worse after rain.', category: 'road', status: 'Under Review', seriousness: 'High', lng: 101.6215, lat: 3.1182, street: 'Jalan SS2/24, SS2', meToo: 24, hoax: 0, createdAt: '2026-11-18', history: h(['Submitted', '2026-11-18'], ['Under Review', '2026-11-20']), comments: [{ user: 'User 69', text: 'I saw it too!' }, { user: 'User 67', text: "That's so annoying" }] },
  { id: 'MBPJ-1002', title: 'Three streetlights out', note: 'Completely dark since last week.', category: 'streetlight', status: 'In Progress', seriousness: 'Moderate', lng: 101.6382, lat: 3.1101, street: 'Jalan 14/1, Seksyen 14', meToo: 15, hoax: 1, createdAt: '2026-11-20', history: h(['Submitted', '2026-11-20'], ['Under Review', '2026-11-21'], ['In Progress', '2026-11-25']), comments: [], mine: true },
  { id: 'MBPJ-1003', title: 'Rubbish piling up behind shoplots', note: 'Not collected for five days, strong smell.', category: 'waste', status: 'Submitted', seriousness: 'Moderate', lng: 101.6225, lat: 3.1362, street: 'Jalan SS21/37, Damansara Utama', meToo: 31, hoax: 0, createdAt: '2026-11-27', history: h(['Submitted', '2026-11-27']), comments: [] },
  { id: 'MBPJ-1004', title: 'Blocked drain floods the road', note: 'Water overflows onto the road when it rains.', category: 'drain', status: 'Submitted', seriousness: 'High', lng: 101.5952, lat: 3.1043, street: 'Jalan SS7/2, Kelana Jaya', meToo: 18, hoax: 0, createdAt: '2026-11-29', history: h(['Submitted', '2026-11-29']), comments: [] },
  { id: 'MBPJ-1005', title: 'Broken paving near school', note: 'Loose paving, children trip over it.', category: 'sidewalk', status: 'Resolved', seriousness: 'Moderate', lng: 101.6335, lat: 3.1228, street: 'Jalan 17/29, Seksyen 17', meToo: 9, hoax: 0, createdAt: '2026-11-05', history: h(['Submitted', '2026-11-05'], ['Under Review', '2026-11-06'], ['In Progress', '2026-11-10'], ['Resolved', '2026-11-14']), comments: [] },
  { id: 'MBPJ-1006', title: 'Broken swing at playground', note: 'Swing chain snapped.', category: 'facility', status: 'Submitted', seriousness: 'Low', lng: 101.6152, lat: 3.1461, street: 'Jalan BU 6, Bandar Utama', meToo: 4, hoax: 0, createdAt: '2026-11-30', history: h(['Submitted', '2026-11-30']), comments: [] },
  { id: 'MBPJ-1007', title: 'Mattresses dumped on empty lot', note: 'Old mattresses and furniture left by the road.', category: 'waste', status: 'Under Review', seriousness: 'Moderate', lng: 101.5853, lat: 3.1528, street: 'Jalan PJU 5, Kota Damansara', meToo: 12, hoax: 0, createdAt: '2026-11-24', history: h(['Submitted', '2026-11-24'], ['Under Review', '2026-11-26']), comments: [] },
  { id: 'MBPJ-1008', title: 'Long crack in the left lane', note: 'Crack along the left lane.', category: 'road', status: 'Submitted', seriousness: 'Low', lng: 101.6531, lat: 3.0952, street: 'Jalan Gasing', meToo: 2, hoax: 7, createdAt: '2026-11-28', history: h(['Submitted', '2026-11-28']), comments: [{ user: 'User 12', text: 'I drive here daily, there is no crack.' }] },
  { id: 'MBPJ-1009', title: 'Faded zebra crossing', note: 'The lines are almost invisible.', category: 'sidewalk', status: 'Submitted', seriousness: 'Moderate', lng: 101.6342, lat: 3.1072, street: 'Jalan 14/22, Seksyen 14', meToo: 11, hoax: 0, createdAt: '2026-11-26', history: h(['Submitted', '2026-11-26']), comments: [] },
  { id: 'MBPJ-1010', title: 'Flickering streetlight', note: 'Keeps switching on and off at night.', category: 'streetlight', status: 'Rejected', seriousness: 'Low', lng: 101.5862, lat: 3.1172, street: 'Jalan PJU 1A, Ara Damansara', meToo: 1, hoax: 2, createdAt: '2026-11-15', history: h(['Submitted', '2026-11-15'], ['Rejected', '2026-11-17', 'Duplicate report']), comments: [], rejectReason: 'Duplicate report' },
  { id: 'MBPJ-1011', title: 'Flash flood at underpass', note: 'Small cars cannot pass.', category: 'drain', status: 'In Progress', seriousness: 'High', lng: 101.6402, lat: 3.0871, street: 'Jalan Templer, Seksyen 5', meToo: 27, hoax: 0, createdAt: '2026-11-22', history: h(['Submitted', '2026-11-22'], ['Under Review', '2026-11-22'], ['In Progress', '2026-11-24']), comments: [] },
  { id: 'MBPJ-1012', title: 'Public toilet damaged', note: 'Leaking tap and the door does not lock.', category: 'facility', status: 'Submitted', seriousness: 'Low', lng: 101.6292, lat: 3.1102, street: 'Jalan 14/14, Seksyen 14', meToo: 6, hoax: 0, createdAt: '2026-11-29', history: h(['Submitted', '2026-11-29']), comments: [] },
];

// Laporan yang sudah di-Me too oleh warga demo di awal
export const initialMeToo = ['MBPJ-1009'];

// Jarak dari posisi warga, dalam meter (rumus haversine)
export function distanceFromUser(lng: number, lat: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat - USER_LOCATION[1]);
  const dLng = toRad(lng - USER_LOCATION[0]);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(USER_LOCATION[1])) * Math.cos(toRad(lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m / 10) * 10} m away` : `${(m / 1000).toFixed(1)} km away`;
}

export const today = () => new Date().toISOString().slice(0, 10);
