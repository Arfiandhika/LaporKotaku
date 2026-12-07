// App warga, dibuat seukuran layar HP dan mengikuti prototype hi-fi di report:
// bottom bar Home / Camera / Profile, Help dan Emergency di pojok atas.

import { useMemo, useState } from 'react';
import ReportMap from './ReportMap';
import ReportFlow from './ReportFlow';
import {
  CATEGORIES,
  categoryLabel,
  distanceFromUser,
  formatDistance,
  type CategoryKey,
  type Report,
} from '../data/reports';
import { seriousnessColor, STATUSES, statusColor, type Status } from '../theme';

export interface AppNotification {
  id: string;
  reportId: string;
  title: string;
  message: string;
  status: Status;
  time: string;
  read: boolean;
}

export interface ResidentProps {
  reports: Report[];
  myMeToo: Set<string>;
  myHoax: Set<string>;
  notifications: AppNotification[];
  soundOn: boolean;
  toast: AppNotification | null;
  onToggleSound: () => void;
  onSubmit: (r: Report, notify: boolean) => void;
  onMeToo: (id: string) => void;
  onHoax: (id: string) => void;
  onComment: (id: string, text: string) => void;
  onReadAll: () => void;
}

type Screen = { name: 'home' } | { name: 'detail'; id: string } | { name: 'report' } | { name: 'profile' } | { name: 'help' };
type HomeTab = 'near' | 'top' | 'hoax';

