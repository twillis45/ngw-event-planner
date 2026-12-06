// ─── A SWIPE ACROSS THE CARD STEPS, HOWEVER SMALL THE CARD (12/6/2026) ───────
// The class: a sideways swipe stepped only past a fixed 48px, while the card
// being swiped can be narrower than that swipe. The looks deck shows the whole
// invite scaled to the room above its controls, so on a short landscape
// window (860x430) the card is 71px wide: a swipe across 60% of it is 43px and
// sprang back (theLooksDeckIsTheCard.spec.mjs, landscape project, measured
// with a probe 12/6/2026). One source: useSwipeStep's step distance, used by
// every kit swipe (the looks deck, the message styles, the text queue).
// Sweep: every card width from 40 to 1200px.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import useSwipeStep, { STEP_PX, stepPx } from '../../guestsKit/useSwipeStep.js';

global.IS_REACT_ACT_ENVIRONMENT = true;

const WIDTHS = Array.from({ length: 1161 }, (_, i) => 40 + i);

describe('the step distance follows the card', () => {
  it.each([[40], [71], [120], [160], [254], [390], [1200]])('a %ipx card', (w) => {
    expect(stepPx(w)).toBeLessThanOrEqual(STEP_PX);
  });
  it('a swipe across 60% of any card steps; a nudge under a quarter of it does not', () => {
    const bad = WIDTHS.filter((w) => !(stepPx(w) <= 0.6 * w && stepPx(w) >= Math.min(STEP_PX, w / 4) && stepPx(w) <= STEP_PX));
    expect(bad).toEqual([]);
  });
  it('a card at least 144px wide keeps the 48px step', () => {
    expect(WIDTHS.filter((w) => w >= 144 && stepPx(w) !== STEP_PX)).toEqual([]);
  });
});

describe('the hook measures the card it is given', () => {
  let host, root, api, steps;
  function Probe({ item }) { api = useSwipeStep((d) => steps.push(d), item); return null; }
  const el = (w) => ({ getBoundingClientRect: () => ({ width: w }), setPointerCapture() {} });
  const drag = (stage, from, to) => {
    const h = api.handlers;
    act(() => { h.onPointerDown({ pointerType: 'touch', button: 0, clientX: from, clientY: 100, pointerId: 1, currentTarget: stage }); });
    for (let i = 1; i <= 8; i++) act(() => { h.onPointerMove({ clientX: from + ((to - from) * i) / 8, clientY: 100, pointerId: 1 }); });
    act(() => { h.onPointerUp({ pointerId: 1 }); });
  };
  beforeEach(() => { steps = []; host = document.createElement('div'); root = createRoot(host); });
  afterEach(() => { act(() => root.unmount()); });

  it('a 43px swipe across a 71px card in a 600px stage steps one look', () => {
    const card = { current: el(71) };
    act(() => { root.render(React.createElement(Probe, { item: card })); });
    drag(el(600), 561, 518);
    expect(steps).toEqual([1]);
    drag(el(600), 518, 561);
    expect(steps).toEqual([1, -1]);
  });
  it('a short drag on the same card springs back', () => {
    const card = { current: el(71) };
    act(() => { root.render(React.createElement(Probe, { item: card })); });
    drag(el(600), 561, 551);
    expect(steps).toEqual([]);
  });
  it('with no card given, the swiped element is the card, and 48px still holds on a wide one', () => {
    act(() => { root.render(React.createElement(Probe, {})); });
    drag(el(366), 300, 260);
    expect(steps).toEqual([]);
    drag(el(366), 300, 250);
    expect(steps).toEqual([1]);
  });
});
