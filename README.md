# LaporKotaku: visual & audio demo

A web demo of the map, voice note and alert sound features of LaporKotaku, for the pilot council Majlis Bandaraya Petaling Jaya (MBPJ). All reports are dummy data.

## Run it

Needs Node.js 20.19 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173 in Chrome or Edge.

## What to try

Choose **Side by side**: the resident app is on the left and the MBPJ dashboard is on the right.

1. **Map:** on Home, filter reports and tap a pin. Pin colour shows status and pin size shows Me too count.
2. **Voice note:** tap the camera button, go to the details step, hold **Hold to speak** and say the description.
3. **Alert sound:** on the dashboard, open *Three streetlights out*, set it to **Resolved** and save. The phone shows a notification and plays a sound.

## APIs used

| Feature | API |
| --- | --- |
| Map | MapLibre GL JS (WebGL) with OpenStreetMap tiles |
| Voice note | Web Speech API |
| Alert sound | Web Audio API |

## Notes

- The base map needs internet. Without it, the pins still show on a plain background.
- Voice notes only work in Chrome and Edge.
- There is no backend, so data resets when the page is refreshed.
- Colours are set in `src/theme.ts`.