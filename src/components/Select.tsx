// Dropdown kustom pengganti <select> bawaan browser, supaya daftar pilihannya
// ikut gaya membulat aplikasi. Tetap bisa dipakai dengan keyboard (panah, Enter, Esc).

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import Icon from './Icon';

export type Option<T extends string> = { value: T; label: string; dot?: string };

interface Props<T extends string> {
  value: T;
  options: Option<T>[];
  onChange: (v: T) => void;
  label?: string; // aria-label
  className?: string;
}

export default function Select<T extends string>({ value, options, onChange, label, className }: Props<T>) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = options.find((o) => o.value === value) ?? options[0];

  // Tutup saat klik di luar
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!rootRef.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [open]);

  // Pilihan yang disorot ikut terlihat saat digulir dengan keyboard
  useEffect(() => {
    if (open) rootRef.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const openList = () => { setActive(Math.max(0, options.findIndex((o) => o.value === value))); setOpen(true); };
  const pick = (i: number) => { onChange(options[i].value); setOpen(false); };

  const onKey = (e: KeyboardEvent) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openList(); }
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(options.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(active); }
    else if (e.key === 'Escape' || e.key === 'Tab') setOpen(false);
  };

  return (
    <div className={`select ${open ? 'open' : ''} ${className ?? ''}`} ref={rootRef}>
      <button
        type="button"
        className="select-trigger"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKey}
      >
        {current?.dot && <span className="dot" style={{ background: current.dot }} />}
        <span className="select-value">{current?.label}</span>
        <Icon name="chevronRight" size={15} className="select-chev" />
      </button>
      {open && (
        <ul className="select-list" role="listbox" id={listId}>
          {options.map((o, i) => (
            <li
              key={o.value}
              data-i={i}
              role="option"
              aria-selected={o.value === value}
              className={`${i === active ? 'active' : ''} ${o.value === value ? 'chosen' : ''}`}
              onPointerEnter={() => setActive(i)}
              onClick={() => pick(i)}
            >
              {o.dot && <span className="dot" style={{ background: o.dot }} />}
              <span className="grow">{o.label}</span>
              {o.value === value && <Icon name="check" size={14} stroke={2.6} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
