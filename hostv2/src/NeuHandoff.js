// ─── THE HANDOFF (canvas P1, owner 12/12/2026) ───────────────────────────────────────────────────────────────────────────
// When a step is done the finished card visibly becomes progress: a copy of it flies into that step's light (bloom), the light
// lands, and the next step rises (settle). It is a DECORATION of a state change that has already happened: the copy is
// aria-hidden, inert and takes no tap, carries no ids, and is removed when it lands; nothing here owns a fact or a write, and it
// says nothing about money or sending. Under prefers-reduced-motion there is no flight at all (the state still changes, instantly).
// ONE SOURCE: every duration, easing and distance is neuTokens.json's motion group (partDone: "bead blooms 360, then the next
// key rises and lights (settle 240)").
import { useEffect, useRef } from 'react';
import TOK from './neuTokens.json';

const M = TOK.motion;
const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

function land(light) {
  if (!light || !light.animate) return;
  light.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: M.dur.settle, easing: M.ease.out });
}

function fly(root, snap, index) {
  const lights = root.querySelector('[data-vn-kick] .neu-dt-lights');
  if (!lights || !snap.node.animate) return;
  const light = lights.children[index] || lights;
  const to = light.getBoundingClientRect();
  const r = snap.rect;
  const ghost = snap.node;
  ghost.removeAttribute('id');
  ghost.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
  ghost.setAttribute('data-handoff-ghost', '');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  Object.assign(ghost.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px',
    margin: '0', pointerEvents: 'none', zIndex: '80', transformOrigin: 'center' });
  root.appendChild(ghost);
  const dx = to.left + to.width / 2 - (r.left + r.width / 2), dy = to.top + to.height / 2 - (r.top + r.height / 2);
  const end = () => { ghost.remove(); land(light); };
  const a = ghost.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + M.travel.shrink + ')', opacity: 0 }],
    { duration: M.dur.bloom, easing: M.ease.inOut, fill: 'forwards' });
  a.onfinish = end; a.oncancel = end;
  setTimeout(() => { if (ghost.isConnected) end(); }, M.dur.bloom + 400);          // a stalled animation never leaves a card on the screen
}

// Next step rises once the card has left.
function rise(body) {
  if (!body.animate) return;
  body.animate([{ opacity: 0, transform: 'translateY(' + M.travel.rise + 'px)' }, { opacity: 1, transform: 'none' }],
    { duration: M.dur.settle, delay: Math.round(M.dur.bloom / 2), easing: M.ease.out, fill: 'backwards' });
}

/** key: the step on screen. order: the step keys, in the light order. finished(k): is that step done now.
 *  Call from the page that owns the step; bodyRef is the element that holds the step's cards. */
export function useHandoff(key, order, finished, bodyRef) {
  const prev = useRef(key);
  const snap = useRef(null);
  useEffect(() => {                                       // after every commit: remember what is on screen, and play the handoff if the step changed
    const body = bodyRef.current;
    if (!body) return;
    if (prev.current !== key) {
      const from = prev.current;
      prev.current = key;
      const index = order.indexOf(from);
      const root = body.closest('[data-neu]');
      // only when finishing it is what moved the page on (a tap between steps that were already done does not fly)
      if (!reduced() && root && index >= 0 && finished(from) && snap.current && snap.current.key === from && !snap.current.done) {
        fly(root, snap.current, index);
        rise(body);
      }
    }
    const card = body.firstElementChild;
    snap.current = card ? { key, node: card.cloneNode(true), rect: card.getBoundingClientRect(), done: !!finished(key) } : null;
  });
}