export default function ResidentApp(props: ResidentProps) {
  const { reports, myMeToo, notifications, toast } = props;
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [emergency, setEmergency] = useState(false);
  const [confirmMeToo, setConfirmMeToo] = useState<string | null>(null);

  // Me too: menambah perlu konfirmasi (Nielsen 3.3.1), menarik kembali cukup tap lagi (3.3.3)
  const pressMeToo = (id: string) => {
    if (myMeToo.has(id)) props.onMeToo(id);
    else setConfirmMeToo(id);
  };

  const unread = notifications.filter((n) => !n.read).length;
  const mainScreen = screen.name === 'home' || screen.name === 'profile' || screen.name === 'detail';

  return (
    <div className="phone">
      <div className="statusbar"><span>9:41</span><span>▂▄▆ ᯤ ▮</span></div>

      {mainScreen && (
        <div className="phone-top">
          <button className="corner" onClick={() => setScreen({ name: 'help' })}>ⓘ Help</button>
          <button className="corner danger" onClick={() => setEmergency(true)}>Emergency ☎</button>
        </div>
      )}

      {toast && (
        <div className="toast" role="status">
          <span className="dot" style={{ background: statusColor[toast.status] }} />
          <div>
            <strong>{toast.title}</strong>
            <div className="muted small">{toast.message}</div>
          </div>
        </div>
      )}

      <div className="phone-body">
        {screen.name === 'home' && <Home {...props} onOpen={(id) => setScreen({ name: 'detail', id })} onMeTooPress={pressMeToo} />}
        {screen.name === 'detail' && (
          <Detail {...props} id={screen.id} onBack={() => setScreen({ name: 'home' })} onMeTooPress={pressMeToo} />
        )}
        {screen.name === 'report' && (
          <ReportFlow
            reports={reports}
            onClose={() => setScreen({ name: 'home' })}
            onSubmit={props.onSubmit}
            onSameIssue={(id) => { if (!myMeToo.has(id)) props.onMeToo(id); setScreen({ name: 'detail', id }); }}
            onViewMine={() => setScreen({ name: 'profile' })}
          />
        )}
        {screen.name === 'profile' && <Profile {...props} unread={unread} onOpen={(id) => setScreen({ name: 'detail', id })} />}
        {screen.name === 'help' && <Help onBack={() => setScreen({ name: 'home' })} />}
      </div>

      {screen.name !== 'report' && (
        <nav className="tabbar">
          <button className={screen.name === 'home' ? 'on' : ''} onClick={() => setScreen({ name: 'home' })}>🏠<span>Home</span></button>
          <button className="cam" onClick={() => setScreen({ name: 'report' })} aria-label="New report">📷</button>
          <button className={screen.name === 'profile' ? 'on' : ''} onClick={() => setScreen({ name: 'profile' })}>
            👤<span>Profile{unread > 0 ? ` (${unread})` : ''}</span>
          </button>
        </nav>
      )}

      {emergency && (
        <div className="modal-bg" onClick={() => setEmergency(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Call emergency services?</h3>
            <p>This opens your phone dialer with <strong>999</strong>, the Malaysian emergency number. Use it only when someone is in danger right now.</p>
            <p className="hint">LaporKotaku is not an emergency service. For hazards that can wait, send a report instead.</p>
            <div className="row-end">
              <button className="ghost" onClick={() => setEmergency(false)}>Cancel</button>
              <a className="btn danger-btn" href="tel:999" onClick={() => setEmergency(false)}>Call 999</a>
            </div>
          </div>
        </div>
      )}

      {confirmMeToo && (
        <div className="modal-bg" onClick={() => setConfirmMeToo(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Have you seen this problem too?</h3>
            <p>Your Me too moves this report up the council's list, and you will get its status updates.</p>
            <div className="row-end">
              <button className="ghost" onClick={() => setConfirmMeToo(null)}>Cancel</button>
              <button className="primary" onClick={() => { props.onMeToo(confirmMeToo); setConfirmMeToo(null); }}>Yes, Me too</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Home ---------- */

function Home({ reports, myMeToo, onOpen, onMeTooPress }: ResidentProps & { onOpen: (id: string) => void; onMeTooPress: (id: string) => void }) {
  const [tab, setTab] = useState<HomeTab>('near');
  const [category, setCategory] = useState<CategoryKey | 'all'>('all');
  const [status, setStatus] = useState<Status | 'all'>('all');
  const [selected, setSelected] = useState<string | null>(null);

  const list = useMemo(() => {
    const base = reports.filter(
      (r) => (category === 'all' || r.category === category) && (status === 'all' || r.status === status),
    );
    if (tab === 'top') return [...base].sort((a, b) => b.meToo - a.meToo);
    if (tab === 'hoax') return base.filter((r) => r.hoax > 0).sort((a, b) => b.hoax - a.hoax);
    return [...base].sort((a, b) => distanceFromUser(a.lng, a.lat) - distanceFromUser(b.lng, b.lat));
  }, [reports, tab, category, status]);

  const shown = list.slice(0, 8);
  const numbers = useMemo(() => Object.fromEntries(shown.map((r, i) => [r.id, i + 1])), [shown]);

  return (
    <>
      <div className="tabs">
        <button className={tab === 'near' ? 'on' : ''} onClick={() => setTab('near')}>Issues near you</button>
        <button className={tab === 'top' ? 'on' : ''} onClick={() => setTab('top')}>Top posts</button>
        <button className={tab === 'hoax' ? 'on' : ''} onClick={() => setTab('hoax')}>Top Hoax</button>
      </div>
      <div className="filters">
        <select value={category} onChange={(e) => setCategory(e.target.value as CategoryKey | 'all')} aria-label="Filter by category">
          <option value="all">All categories</option>
          {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value as Status | 'all')} aria-label="Filter by status">
          <option value="all">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="map-box phone-map">
        <ReportMap reports={list} numbers={numbers} selectedId={selected} onSelect={setSelected} showUser zoom={13.2} />
      </div>
      <Legend />
      {shown.length === 0 && <p className="hint">No reports match these filters.</p>}
      {shown.map((r, i) => (
        <div key={r.id} className={`post ${selected === r.id ? 'sel' : ''}`} onClick={() => onOpen(r.id)}>
          <span className="num" style={{ background: statusColor[r.status] }}>{i + 1}</span>
          <div className="post-main">
            <div className="row-between">
              <strong>{r.title}</strong>
              <StatusBadge status={r.status} />
            </div>
            <div className="muted small">{r.street} · {formatDistance(distanceFromUser(r.lng, r.lat))}</div>
            <div className="post-actions">
              <button
                className={`pill ${myMeToo.has(r.id) ? 'pill-on' : ''}`}
                onClick={(e) => { e.stopPropagation(); onMeTooPress(r.id); }}
              >
                👍 Me too {r.meToo}
              </button>
              {r.hoax >= 5 && <span className="warn small">⚠ {r.hoax} Hoax flags</span>}
            </div>
          </div>
        </div>
      ))}
    </>
  );
}

/* ---------- Post detail ---------- */

function Detail({ id, reports, myMeToo, myHoax, onHoax, onComment, onBack, onMeTooPress }: ResidentProps & { id: string; onBack: () => void; onMeTooPress: (id: string) => void }) {
  const [text, setText] = useState('');
  const r = reports.find((x) => x.id === id);
  if (!r) return <p className="hint">This report was merged or removed. <button className="link" onClick={onBack}>Back</button></p>;
  const meToo = myMeToo.has(r.id);
  const hoax = myHoax.has(r.id);

  return (
    <div>
      <button className="back" onClick={onBack}>← Back</button>
      <div className="detail-head">
        <div className="row-between">
          <h3>{r.title}</h3>
          <StatusBadge status={r.status} />
        </div>
        <div className="muted small">
          {r.street} · {formatDistance(distanceFromUser(r.lng, r.lat))} · {r.mine ? 'By you' : 'By a resident'}
        </div>
      </div>
      <div className="photo-placeholder">📷 {categoryLabel(r.category)} photo</div>
      <p>{r.note}</p>
      <div className="row-start">
        <span className="sev" style={{ background: seriousnessColor[r.seriousness] }}>{r.seriousness}</span>
        <span className="muted small">{categoryLabel(r.category)} · Ref {r.id}</span>
      </div>
      {r.rejectReason && <p className="reject-reason">Rejected by MBPJ: {r.rejectReason}</p>}
      {r.forwardedTo && <p className="hint">Forwarded to {r.forwardedTo}.</p>}

      <div className="row-start gap">
        <button className={`btn-me ${meToo ? 'on' : ''}`} onClick={() => onMeTooPress(r.id)}>
          {meToo ? '✓ Voted Me too' : '👍 Me too'} · {r.meToo}
        </button>
        <button className={`btn-hoax ${hoax ? 'on' : ''}`} onClick={() => onHoax(r.id)}>
          {hoax ? '✓ Flagged as Hoax' : '⚠ Hoax'} · {r.hoax}
        </button>
      </div>

      <h4>Status history</h4>
      <ol className="history">
        {r.history.map((s, i) => (
          <li key={i}>
            <span className="dot" style={{ background: statusColor[s.status] }} />
            <strong>{s.status}</strong> <span className="muted small">{s.date}{s.note ? ` · ${s.note}` : ''}</span>
          </li>
        ))}
      </ol>

      <h4>Comments</h4>
      {r.comments.length === 0 && <p className="hint">No comments yet.</p>}
      {r.comments.map((c, i) => (
        <div key={i} className="comment"><strong>{c.user}</strong><div>{c.text}</div></div>
      ))}
      <div className="row-start gap">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Comment…" className="grow" />
        <button className="primary" disabled={!text.trim()} onClick={() => { onComment(r.id, text.trim()); setText(''); }}>Send</button>
      </div>
    </div>
  );
}

/* ---------- Profile (laporan saya, notifikasi, pengaturan) ---------- */

function Profile({ reports, myMeToo, myHoax, notifications, soundOn, onToggleSound, onReadAll, unread, onOpen }: ResidentProps & { unread: number; onOpen: (id: string) => void }) {
  const [tab, setTab] = useState<'mine' | 'metoo' | 'hoax'>('mine');
  const [status, setStatus] = useState<Status | 'all'>('all');
  const list = reports.filter(
    (r) =>
      (tab === 'mine' ? r.mine : tab === 'metoo' ? myMeToo.has(r.id) : myHoax.has(r.id)) &&
      (status === 'all' || r.status === status),
  );

  return (
    <div>
      <div className="profile-head">
        <div className="avatar">A</div>
        <div>
          <strong>Aisyah</strong>
          <div className="muted small">Seksyen 14, Petaling Jaya</div>
        </div>
        <div className="points">⭐ 120 pts</div>
      </div>

      <h4>Notifications {unread > 0 && <span className="count">{unread}</span>}</h4>
      {notifications.length === 0 && <p className="hint">No notifications yet. Change the status of a followed report on the MBPJ dashboard.</p>}
      {notifications.slice(0, 5).map((n) => (
        <div key={n.id} className={`notif ${n.read ? '' : 'unread'}`} onClick={() => onOpen(n.reportId)}>
          <span className="dot" style={{ background: statusColor[n.status] }} />
          <div>
            <strong>{n.title}</strong>
            <div className="muted small">{n.message}</div>
            <div className="muted small">{n.time}</div>
          </div>
        </div>
      ))}
      {unread > 0 && <button className="link" onClick={onReadAll}>Mark all as read</button>}

      <div className="tabs">
        <button className={tab === 'mine' ? 'on' : ''} onClick={() => setTab('mine')}>My reports</button>
        <button className={tab === 'metoo' ? 'on' : ''} onClick={() => setTab('metoo')}>Me too</button>
        <button className={tab === 'hoax' ? 'on' : ''} onClick={() => setTab('hoax')}>Hoax</button>
      </div>
      <div className="chips">
        {(['all', ...STATUSES] as const).map((s) => (
          <button key={s} className={`chip ${status === s ? 'chip-on' : ''}`} onClick={() => setStatus(s)}>{s === 'all' ? 'All' : s}</button>
        ))}
      </div>
      {list.length === 0 && <p className="hint">Nothing here yet.</p>}
      {list.map((r) => (
        <div key={r.id} className="post" onClick={() => onOpen(r.id)}>
          <div className="post-main">
            <div className="row-between"><strong>{r.title}</strong><StatusBadge status={r.status} /></div>
            <div className="muted small">{r.street} · 👍 {r.meToo}</div>
          </div>
        </div>
      ))}

      <h4>Settings</h4>
      <label className="switch-row">
        <span>
          Status alert sound
          <div className="muted small">Plays a tone when a report you follow changes status. Stays quiet when off.</div>
        </span>
        <input type="checkbox" checked={soundOn} onChange={onToggleSound} />
      </label>
    </div>
  );
}

/* ---------- Help (Nielsen 3.3.10) ---------- */

const FAQ = [
  ['How to send a report?', 'Tap the camera button at the bottom, take a photo, check the suggested category and location, add a short description and send it.'],
  ['What is the Me too feature?', 'Press Me too when you have seen the same problem. It moves the report up the council list and you get its status updates. Tap it again to take it back.'],
  ['What does Hoax mean?', 'Flag a report as Hoax if you think it is fake. Council staff review flagged reports; flags never delete a report on their own.'],
  ['I don’t get points', 'Points are given only when the council accepts your report (Under Review). Rejected reports get no points.'],
  ['Issues with my account', 'Use Reset password on the login screen. A verification code is sent to your email or phone.'],
];

function Help({ onBack }: { onBack: () => void }) {
  return (
    <div>
      <button className="back" onClick={onBack}>← Back</button>
      <h3>Help</h3>
      {FAQ.map(([q, a]) => (
        <details key={q} className="faq">
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
      <button className="ghost full">Contact our customer services</button>
    </div>
  );
}

/* ---------- Komponen kecil ---------- */

export function StatusBadge({ status }: { status: Status }) {
  return <span className="badge" style={{ background: statusColor[status] }}>{status}</span>;
}

export function Legend() {
  return (
    <div className="legend">
      {STATUSES.map((s) => (
        <span key={s}><span className="dot" style={{ background: statusColor[s] }} />{s}</span>
      ))}
    </div>
  );
}
