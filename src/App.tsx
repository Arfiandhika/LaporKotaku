import { useEffect, useRef, useState } from 'react';
import ResidentApp, { type AppNotification } from './components/ResidentApp';
import Dashboard from './components/Dashboard';
import Icon from './components/Icon';
import { initialMeToo, initialReports, today, type Report } from './data/reports';
import { playStatusSound, unlockAudio } from './audio/alertSound';
import type { Seriousness, Status } from './theme';

type View = 'split' | 'resident' | 'dashboard';

const toggle = (set: Set<string>, id: string, on: boolean) => {
  const next = new Set(set);
  if (on) next.add(id);
  else next.delete(id);
  return next;
};

export default function App() {
  const [view, setView] = useState<View>('split');
  const [reports, setReports] = useState<Report[]>(initialReports);
  const [myMeToo, setMyMeToo] = useState(new Set(initialMeToo));
  const [myHoax, setMyHoax] = useState(new Set<string>());
  // Laporan yang diikuti warga demo: laporannya sendiri dan yang di-Me too (FR11)
  const [following, setFollowing] = useState(new Set([...initialReports.filter((r) => r.mine).map((r) => r.id), ...initialMeToo]));
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [soundOn, setSoundOn] = useState(true);
  const [toast, setToast] = useState<AppNotification | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  // Browser baru mengizinkan audio setelah ada klik pertama
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  const update = (id: string, fn: (r: Report) => Report) => setReports((prev) => prev.map((r) => (r.id === id ? fn(r) : r)));

  // FR11 + FR23: notifikasi ke warga yang mengikuti laporan, dengan bunyi kecuali dimatikan
  const notify = (report: Report, status: Status, message: string) => {
    if (!following.has(report.id)) return;
    const n: AppNotification = {
      id: `${report.id}-${Date.now()}`,
      reportId: report.id,
      title: report.title,
      message,
      status,
      time: new Date().toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' }),
      read: false,
    };
    setNotifications((prev) => [n, ...prev]);
    setToast(n);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 4500);
    if (soundOn) playStatusSound(status);
  };

  const changeStatus = (id: string, status: Status, reason?: string) => {
    const r = reports.find((x) => x.id === id);
    if (!r) return;
    update(id, (x) => ({ ...x, status, rejectReason: reason, history: [...x.history, { status, date: today(), note: reason }] }));
    const message =
      status === 'Resolved' ? 'Resolved. Thank you for reporting!' : status === 'Rejected' ? `Rejected · Reason: ${reason}` : `Status changed to ${status}`;
    notify(r, status, message);
  };

  const forward = (id: string, to: string) => {
    const r = reports.find((x) => x.id === id);
    if (!r) return;
    update(id, (x) => ({ ...x, forwardedTo: to, history: [...x.history, { status: x.status, date: today(), note: `Forwarded to ${to}` }] }));
    notify(r, r.status, `Forwarded to ${to}`);
  };

  const merge = (sourceId: string, targetId: string) => {
    const src = reports.find((x) => x.id === sourceId);
    const tgt = reports.find((x) => x.id === targetId);
    if (!src || !tgt) return;
    setReports((prev) =>
      prev.map((r) =>
        r.id === targetId
          ? { ...r, meToo: r.meToo + src.meToo, comments: [...r.comments, ...src.comments] }
          : r.id === sourceId
            ? { ...r, mergedInto: targetId }
            : r,
      ),
    );
    if (following.has(sourceId)) setFollowing((f) => toggle(f, targetId, true));
    notify(src, tgt.status, `Merged into ${tgt.id}: ${tgt.title}`);
  };

  const meToo = (id: string) => {
    const on = !myMeToo.has(id);
    setMyMeToo((s) => toggle(s, id, on));
    update(id, (r) => ({ ...r, meToo: r.meToo + (on ? 1 : -1) }));
    const mine = reports.find((r) => r.id === id)?.mine;
    if (!mine) setFollowing((f) => toggle(f, id, on));
  };

  const hoax = (id: string) => {
    const on = !myHoax.has(id);
    setMyHoax((s) => toggle(s, id, on));
    update(id, (r) => ({ ...r, hoax: r.hoax + (on ? 1 : -1) }));
  };

  const visible = reports.filter((r) => !r.mergedInto);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark"><Icon name="pin" size={18} stroke={2.4} /></span>
          <div>
            <strong>LaporKotaku</strong>
            <span className="brand-sub">Visual &amp; audio demo · MBPJ pilot</span>
          </div>
        </div>
        <div className="seg" role="tablist" aria-label="View">
          <span className="seg-thumb" style={{ transform: `translateX(${['split', 'resident', 'dashboard'].indexOf(view) * 100}%)` }} />
          <button role="tab" aria-selected={view === 'split'} className={view === 'split' ? 'on' : ''} onClick={() => setView('split')}><Icon name="split" size={15} />Side by side</button>
          <button role="tab" aria-selected={view === 'resident'} className={view === 'resident' ? 'on' : ''} onClick={() => setView('resident')}><Icon name="smartphone" size={15} />Resident app</button>
          <button role="tab" aria-selected={view === 'dashboard'} className={view === 'dashboard' ? 'on' : ''} onClick={() => setView('dashboard')}><Icon name="dashboard" size={15} />MBPJ dashboard</button>
        </div>
      </header>

      <main className={`stage stage-${view}`}>
        {view !== 'dashboard' && (
          <ResidentApp
            reports={visible}
            myMeToo={myMeToo}
            myHoax={myHoax}
            notifications={notifications}
            soundOn={soundOn}
            toast={toast}
            onToggleSound={() => setSoundOn((s) => !s)}
            onSubmit={(r, n) => { setReports((prev) => [r, ...prev]); if (n) setFollowing((f) => toggle(f, r.id, true)); }}
            onMeToo={meToo}
            onHoax={hoax}
            onComment={(id, text) => update(id, (r) => ({ ...r, comments: [...r.comments, { user: 'You', text }] }))}
            onReadAll={() => setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))}
          />
        )}
        {view !== 'resident' && (
          <Dashboard
            reports={visible}
            onChangeStatus={changeStatus}
            onForward={forward}
            onMerge={merge}
            onSeriousness={(id, s: Seriousness) => update(id, (r) => ({ ...r, seriousness: s }))}
          />
        )}
      </main>
    </div>
  );
}
