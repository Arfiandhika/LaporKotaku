// FR23 (bagian audio): catatan laporan lewat suara (speech-to-text).
// Demo memakai Web Speech API bawaan Chrome/Edge, dalam Bahasa Melayu atau Inggris.
// Di desain produksi (Bab 1.1.2), audio dikirim ke server lalu ke Google Cloud Speech-to-Text,
// dan rekamannya tidak disimpan.

import { useRef, useState } from 'react';
import Icon from './Icon';
import Select from './Select';

// Web Speech API belum punya tipe resmi di TypeScript
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function getRecognitionClass(): (new () => Recognition) | null {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface Props {
  onText: (text: string) => void;
}

export default function VoiceNote({ onText }: Props) {
  const [lang, setLang] = useState<'ms-MY' | 'en-US'>('en-US');
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const recRef = useRef<Recognition | null>(null);
  const Rec = getRecognitionClass();

  const start = () => {
    if (!Rec) return;
    setError('');
    const rec = new Rec();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = true;
    rec.onresult = (e) => {
      let finalText = '';
      let interimText = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalText += res[0].transcript;
        else interimText += res[0].transcript;
      }
      if (finalText) onText(finalText.trim());
      setInterim(interimText);
    };
    rec.onerror = (e) => {
      setError(e.error === 'not-allowed' ? 'Microphone permission was denied.' : `Could not transcribe (${e.error}). Please type instead.`);
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
      setInterim('');
    };
    recRef.current = rec;
    rec.start();
    setListening(true);
  };

  const stop = () => recRef.current?.stop();

  if (!Rec) {
    return <p className="hint">Voice input needs Chrome or Edge. You can still type the description.</p>;
  }

  return (
    <div className="voice">
      <button
        type="button"
        className={`mic ${listening ? 'mic-on' : ''}`}
        onPointerDown={start}
        onPointerUp={stop}
        onPointerLeave={() => listening && stop()}
        aria-label="Hold to speak"
      >
        <span className="mic-icon"><Icon name="mic" size={16} /></span>
        {listening ? (
          <>
            <span className="wave" aria-hidden><i /><i /><i /><i /><i /></span>
            Listening… release
          </>
        ) : (
          'Hold to speak'
        )}
      </button>
      <Select
        value={lang}
        onChange={setLang}
        label="Voice language"
        className="select-lang"
        options={[
          { value: 'en-US', label: 'English' },
          { value: 'ms-MY', label: 'Bahasa Melayu' },
        ]}
      />
      {interim && <p className="interim">“{interim}”</p>}
      {error && <p className="hint error">{error}</p>}
    </div>
  );
}
