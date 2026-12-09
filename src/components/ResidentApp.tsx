// App warga, dibuat seukuran layar HP dan mengikuti prototype hi-fi di report:
// bottom bar Home / Camera / Profile, Help dan Emergency di pojok atas.

import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import ReportMap from './ReportMap';
import ReportFlow from './ReportFlow';
import Icon, { categoryIcon, type IconName } from './Icon';
import Select from './Select';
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

const tint = (c: string) => ({ '--c': c }) as CSSProperties;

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
  const screenKey = screen.name === 'detail' ? `detail-${screen.id}` : screen.name;

  return (
    <div className="phone">
      <div className="phone-screen">
        <div className="island" aria-hidden />
        <div className="statusbar">
          <span>9:41</span>
          <span className="sb-icons" aria-hidden>
            <svg width="17" height="11" viewBox="0 0 17 11"><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="4.5" y="5" width="3" height="6" rx="1" /><rect x="9" y="2.5" width="3" height="8.5" rx="1" /><rect x="13.5" y="0" width="3" height="11" rx="1" /></svg>
            <svg width="24" height="11" viewBox="0 0 24 11"><rect x=".5" y=".5" width="20" height="10" rx="3" fill="none" stroke="currentColor" opacity=".4" /><rect x="2" y="2" width="15" height="7" rx="1.6" /><rect x="21.5" y="3.5" width="1.6" height="4" rx=".8" opacity=".4" /></svg>
          </span>
        </div>

        {mainScreen && (
          <div className="phone-top">
            <button className="corner" onClick={() => setScreen({ name: 'help' })}><Icon name="help" size={15} />Help</button>
            <button className="corner danger" onClick={() => setEmergency(true)}><Icon name="phone" size={14} />Emergency</button>
          </div>
        )}

        {toast && (
          <div className="toast" role="status" key={toast.id}>
            <span className="toast-app"><Icon name="pin" size={16} stroke={2.4} /></span>
            <div className="grow">
              <div className="toast-meta"><span>LAPORKOTAKU</span><span>now</span></div>
              <strong>{toast.title}</strong>
              <div className="toast-msg"><span className="dot" style={{ background: statusColor[toast.status] }} />{toast.message}</div>
            </div>
          </div>
        )}

        <div className={`phone-body ${screen.name === 'report' ? 'no-tab' : ''}`}>
          <div className="screen" key={screenKey}>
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
        </div>

        {screen.name !== 'report' && (
          <nav className="tabbar">
            <button className={screen.name === 'home' ? 'on' : ''} onClick={() => setScreen({ name: 'home' })}>
              <Icon name="home" size={21} /><span>Home</span>
            </button>
            <button className="cam" onClick={() => setScreen({ name: 'report' })} aria-label="New report">
              <Icon name="camera" size={24} />
            </button>
            <button className={screen.name === 'profile' ? 'on' : ''} onClick={() => setScreen({ name: 'profile' })}>
              <span className="tab-icon">
                <Icon name="user" size={21} />
                {unread > 0 && <span className="tab-badge">{unread}</span>}
              </span>
              <span>Profile</span>
            </button>
          </nav>
        )}
        <div className="home-indicator" aria-hidden />

        {emergency && (
          <div className="modal-bg" onClick={() => setEmergency(false)}>
            <div className="sheet" role="dialog" aria-modal onClick={(e) => e.stopPropagation()}>
              <div className="sheet-grip" />
              <span className="sheet-icon danger"><Icon name="phone" size={22} /></span>
              <h3>Call emergency services?</h3>
              <p>This opens your phone dialer with <strong>999</strong>, the Malaysian emergency number. Use it only when someone is in danger right now.</p>
              <p className="hint">LaporKotaku is not an emergency service. For hazards that can wait, send a report instead.</p>
              <div className="sheet-actions">
                <a className="btn danger-btn" href="tel:999" onClick={() => setEmergency(false)}><Icon name="phone" size={16} />Call 999</a>
                <button className="soft" onClick={() => setEmergency(false)}>Cancel</button>
              </div>
            </div>
          </div>
        )}

        {confirmMeToo && (
          <div className="modal-bg" onClick={() => setConfirmMeToo(null)}>
            <div className="sheet" role="dialog" aria-modal onClick={(e) => e.stopPropagation()}>
              <div className="sheet-grip" />
              <span className="sheet-icon"><Icon name="thumbsUp" size={22} /></span>
              <h3>Have you seen this problem too?</h3>
              <p>Your Me too moves this report up the council's list, and you will get its status updates.</p>
              <div className="sheet-actions">
                <button className="primary" onClick={() => { props.onMeToo(confirmMeToo); setConfirmMeToo(null); }}><Icon name="check" size={16} />Yes, Me too</button>
                <button className="soft" onClick={() => setConfirmMeToo(null)}>Cancel</button>
              </div>
            </div>
          </div>
        )}
      </div>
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
      <div className="hello">
        <div>
          <span className="muted small">Good morning,</span>
          <h2>Aisyah</h2>
        </div>
        <span className="loc-chip"><Icon name="navigation" size={12} stroke={2.4} />Seksyen 14, PJ</span>
      </div>

      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          ['near', 'Near you', 'navigation'],
          ['top', 'Top posts', 'trending'],
          ['hoax', 'Top Hoax', 'flag'],
        ]}
      />
      <div className="filters">
        <Select<CategoryKey | 'all'> value={category} onChange={setCategory} label="Filter by category" options={[{ value: 'all', label: 'All categories' }, ...CATEGORIES.map((c) => ({ value: c.key, label: c.label }))]} />
        <Select<Status | 'all'> value={status} onChange={setStatus} label="Filter by status" options={[{ value: 'all', label: 'All statuses' }, ...STATUSES.map((s) => ({ value: s, label: s, dot: statusColor[s] }))]} />
      </div>
      <div className="map-box phone-map">
        <ReportMap reports={list} numbers={numbers} selectedId={selected} onSelect={setSelected} showUser zoom={13.2} />
      </div>
      <Legend />
      <div className="section-title">
        <span>{shown.length} report{shown.length === 1 ? '' : 's'}</span>
      </div>
      {shown.length === 0 && <Empty icon="inbox" text="No reports match these filters." />}
      <div className="post-list">
        {shown.map((r, i) => (
          <div key={r.id} className={`post ${selected === r.id ? 'sel' : ''}`} onClick={() => onOpen(r.id)} style={{ animationDelay: `${i * 35}ms` }}>
            <span className="post-icon" style={tint(statusColor[r.status])}>
              <Icon name={categoryIcon[r.category]} size={20} />
              <span className="num" style={{ background: statusColor[r.status] }}>{i + 1}</span>
            </span>
            <div className="post-main">
              <div className="row-between top">
                <strong className="post-title">{r.title}</strong>
                <StatusBadge status={r.status} />
              </div>
              <div className="meta"><Icon name="pin" size={12} />{r.street} · {formatDistance(distanceFromUser(r.lng, r.lat))}</div>
              <div className="post-actions">
                <button
                  className={`pill ${myMeToo.has(r.id) ? 'pill-on' : ''}`}
                  onClick={(e) => { e.stopPropagation(); onMeTooPress(r.id); }}
                >
                  <Icon name="thumbsUp" size={13} /> Me too <b>{r.meToo}</b>
                </button>
                {r.hoax >= 5 && <span className="warn-chip"><Icon name="alert" size={12} />{r.hoax} Hoax flags</span>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------- Post detail ---------- */

function Detail({ id, reports, myMeToo, myHoax, onHoax, onComment, onBack, onMeTooPress }: ResidentProps & { id: string; onBack: () => void; onMeTooPress: (id: string) => void }) {
  const [text, setText] = useState('');
  const r = reports.find((x) => x.id === id);
  if (!r) return <Empty icon="inbox" text="This report was merged or removed." action={<button className="link" onClick={onBack}>Back</button>} />;
  const meToo = myMeToo.has(r.id);
  const hoax = myHoax.has(r.id);
  const send = () => { if (!text.trim()) return; onComment(r.id, text.trim()); setText(''); };

  return (
    <div className="detail">
      <button className="back" onClick={onBack}><Icon name="arrowLeft" size={16} />Back</button>
      <div className="hero" style={tint(statusColor[r.status])}>
        <Icon name={categoryIcon[r.category]} size={44} stroke={1.6} />
        <span className="hero-label"><Icon name="image" size={12} />{categoryLabel(r.category)} photo</span>
        <span className="hero-badge"><StatusBadge status={r.status} solid /></span>
      </div>
      <h3 className="detail-title">{r.title}</h3>
      <div className="meta">
        <Icon name="pin" size={12} />{r.street} · {formatDistance(distanceFromUser(r.lng, r.lat))} · {r.mine ? 'By you' : 'By a resident'}
      </div>
      <div className="row-start gap-sm">
        <span className="sev" style={{ background: seriousnessColor[r.seriousness] }}>{r.seriousness}</span>
        <span className="tag">{categoryLabel(r.category)}</span>
        <span className="tag mono">{r.id}</span>
      </div>
      {r.note && <p className="detail-note">{r.note}</p>}
      {r.rejectReason && <div className="callout danger"><Icon name="ban" size={16} /><span>Rejected by MBPJ: {r.rejectReason}</span></div>}
      {r.forwardedTo && <div className="callout"><Icon name="forward" size={16} /><span>Forwarded to {r.forwardedTo}.</span></div>}

      <div className="vote-row">
        <button className={`btn-me ${meToo ? 'on' : ''}`} onClick={() => onMeTooPress(r.id)}>
          <Icon name={meToo ? 'check' : 'thumbsUp'} size={16} />
          {meToo ? 'Voted Me too' : 'Me too'} <b>{r.meToo}</b>
        </button>
        <button className={`btn-hoax ${hoax ? 'on' : ''}`} onClick={() => onHoax(r.id)}>
          <Icon name={hoax ? 'check' : 'flag'} size={16} />
          {hoax ? 'Flagged' : 'Hoax'} <b>{r.hoax}</b>
        </button>
      </div>

      <h4><Icon name="clock" size={15} />Status history</h4>
      <ol className="timeline">
        {r.history.map((s, i) => (
          <li key={i} style={tint(statusColor[s.status])} className={i === r.history.length - 1 ? 'last' : ''}>
            <strong>{s.status}</strong>
            <span className="muted small">{s.date}{s.note ? ` · ${s.note}` : ''}</span>
          </li>
        ))}
      </ol>

      <h4><Icon name="message" size={15} />Comments <span className="count-soft">{r.comments.length}</span></h4>
      {r.comments.length === 0 && <p className="hint">No comments yet. Be the first.</p>}
      <div className="comments">
        {r.comments.map((c, i) => (
          <div key={i} className={`comment ${c.user === 'You' ? 'me' : ''}`}>
            <span className="avatar sm">{c.user[0]}</span>
            <div className="bubble"><strong>{c.user}</strong><div>{c.text}</div></div>
          </div>
        ))}
      </div>
      <div className="composer">
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Write a comment…" />
        <button className="icon-btn primary" disabled={!text.trim()} onClick={send} aria-label="Send"><Icon name="send" size={16} /></button>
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
      <div className="profile-card">
        <div className="profile-row">
          <div className="avatar lg">A</div>
          <div className="grow">
            <strong>Aisyah</strong>
            <div className="small op">Seksyen 14, Petaling Jaya</div>
          </div>
          <div className="points"><Icon name="star" size={14} />120 pts</div>
        </div>
        <div className="profile-stats">
          <div><b>{reports.filter((r) => r.mine).length}</b><span>Reports</span></div>
          <div><b>{myMeToo.size}</b><span>Me too</span></div>
          <div><b>{reports.filter((r) => r.mine && r.status === 'Resolved').length}</b><span>Resolved</span></div>
        </div>
      </div>

      <div className="section-title">
        <h4><Icon name="bell" size={15} />Notifications {unread > 0 && <span className="count">{unread}</span>}</h4>
        {unread > 0 && <button className="link small" onClick={onReadAll}>Mark all as read</button>}
      </div>
      {notifications.length === 0 && <Empty icon="bell" text="No notifications yet. Change the status of a followed report on the MBPJ dashboard." />}
      <div className="notif-list">
        {notifications.slice(0, 5).map((n) => (
          <div key={n.id} className={`notif ${n.read ? '' : 'unread'}`} onClick={() => onOpen(n.reportId)}>
            <span className="notif-icon" style={tint(statusColor[n.status])}><Icon name={n.status === 'Resolved' ? 'checkCircle' : n.status === 'Rejected' ? 'ban' : 'refresh'} size={16} /></span>
            <div className="grow">
              <div className="row-between"><strong>{n.title}</strong><span className="muted small">{n.time}</span></div>
              <div className="muted small">{n.message}</div>
            </div>
          </div>
        ))}
      </div>

      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          ['mine', 'My reports', 'inbox'],
          ['metoo', 'Me too', 'thumbsUp'],
          ['hoax', 'Hoax', 'flag'],
        ]}
      />
      <div className="chips">
        {(['all', ...STATUSES] as const).map((s) => (
          <button key={s} className={`chip ${status === s ? 'chip-on' : ''}`} onClick={() => setStatus(s)}>{s === 'all' ? 'All' : s}</button>
        ))}
      </div>
      {list.length === 0 && <Empty icon="inbox" text="Nothing here yet." />}
      <div className="post-list">
        {list.map((r) => (
          <div key={r.id} className="post compact" onClick={() => onOpen(r.id)}>
            <span className="post-icon sm" style={tint(statusColor[r.status])}><Icon name={categoryIcon[r.category]} size={17} /></span>
            <div className="post-main">
              <div className="row-between top"><strong className="post-title">{r.title}</strong><StatusBadge status={r.status} /></div>
              <div className="meta">{r.street} · <Icon name="thumbsUp" size={11} /> {r.meToo}</div>
            </div>
            <Icon name="chevronRight" size={16} className="chev" />
          </div>
        ))}
      </div>

      <h4>Settings</h4>
      <label className="switch-row">
        <span className="set-icon"><Icon name="volume" size={17} /></span>
        <span className="grow">
          Status alert sound
          <div className="muted small">Plays a tone when a report you follow changes status. Stays quiet when off.</div>
        </span>
        <input type="checkbox" className="switch" checked={soundOn} onChange={onToggleSound} />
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
      <button className="back" onClick={onBack}><Icon name="arrowLeft" size={16} />Back</button>
      <div className="help-head">
        <span className="sheet-icon"><Icon name="help" size={22} /></span>
        <h3>How can we help?</h3>
        <p className="muted small">Answers to the most common questions.</p>
      </div>
      {FAQ.map(([q, a]) => (
        <details key={q} className="faq">
          <summary>{q}<Icon name="chevronRight" size={16} className="chev" /></summary>
          <p>{a}</p>
        </details>
      ))}
      <button className="ghost full"><Icon name="message" size={16} />Contact our customer services</button>
    </div>
  );
}

/* ---------- Komponen kecil ---------- */

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string, IconName?][] }) {
  const idx = options.findIndex(([v]) => v === value);
  return (
    <div className="tabs" role="tablist" style={{ '--n': options.length } as CSSProperties}>
      <span className="tabs-thumb" style={{ transform: `translateX(${idx * 100}%)` }} />
      {options.map(([v, label, icon]) => (
        <button key={v} role="tab" aria-selected={v === value} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>
          {icon && <Icon name={icon} size={14} />}{label}
        </button>
      ))}
    </div>
  );
}

export function StatusBadge({ status, solid }: { status: Status; solid?: boolean }) {
  return <span className={`badge ${solid ? 'solid' : ''}`} style={tint(statusColor[status])}>{status}</span>;
}

export function Empty({ icon, text, action }: { icon: IconName; text: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <span className="empty-icon"><Icon name={icon} size={20} /></span>
      <p>{text}</p>
      {action}
    </div>
  );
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
