// FR23 (bagian audio): bunyi notifikasi saat status laporan berubah.
// Dibuat langsung dengan Web Audio API (standar browser), jadi tidak perlu file suara.
// Nada untuk "Resolved" dibedakan dari nada status lainnya.

import type { Status } from '../theme';

let ctx: AudioContext | null = null;

function getContext(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(ac: AudioContext, freq: number, start: number, duration: number) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  // Fade in/out singkat supaya tidak ada bunyi "klik"
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(0.25, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

export function playStatusSound(status: Status) {
  const ac = getContext();
  const t = ac.currentTime + 0.02;
  if (status === 'Resolved') {
    // Tiga nada naik (C5, E5, G5): kabar baik
    tone(ac, 523.25, t, 0.18);
    tone(ac, 659.25, t + 0.15, 0.18);
    tone(ac, 783.99, t + 0.3, 0.35);
  } else if (status === 'Rejected') {
    // Dua nada turun
    tone(ac, 659.25, t, 0.2);
    tone(ac, 440, t + 0.18, 0.3);
  } else {
    // Dua bip pendek untuk update biasa
    tone(ac, 880, t, 0.12);
    tone(ac, 880, t + 0.18, 0.12);
  }
}

// Dipanggil saat user pertama kali klik apa pun, karena browser
// hanya mengizinkan audio setelah ada interaksi user.
export function unlockAudio() {
  getContext();
}
