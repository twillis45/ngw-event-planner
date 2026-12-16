// ─── VOICE INPUT: ONE MODULE (owner 12/15/2026: "microphone ... not working for a long time") ─────────────────────────
// The Web Speech API's failure modes, said in plain language. The host shell and the legacy CRA VoiceButton both read
// voiceProblem(), so a code is worded in exactly one place. Verified in Chromium emulation; not on a Samsung device.

export const speechCtor = () => (typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null) || null;

// ?micdebug=1 — read at module load, because query params are stripped during boot.
export const MIC_DEBUG = (() => { try { return new URLSearchParams(window.location.search).get('micdebug') === '1'; } catch { return false; } })();

export const UNSUPPORTED = 'Voice typing isn’t available in this browser. Type above, or tap the microphone key on your keyboard.';

// code -> the one sentence shown, and whether trying again could help.
export function voiceProblem(code) {
  switch (code) {
    case 'not-allowed':
      return 'Microphone is blocked for this site. Tap the lock icon in the address bar, open Site settings, set Microphone to Allow, then try again.';
    case 'service-not-allowed':
      return UNSUPPORTED;   // the browser has no speech engine for this page; the mic itself is fine
    case 'audio-capture':
      return 'No microphone found. Plug one in or check that another app isn’t using it.';
    case 'network':
      return 'Voice typing needs an internet connection right now. Type it instead, or try again.';
    case 'language-not-supported':
      return UNSUPPORTED;
    case 'no-start':
      return 'Voice typing didn’t start. Check the microphone permission for this site, then try again.';
    case 'no-speech':
      return 'I didn’t hear anything. Try again a little closer to the microphone.';
    default:
      return 'Couldn’t hear that. Try again or type it.';
  }
}

// One line the owner can read at a glance: secure, engine present, permission, last error, user agent.
export async function micCheckLine(lastError) {
  let perm = 'unknown';
  try {
    if (navigator.permissions && navigator.permissions.query) perm = (await navigator.permissions.query({ name: 'microphone' })).state;
  } catch { perm = 'query unsupported'; }
  return `secure: ${typeof window !== 'undefined' && window.isSecureContext ? 'yes' : 'NO'} · SpeechRecognition: ${speechCtor() ? 'yes' : 'NO'} · permission: ${perm} · last error: ${lastError || 'none'} · UA: ${navigator.userAgent}`;
}

// The controller. A fresh recognizer per cycle (WebKit guidance), restart while the host still wants it, give up
// loudly when a recognizer ends faster than a person can speak, and never build two at once.
//   hooks: onText(text) onState(listening) onProblem(code) — all optional callers' own state setters.
export function createVoice({ onText, onState, onProblem, idleMs = 20000, lang = 'en-US', continuous = true, interim = true }) {
  let want = false; let rec = null; let finals = ''; let heard = false; let startedAt = 0; let fastEnds = 0; let idle = null; let restarts = 0;
  const clearIdle = () => { if (idle) { clearTimeout(idle); idle = null; } };
  const armIdle = () => { clearIdle(); idle = setTimeout(() => stop('idle'), idleMs); };
  const settle = () => { want = false; clearIdle(); onState && onState(false); };
  const problem = (code) => { settle(); onProblem && onProblem(code); };

  const make = () => {
    const Ctor = speechCtor();
    const r = new Ctor();
    r.lang = lang; r.continuous = continuous; r.interimResults = interim; r.maxAlternatives = 1;
    r.onstart = () => { startedAt = Date.now(); };
    r.onresult = (ev) => {
      armIdle(); heard = true; fastEnds = 0;
      let live = '';
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        const res = ev.results[i];
        const chunk = (res[0] && res[0].transcript) || '';
        if (res.isFinal) finals = `${finals} ${chunk}`.replace(/\s+/g, ' ').trim();
        else live += chunk;
      }
      const text = `${finals} ${live}`.replace(/\s+/g, ' ').trim();
      if (text && onText) onText(text, finals);
    };
    r.onerror = (ev) => {
      const code = (ev && ev.error) || '';
      if (code === 'no-speech') return;                       // a pause; onend restarts
      if (code === 'aborted') { settle(); return; }           // our own stop
      problem(code || 'unknown');
    };
    r.onend = () => {
      if (!want) return;
      // Ended faster than speech is possible and nothing was heard: the engine is not starting. Two in a row: say so.
      if (!heard && Date.now() - startedAt < 700) fastEnds += 1; else fastEnds = 0;
      if (fastEnds >= 2) { problem('no-start'); return; }
      if (restarts < 40) {
        restarts += 1;
        try { rec = make(); rec.start(); return; } catch { /* fall through */ }
      }
      problem('no-start');
    };
    return r;
  };

  function start() {
    if (want) return false;                                    // double tap
    if (!speechCtor()) { onProblem && onProblem('unsupported'); return false; }
    want = true; finals = ''; heard = false; fastEnds = 0; restarts = 0; startedAt = Date.now();
    try { rec = make(); onState && onState(true); rec.start(); armIdle(); return true; }
    catch { problem('no-start'); return false; }
  }
  function stop(why) {
    const wasHeard = heard; const was = want;
    want = false; clearIdle();
    try { rec && rec.stop(); } catch { /* already stopped */ }
    onState && onState(false);
    if (was && !wasHeard && why !== 'silent') onProblem && onProblem('no-speech');
  }
  return { start, stop, isWanted: () => want };
}
