// Dashboard authority untuk MBPJ, mengikuti storyboard 4 di report:
// daftar Highest Me too (FR17), Top Hoax (FR8), peta area, Forward (FR16),
// Reject dengan alasan (FR18), Merge (FR19), statistik (FR20), ubah keparahan (FR21).

import { useMemo, useState } from 'react';
import ReportMap from './ReportMap';
import { Legend, StatusBadge } from './ResidentApp';
import { CATEGORIES, categoryLabel, type CategoryKey, type Report } from '../data/reports';
import { SERIOUSNESS, seriousnessColor, STATUSES, type Seriousness, type Status } from '../theme';

const SERIOUSNESS_RANK: Record<Seriousness, number> = { High: 3, Moderate: 2, Low: 1 };
const HOAX_WARNING = 5;
const REJECT_REASONS = ['Duplicate report', 'Outside our area', 'Not a public asset', 'False report'];
const FORWARD_TO = ['JKR Malaysia (federal roads)', 'JKR Selangor (state roads)', 'Majlis Bandaraya Subang Jaya (MBSJ)', 'Indah Water Konsortium (sewerage)'];

interface Props {
  reports: Report[];
  onChangeStatus: (id: string, status: Status, reason?: string) => void;
  onForward: (id: string, to: string) => void;
  onMerge: (sourceId: string, targetId: string) => void;
  onSeriousness: (id: string, s: Seriousness) => void;
}

// FR17: Me too terbanyak, lalu keparahan, lalu laporan terlama
const rank = (a: Report, b: Report) =>
  b.meToo - a.meToo || SERIOUSNESS_RANK[b.seriousness] - SERIOUSNESS_RANK[a.seriousness] || a.createdAt.localeCompare(b.createdAt);

function daysBetween(a: string, b: string) {
  return (Date.parse(b) - Date.parse(a)) / 864e5;
}

