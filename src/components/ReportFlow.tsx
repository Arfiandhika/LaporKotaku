// Alur lapor 4 langkah, sama dengan storyboard 2 di report:
// 1. AI Generated Report (foto, lokasi, kategori)  2. Detail + cek duplikat
// 3. Ready to send?  4. Report submitted + tracker

import { useMemo, useState, type CSSProperties } from 'react';
import VoiceNote from './VoiceNote';
import Icon, { categoryIcon } from './Icon';
import { StatusBadge } from './ResidentApp';
import {
  AUTHORITY,
  CATEGORIES,
  categoryLabel,
  distanceFromUser,
  formatDistance,
  today,
  USER_LOCATION,
  USER_STREET,
  type CategoryKey,
  type Report,
} from '../data/reports';
import { SERIOUSNESS, seriousnessColor, seriousnessHint, statusColor, type Seriousness } from '../theme';

interface Props {
  reports: Report[];
  onClose: () => void;
  onSubmit: (r: Report, notify: boolean) => void;
  onSameIssue: (id: string) => void;
  onViewMine: () => void;
}

const MAX_DESC = 500;
const NEARBY_RADIUS_M = 800; // radius cek duplikat (FR9)

export default function ReportFlow({ reports, onClose, onSubmit, onSameIssue, onViewMine }: Props) {
  const [step, setStep] = useState(1);
  const [photos, setPhotos] = useState(1);
  const [street, setStreet] = useState(USER_STREET);
  const [editLoc, setEditLoc] = useState(false);
  const [category, setCategory] = useState<CategoryKey>('road'); // saran AI (FR3)
  const [aiSuggested, setAiSuggested] = useState(true);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [seriousness, setSeriousness] = useState<Seriousness | null>(null);
  const [notify, setNotify] = useState(true);
  const [submitted, setSubmitted] = useState<Report | null>(null);

  // FR9: laporan terbuka dengan kategori sama di dekat lokasi
  const similar = useMemo(
    () =>
      reports
        .filter((r) => r.category === category && r.status !== 'Resolved' && r.status !== 'Rejected')
        .map((r) => ({ r, d: distanceFromUser(r.lng, r.lat) }))
        .filter((x) => x.d <= NEARBY_RADIUS_M)
        .sort((a, b) => a.d - b.d),
    [reports, category],
  );

  const send = () => {
    const id = `MBPJ-${Math.floor(2000 + Math.random() * 7000)}`;
    const report: Report = {
      id,
      title: title.trim() || `${categoryLabel(category)} at ${street}`,
      note: desc.trim(),
      category,
      status: 'Submitted',
      seriousness: seriousness ?? 'Moderate',
      // Lokasi dari "GPS" warga, sedikit digeser supaya tidak menumpuk dengan pin lain
      lng: USER_LOCATION[0] + 0.0012,
      lat: USER_LOCATION[1] - 0.0009,
      street,
      meToo: 0,
      hoax: 0,
      createdAt: today(),
      history: [{ status: 'Submitted', date: today() }],
      comments: [],
      mine: true,
    };
    onSubmit(report, notify);
    setSubmitted(report);
    setStep(4);
  };

  const header = (label: string, back?: () => void) => (
    <div className="flow-head">
      {back ? <button className="icon-btn" onClick={back} aria-label="Back"><Icon name="arrowLeft" size={18} /></button> : <span className="icon-btn ghosted" />}
      <strong>{label}</strong>
      <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" size={18} /></button>
    </div>
  );

  const stepper = (
    <div className="stepper">
      {['Photo', 'Details', 'Review'].map((s, i) => (
        <span key={s} className={i + 1 < step ? 'done-step' : i + 1 === step ? 'on' : ''}>
          <i>{i + 1 < step ? <Icon name="check" size={11} stroke={3} /> : i + 1}</i>{s}
        </span>
      ))}
    </div>
  );

  if (step === 1) {
    return (
      <div className="form">
        {header('New report')}
        {stepper}
        <h3 className="flow-title"><Icon name="sparkles" size={18} className="accent" />AI Generated Report</h3>
        <div className="viewfinder">
          <span className="vf-corner tl" /><span className="vf-corner tr" /><span className="vf-corner bl" /><span className="vf-corner br" />
          <Icon name={categoryIcon[category]} size={40} stroke={1.5} />
          <span className="vf-count"><Icon name="image" size={12} />{photos} / 3 photos</span>
          <button className="vf-add" onClick={() => setPhotos((p) => Math.min(3, p + 1))} disabled={photos >= 3}><Icon name="plus" size={14} />Add photo</button>
        </div>
        <label>
          Location *
          {editLoc ? (
            <input value={street} onChange={(e) => setStreet(e.target.value)} onBlur={() => setEditLoc(false)} autoFocus />
          ) : (
            <div className="loc-row">
              <span className="loc-pin"><Icon name="pin" size={16} /></span>
              <span className="grow">{street}</span>
              <button className="link" onClick={() => setEditLoc(true)}>Edit</button>
            </div>
          )}
          <span className="hint">Filled in from GPS. You can edit it if it is wrong.</span>
        </label>
        <div>
          <div className="label-row">Category {aiSuggested && <span className="ai"><Icon name="sparkles" size={11} />Suggested by AI</span>}</div>
          <div className="cat-grid">
            {CATEGORIES.map((c) => (
              <label key={c.key} className={`cat ${category === c.key ? 'on' : ''}`} title={c.hint}>
                <input
                  type="radio"
                  name="cat"
                  checked={category === c.key}
                  onChange={() => { setCategory(c.key); setAiSuggested(false); }}
                />
                <span className="cat-icon"><Icon name={categoryIcon[c.key]} size={18} /></span>
                <span className="cat-text">
                  <strong>{c.label}</strong>
                  <span className="muted small">{c.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
        <div className="sticky-cta">
          <button className="primary block" onClick={() => setStep(2)}>Continue to details<Icon name="arrowRight" size={16} /></button>
        </div>
      </div>
    );
  }

  if (step === 2) {
    const ok = desc.trim().length > 0 && seriousness !== null;
    return (
      <div className="form">
        {header('New report', () => setStep(1))}
        {stepper}
        <label>
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Pothole near the junction" />
        </label>
        <label>
          Description *
          <textarea
            value={desc}
            maxLength={MAX_DESC}
            onChange={(e) => setDesc(e.target.value)}
            rows={3}
            placeholder="Type, or hold the microphone button below"
          />
          <span className="hint right">{desc.length} / {MAX_DESC}</span>
        </label>
        <VoiceNote onText={(t) => setDesc((prev) => (prev ? `${prev} ${t}` : t).slice(0, MAX_DESC))} />
        <div>
          <div className="label-row">How serious is it? *</div>
          <div className="sev-row">
            {SERIOUSNESS.map((s) => (
              <button
                key={s}
                type="button"
                className={`sev-btn ${seriousness === s ? 'on' : ''}`}
                style={{ background: seriousnessColor[s] }}
                onClick={() => setSeriousness(s)}
              >
                {seriousness === s && <Icon name="check" size={14} stroke={3} />}{s}
              </button>
            ))}
          </div>
          <span className="hint">{seriousness ? seriousnessHint[seriousness] : 'Pick one so the council can prioritise.'}</span>
        </div>
        <label className="switch-row">
          <span className="set-icon"><Icon name="bell" size={17} /></span>
          <span className="grow">
            Notify me when the status changes
            <span className="muted small block">Updates will appear in My reports. Your personal details won’t appear on the public map.</span>
          </span>
          <input type="checkbox" className="switch" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
        </label>

        <div>
          <div className="label-row">Similar reports nearby</div>
          {similar.length === 0 && <div className="callout ok"><Icon name="shield" size={16} /><span>No open {categoryLabel(category).toLowerCase()} reports nearby. Yours looks new.</span></div>}
          {similar.map(({ r, d }) => (
            <div key={r.id} className="similar">
              <span className="post-icon sm" style={{ '--c': statusColor[r.status] } as CSSProperties}><Icon name={categoryIcon[r.category]} size={16} /></span>
              <div className="grow">
                <strong>{r.title}</strong>
                <div className="muted small">{formatDistance(d)} · {r.street}</div>
                <StatusBadge status={r.status} />
              </div>
              <button className="pill pill-on" onClick={() => onSameIssue(r.id)}>Same issue</button>
            </div>
          ))}
          {similar.length > 0 && <p className="hint">“Same issue” adds your Me too to that report instead of creating a duplicate.</p>}
        </div>

        <div className="sticky-cta">
          {!ok && <span className="hint center">Fill in the description and seriousness to continue.</span>}
          <button className="primary block" disabled={!ok} onClick={() => setStep(3)}>Review report<Icon name="arrowRight" size={16} /></button>
        </div>
      </div>
    );
  }

  if (step === 3) {
    return (
      <div className="form">
        {header('New report', () => setStep(2))}
        {stepper}
        <h3 className="flow-title">Ready to send?</h3>
        <div className="summary-card">
          <dl className="summary">
            <dt>Category</dt><dd><Icon name={categoryIcon[category]} size={14} />{categoryLabel(category)}</dd>
            <dt>Location</dt><dd><Icon name="pin" size={14} />{street}</dd>
            <dt>Photos</dt><dd><Icon name="image" size={14} />{photos} attached</dd>
            <dt>Title</dt><dd>{title.trim() || <span className="muted">(none)</span>}</dd>
            <dt>Description</dt><dd>{desc}</dd>
            <dt>Seriousness</dt><dd><span className="sev" style={{ background: seriousnessColor[seriousness ?? 'Moderate'] }}>{seriousness}</span></dd>
            <dt>Status alerts</dt><dd>{notify ? 'On' : 'Off'}</dd>
          </dl>
        </div>
        <div className="callout ok"><Icon name="building" size={16} /><span>This report will be sent to <strong>{AUTHORITY}</strong>, the council for this location.</span></div>
        <div className="sticky-cta">
          <button className="primary block" onClick={send}><Icon name="send" size={16} />Submit report</button>
        </div>
      </div>
    );
  }

  // Step 4: Report submitted
  return (
    <div className="form">
      {header('Report status')}
      <div className="success">
        <div className="done"><Icon name="check" size={30} stroke={3} /></div>
        <h3>Report submitted</h3>
        <p className="muted">Thank you for helping keep Petaling Jaya safe. You can follow your report’s progress below.</p>
      </div>
      <div className="card">
        <div className="row-between"><strong>Report #{submitted?.id}</strong><span className="badge" style={{ '--c': statusColor.Resolved } as CSSProperties}>Received</span></div>
        <div className="small">{categoryLabel(category)} · {street}</div>
        <div className="muted small">Sent to {AUTHORITY} · {seriousness} seriousness</div>
      </div>
      <h4>Track your report</h4>
      <ol className="tracker">
        <li className="on"><strong>Report received</strong><span className="muted small">Today · Sent to MBPJ</span></li>
        <li><strong>Under review</strong><span className="muted small">The council team will assess your report</span></li>
        <li><strong>Repair in progress</strong><span className="muted small">Work is scheduled or underway</span></li>
        <li><strong>Resolved</strong><span className="muted small">You’ll be notified when the repair is complete</span></li>
      </ol>
      <p className="hint">{notify ? 'We’ll notify you, with a sound, when the status changes.' : 'Status alerts are off for this report.'}</p>
      <div className="btn-stack">
        <button className="primary block" onClick={onClose}><Icon name="home" size={16} />Back to home</button>
        <button className="soft block" onClick={onViewMine}>View my reports</button>
      </div>
    </div>
  );
}
