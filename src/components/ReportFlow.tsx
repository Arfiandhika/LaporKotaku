// Alur lapor 4 langkah, sama dengan storyboard 2 di report:
// 1. AI Generated Report (foto, lokasi, kategori)  2. Detail + cek duplikat
// 3. Ready to send?  4. Report submitted + tracker

import { useMemo, useState } from 'react';
import VoiceNote from './VoiceNote';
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
import { SERIOUSNESS, seriousnessColor, seriousnessHint, type Seriousness } from '../theme';
import { StatusBadge } from './ResidentApp';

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
      {back ? <button className="back" onClick={back}>← Back</button> : <span />}
      <strong>{label}</strong>
      <button className="link" onClick={onClose}>Close</button>
    </div>
  );

  const stepper = (
    <div className="stepper">
      {['Photo', 'Details', 'Review'].map((s, i) => (
        <span key={s} className={i + 1 <= step ? 'on' : ''}>{i + 1}. {s}</span>
      ))}
    </div>
  );

  if (step === 1) {
    return (
      <div className="form">
        {header('New report')}
        {stepper}
        <h3>AI Generated Report</h3>
        <div className="photo-placeholder">
          📷 Photo · {photos} attached
          <button className="link" onClick={() => setPhotos((p) => Math.min(3, p + 1))} disabled={photos >= 3}>+ Add more photos</button>
        </div>
        <label>
          Location *
          {editLoc ? (
            <input value={street} onChange={(e) => setStreet(e.target.value)} onBlur={() => setEditLoc(false)} autoFocus />
          ) : (
            <div className="loc-row">
              <span>📍 {street}</span>
              <button className="link" onClick={() => setEditLoc(true)}>Edit</button>
            </div>
          )}
          <span className="hint">Filled in from GPS. You can edit it if it is wrong.</span>
        </label>
        <div>
          <div className="label-row">Category {aiSuggested && <span className="ai">Suggested by AI</span>}</div>
          {CATEGORIES.map((c) => (
            <label key={c.key} className={`cat ${category === c.key ? 'on' : ''}`}>
              <input
                type="radio"
                name="cat"
                checked={category === c.key}
                onChange={() => { setCategory(c.key); setAiSuggested(false); }}
              />
              <span>
                <strong>{c.label}</strong>
                <span className="muted small">{c.hint}</span>
              </span>
            </label>
          ))}
        </div>
        <button className="primary" onClick={() => setStep(2)}>→ Continue to details</button>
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
                {seriousness === s ? '✓ ' : ''}{s}
              </button>
            ))}
          </div>
          <span className="hint">{seriousness ? seriousnessHint[seriousness] : 'Pick one so the council can prioritise.'}</span>
        </div>
        <label className="check">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
          <span>
            Notify me when the status changes
            <span className="muted small">Updates will appear in My reports. Your personal details won’t appear on the public map.</span>
          </span>
        </label>

        <div>
          <div className="label-row">Check for similar reports nearby</div>
          {similar.length === 0 && <p className="hint">No open {categoryLabel(category).toLowerCase()} reports nearby. Yours looks new.</p>}
          {similar.map(({ r, d }) => (
            <div key={r.id} className="similar">
              <div>
                <strong>{r.title}</strong>
                <div className="muted small">{formatDistance(d)} · {r.street}</div>
                <StatusBadge status={r.status} />
              </div>
              <button className="pill pill-on" onClick={() => onSameIssue(r.id)}>Same issue</button>
            </div>
          ))}
          {similar.length > 0 && <p className="hint">“Same issue” adds your Me too to that report instead of creating a duplicate.</p>}
        </div>

        <button className="primary" disabled={!ok} onClick={() => setStep(3)}>→ Review report</button>
        {!ok && <span className="hint">Fill in the description and seriousness to continue.</span>}
      </div>
    );
  }

  if (step === 3) {
    return (
      <div className="form">
        {header('New report', () => setStep(2))}
        {stepper}
        <h3>Ready to send?</h3>
        <dl className="summary">
          <dt>Category</dt><dd>{categoryLabel(category)}</dd>
          <dt>Location</dt><dd>{street}</dd>
          <dt>Photos</dt><dd>{photos} attached</dd>
          <dt>Title</dt><dd>{title.trim() || '(none)'}</dd>
          <dt>Description</dt><dd>{desc}</dd>
          <dt>Seriousness</dt><dd><span className="sev" style={{ background: seriousnessColor[seriousness ?? 'Moderate'] }}>{seriousness}</span></dd>
          <dt>Status alerts</dt><dd>{notify ? 'On' : 'Off'}</dd>
        </dl>
        <p className="route">This report will be sent to <strong>{AUTHORITY}</strong>, the council for this location.</p>
        <button className="primary" onClick={send}>Submit report</button>
      </div>
    );
  }

  // Step 4: Report submitted
  return (
    <div className="form">
      {header('Report status')}
      <div className="done">✓</div>
      <h3>Report submitted</h3>
      <p className="muted">Thank you for helping keep Petaling Jaya safe. You can follow your report’s progress below.</p>
      <div className="card">
        <div className="row-between"><strong>Report #{submitted?.id}</strong><span className="badge" style={{ background: '#1F9D55' }}>Received</span></div>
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
      <button className="ghost" onClick={onViewMine}>View my reports</button>
      <button className="primary" onClick={onClose}>Back to home</button>
    </div>
  );
}