export default function Dashboard({ reports, onChangeStatus, onForward, onMerge, onSeriousness }: Props) {
  const [tab, setTab] = useState<'metoo' | 'hoax'>('metoo');
  const [category, setCategory] = useState<CategoryKey | 'all'>('all');
  const [status, setStatus] = useState<Status | 'all'>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const [action, setAction] = useState<'status' | 'reject' | 'forward' | 'merge' | null>(null);
  const [nextStatus, setNextStatus] = useState<Status>('Under Review');
  const [reason, setReason] = useState(REJECT_REASONS[0]);
  const [note, setNote] = useState('');
  const [forwardTo, setForwardTo] = useState(FORWARD_TO[0]);
  const [mergeTarget, setMergeTarget] = useState('');

  // Hanya laporan di area MBPJ yang belum diteruskan ke instansi lain (FR16)
  const inArea = reports.filter((r) => !r.forwardedTo);

  const list = useMemo(() => {
    const base = inArea.filter((r) => (category === 'all' || r.category === category) && (status === 'all' || r.status === status));
    return tab === 'hoax' ? base.filter((r) => r.hoax > 0).sort((a, b) => b.hoax - a.hoax) : [...base].sort(rank);
  }, [inArea, tab, category, status]);

  const sel = inArea.find((r) => r.id === selected);
  const mergeOptions = sel
    ? inArea.filter((r) => r.id !== sel.id && r.category === sel.category && r.status !== 'Resolved' && r.status !== 'Rejected')
    : [];

  // FR20: statistik dasar
  const resolved = inArea.filter((r) => r.status === 'Resolved');
  const avgDays = resolved.length
    ? (resolved.reduce((s, r) => s + daysBetween(r.createdAt, r.history.at(-1)!.date), 0) / resolved.length).toFixed(1)
    : '–';

  const select = (id: string) => {
    setSelected(id);
    setAction(null);
    const r = reports.find((x) => x.id === id);
    if (r) setNextStatus(r.status);
  };

  return (
    <div className="dashboard">
      <header className="dash-head">
        <div>
          <strong>LaporKotaku · Authority Dashboard</strong>
          <div className="muted small">Majlis Bandaraya Petaling Jaya (MBPJ) · Encik Idris, Maintenance Officer · demo data</div>
        </div>
        <div className="stats">
          {STATUSES.map((s) => (
            <span key={s} className="stat"><StatusBadge status={s} /> {inArea.filter((r) => r.status === s).length}</span>
          ))}
          <span className="stat muted small">Avg. days to resolve: <strong>{avgDays}</strong></span>
        </div>
      </header>

      <div className="dash-grid">
        <section className="dash-list">
          <div className="tabs">
            <button className={tab === 'metoo' ? 'on' : ''} onClick={() => setTab('metoo')}>Highest Me too</button>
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
          <p className="muted small">{tab === 'metoo' ? 'Sorted by Me too, then seriousness, then oldest first' : 'Reports with Hoax flags, most flagged first'}</p>
          <ul>
            {list.map((r) => (
              <li key={r.id} className={r.id === selected ? 'sel' : ''} onClick={() => select(r.id)}>
                <div className="row-between">
                  <strong>{r.title}</strong>
                  <StatusBadge status={r.status} />
                </div>
                <div className="muted small">{r.id} · {r.street}</div>
                <div className="small row-start">
                  <span>👍 {r.meToo}</span>
                  <span className="sev" style={{ background: seriousnessColor[r.seriousness] }}>{r.seriousness}</span>
                  {r.hoax > 0 && <span className={r.hoax >= HOAX_WARNING ? 'warn' : 'muted'}>⚠ {r.hoax} Hoax{r.hoax >= HOAX_WARNING ? ', check first' : ''}</span>}
                </div>
              </li>
            ))}
            {list.length === 0 && <p className="hint">No reports.</p>}
          </ul>
        </section>

        <section className="dash-map">
          <div className="map-box">
            <ReportMap reports={list} selectedId={selected} onSelect={select} zoom={11.6} />
          </div>
          <Legend />
          {sel ? (
            <div className="card">
              <div className="row-between">
                <strong>{sel.id}: {sel.title}</strong>
                <StatusBadge status={sel.status} />
              </div>
              <div className="muted small">{categoryLabel(sel.category)} · {sel.street} · reported {sel.createdAt}</div>
              <p>{sel.note}</p>
              <div className="row-start gap small">
                Seriousness:
                {SERIOUSNESS.map((s) => (
                  <button key={s} className={`sev-btn sm ${sel.seriousness === s ? 'on' : ''}`} style={{ background: seriousnessColor[s] }} onClick={() => onSeriousness(sel.id, s)}>{s}</button>
                ))}
              </div>

              <div className="actions">
                <button className={action === 'status' ? 'primary' : 'ghost'} onClick={() => setAction('status')}>Update status</button>
                <button className={action === 'forward' ? 'primary' : 'ghost'} onClick={() => setAction('forward')}>Forward</button>
                <button className={action === 'merge' ? 'primary' : 'ghost'} onClick={() => setAction('merge')} disabled={mergeOptions.length === 0}>Merge</button>
                <button className={action === 'reject' ? 'danger-btn' : 'ghost danger-text'} onClick={() => setAction('reject')}>Reject</button>
              </div>

              {action === 'status' && (
                <div className="status-form">
                  <label>
                    New status
                    <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value as Status)}>
                      {STATUSES.filter((s) => s !== 'Rejected').map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </label>
                  <button className="primary" disabled={nextStatus === sel.status} onClick={() => { onChangeStatus(sel.id, nextStatus); setAction(null); }}>
                    Save &amp; notify residents
                  </button>
                </div>
              )}

              {action === 'reject' && (
                <div className="status-form">
                  <label>
                    Reason (required)
                    <select value={reason} onChange={(e) => setReason(e.target.value)}>
                      {REJECT_REASONS.map((x) => <option key={x}>{x}</option>)}
                    </select>
                  </label>
                  <label className="grow">
                    Note to reporter (optional)
                    <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Already reported as MBPJ-1001" />
                  </label>
                  <button className="danger-btn" onClick={() => { onChangeStatus(sel.id, 'Rejected', note.trim() ? `${reason}: ${note.trim()}` : reason); setNote(''); setAction(null); }}>
                    Reject report
                  </button>
                </div>
              )}

              {action === 'forward' && (
                <div className="status-form">
                  <label>
                    Forward to
                    <select value={forwardTo} onChange={(e) => setForwardTo(e.target.value)}>
                      {FORWARD_TO.map((x) => <option key={x}>{x}</option>)}
                    </select>
                  </label>
                  <button className="primary" onClick={() => { onForward(sel.id, forwardTo); setSelected(null); setAction(null); }}>Forward report</button>
                </div>
              )}

              {action === 'merge' && (
                <div className="status-form">
                  <label>
                    Merge into
                    <select value={mergeTarget} onChange={(e) => setMergeTarget(e.target.value)}>
                      <option value="">Choose a report…</option>
                      {mergeOptions.map((r) => <option key={r.id} value={r.id}>{r.id}: {r.title}</option>)}
                    </select>
                  </label>
                  <button className="primary" disabled={!mergeTarget} onClick={() => { onMerge(sel.id, mergeTarget); setSelected(mergeTarget); setMergeTarget(''); setAction(null); }}>
                    Merge
                  </button>
                  <p className="hint">Me too counts and comments are combined; all reporters keep getting updates.</p>
                </div>
              )}
            </div>
          ) : (
            <p className="hint">Select a report from the list or the map to update, forward, merge or reject it.</p>
          )}
        </section>
      </div>
    </div>
  );
}
