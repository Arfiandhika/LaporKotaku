// Dashboard authority untuk MBPJ, mengikuti storyboard 4 di report:
// daftar Highest Me too (FR17), Top Hoax (FR8), peta area, Forward (FR16),
// Reject dengan alasan (FR18), Merge (FR19), statistik (FR20), ubah keparahan (FR21).

import { useMemo, useState, type CSSProperties } from 'react';
import ReportMap from './ReportMap';
import { Empty, Legend, Segmented, StatusBadge } from './ResidentApp';
import Icon, { categoryIcon, type IconName } from './Icon';
import Select from './Select';
import { CATEGORIES, categoryLabel, type CategoryKey, type Report } from '../data/reports';
import { SERIOUSNESS, seriousnessColor, statusColor, STATUSES, type Seriousness, type Status } from '../theme';

const STATUS_ICON: Record<Status, IconName> = {
  Submitted: 'inbox',
  'Under Review': 'clock',
  'In Progress': 'refresh',
  Resolved: 'checkCircle',
  Rejected: 'ban',
};
const tint = (c: string) => ({ '--c': c }) as CSSProperties;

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
        <div className="dash-title">
          <span className="brand-mark"><Icon name="building" size={18} /></span>
          <div>
            <strong>Authority Dashboard</strong>
            <div className="muted small">Majlis Bandaraya Petaling Jaya (MBPJ) · demo data</div>
          </div>
        </div>
        <div className="officer">
          <div className="officer-text"><strong>Encik Idris</strong><span className="muted small">Maintenance Officer</span></div>
          <span className="avatar">EI</span>
        </div>
      </header>

      <div className="kpis">
        {STATUSES.map((s) => (
          <button
            key={s}
            className={`kpi ${status === s ? 'on' : ''}`}
            style={tint(statusColor[s])}
            onClick={() => setStatus(status === s ? 'all' : s)}
            title={`Filter: ${s}`}
          >
            <span className="kpi-icon"><Icon name={STATUS_ICON[s]} size={16} /></span>
            <b>{inArea.filter((r) => r.status === s).length}</b>
            <span>{s}</span>
          </button>
        ))}
        <div className="kpi static" style={tint('#0F766E')}>
          <span className="kpi-icon"><Icon name="clock" size={16} /></span>
          <b>{avgDays}<small> days</small></b>
          <span>Avg. to resolve</span>
        </div>
      </div>

      <div className="dash-grid">
        <section className="dash-list">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              ['metoo', 'Highest Me too', 'thumbsUp'],
              ['hoax', 'Top Hoax', 'flag'],
            ]}
          />
          <div className="filters">
            <Select<CategoryKey | 'all'> value={category} onChange={setCategory} label="Filter by category" options={[{ value: 'all', label: 'All categories' }, ...CATEGORIES.map((c) => ({ value: c.key, label: c.label }))]} />
            <Select<Status | 'all'> value={status} onChange={setStatus} label="Filter by status" options={[{ value: 'all', label: 'All statuses' }, ...STATUSES.map((s) => ({ value: s, label: s, dot: statusColor[s] }))]} />
          </div>
          <p className="muted small list-note">{tab === 'metoo' ? 'Sorted by Me too, then seriousness, then oldest first' : 'Reports with Hoax flags, most flagged first'}</p>
          <ul>
            {list.map((r) => (
              <li key={r.id} className={r.id === selected ? 'sel' : ''} onClick={() => select(r.id)} style={tint(statusColor[r.status])}>
                <span className="post-icon sm"><Icon name={categoryIcon[r.category]} size={16} /></span>
                <div className="grow">
                  <div className="row-between top">
                    <strong className="post-title">{r.title}</strong>
                    <StatusBadge status={r.status} />
                  </div>
                  <div className="meta"><span className="mono">{r.id}</span> · {r.street}</div>
                  <div className="small row-start">
                    <span className="metric"><Icon name="thumbsUp" size={12} />{r.meToo}</span>
                    <span className="sev" style={{ background: seriousnessColor[r.seriousness] }}>{r.seriousness}</span>
                    {r.hoax > 0 && <span className={r.hoax >= HOAX_WARNING ? 'warn-chip' : 'metric muted'}><Icon name="flag" size={12} />{r.hoax} Hoax{r.hoax >= HOAX_WARNING ? ', check first' : ''}</span>}
                  </div>
                </div>
              </li>
            ))}
            {list.length === 0 && <Empty icon="inbox" text="No reports." />}
          </ul>
        </section>

        <section className="dash-map">
          <div className="map-box">
            <ReportMap reports={list} selectedId={selected} onSelect={select} zoom={11.6} />
          </div>
          <Legend />
          {sel ? (
            <div className="card detail-card" key={sel.id}>
              <div className="row-between top">
                <div className="row-start">
                  <span className="post-icon" style={tint(statusColor[sel.status])}><Icon name={categoryIcon[sel.category]} size={20} /></span>
                  <div>
                    <span className="mono muted small">{sel.id}</span>
                    <h3 className="card-title">{sel.title}</h3>
                  </div>
                </div>
                <StatusBadge status={sel.status} />
              </div>
              <div className="meta"><Icon name="pin" size={12} />{categoryLabel(sel.category)} · {sel.street} · reported {sel.createdAt}</div>
              {sel.note && <p>{sel.note}</p>}
              <div className="row-start gap small">
                <span className="muted">Seriousness</span>
                {SERIOUSNESS.map((s) => (
                  <button key={s} className={`sev-btn sm ${sel.seriousness === s ? 'on' : ''}`} style={{ background: seriousnessColor[s] }} onClick={() => onSeriousness(sel.id, s)}>{s}</button>
                ))}
              </div>

              <div className="actions">
                <button className={action === 'status' ? 'primary' : 'soft'} onClick={() => setAction('status')}><Icon name="refresh" size={15} />Update status</button>
                <button className={action === 'forward' ? 'primary' : 'soft'} onClick={() => setAction('forward')}><Icon name="forward" size={15} />Forward</button>
                <button className={action === 'merge' ? 'primary' : 'soft'} onClick={() => setAction('merge')} disabled={mergeOptions.length === 0}><Icon name="merge" size={15} />Merge</button>
                <button className={action === 'reject' ? 'danger-btn' : 'soft danger-text'} onClick={() => setAction('reject')}><Icon name="ban" size={15} />Reject</button>
              </div>

              {action === 'status' && (
                <div className="status-form">
                  <label>
                    New status
                    <Select value={nextStatus} onChange={setNextStatus} options={STATUSES.filter((s) => s !== 'Rejected').map((s) => ({ value: s, label: s, dot: statusColor[s] }))} />
                  </label>
                  <button className="primary" disabled={nextStatus === sel.status} onClick={() => { onChangeStatus(sel.id, nextStatus); setAction(null); }}>
                    <Icon name="bell" size={15} />Save &amp; notify residents
                  </button>
                </div>
              )}

              {action === 'reject' && (
                <div className="status-form">
                  <label>
                    Reason (required)
                    <Select value={reason} onChange={setReason} options={REJECT_REASONS.map((x) => ({ value: x, label: x }))} />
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
                    <Select value={forwardTo} onChange={setForwardTo} options={FORWARD_TO.map((x) => ({ value: x, label: x }))} />
                  </label>
                  <button className="primary" onClick={() => { onForward(sel.id, forwardTo); setSelected(null); setAction(null); }}>Forward report</button>
                </div>
              )}

              {action === 'merge' && (
                <div className="status-form">
                  <label>
                    Merge into
                    <Select value={mergeTarget} onChange={setMergeTarget} options={[{ value: '', label: 'Choose a report…' }, ...mergeOptions.map((r) => ({ value: r.id, label: `${r.id}: ${r.title}` }))]} />
                  </label>
                  <button className="primary" disabled={!mergeTarget} onClick={() => { onMerge(sel.id, mergeTarget); setSelected(mergeTarget); setMergeTarget(''); setAction(null); }}>
                    Merge
                  </button>
                  <p className="hint">Me too counts and comments are combined; all reporters keep getting updates.</p>
                </div>
              )}
            </div>
          ) : (
            <Empty icon="pin" text="Select a report from the list or the map to update, forward, merge or reject it." />
          )}
        </section>
      </div>
    </div>
  );
}
