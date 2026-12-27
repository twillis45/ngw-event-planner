// ─── <Ref>: THE ONE WAY COPY POINTS AT SOMETHING THE HOST CAN OPEN (owner 12/15/2026: "look for everything in the app that references something that should click") ───
// Copy that NAMES a place or a count that should open its list ("3 late", "2 unseated", "your Guests list") is drawn through this and nowhere else:
//
//     <Ref to="seating">2 unseated</Ref>        a section door: the same door the plan tiles and the asks use (goToSection)
//     <Ref route={ask.route}>Seat your guests</Ref>   a route: the same executor every ask button runs (routeSheet -> resolveRoute)
//
// ONE DOOR. HostShellV2 provides { open, openRoute, labelOf, has } once (RefDoors below) from ITS OWN goToSection / routeSheet; this file adds no router,
// no second route table and no label of its own. The accessible name of where it goes comes from labelOf(to), which reads sectionGroups (the one label
// source), never from a string typed here.
//
// TRUTH. A Ref with no door (no provider, an unknown section, a route that does not resolve) renders its children as plain text: a link never lies.
//
// AFFORDANCE (canvas rules: raised = tappable; accent ink for a link is not drawn on the boards, so this is the quietest honest mark): a real <button>
// with no chrome, the accent ink (--neu-c-accent-ink, the app's one link ink; NOT the lit key), and a 1px underline offset 3px. No fill, no shadow, no new color.
// HIT AREA. Inline in a sentence the text itself is the target and may be shorter than 44px (WCAG 2.2 SC 2.5.8 allows an inline target; the spacing exception
// applies); the button grows 6px up and down with padding so a thumb has 24px or more of height, and the neighbors in a sentence are words, not targets.
// A block Ref (`block`) is a full-row 44px target. VoiceOver / keyboard: a <button> reads "<text>, <where it opens>, button" and takes Enter and Space.
import { createContext, useContext } from 'react';
import './neu-ref.css';

export const RefDoors = createContext(null);

// `door` = { to, where, go }: a landing the shell already worked out (the one late item), drawn with the same mark.
export function Ref({ to, route, door, block = false, children, className = '', ...rest }) {
  const doors = useContext(RefDoors);
  const where = door ? door.where : doors && (route ? doors.canRoute(route) : doors.has(to)) ? (to ? doors.labelOf(to) : doors.routeLabel(route)) : null;
  if (!where) return <>{children}</>;
  const go = (e) => { e.stopPropagation(); if (door) door.go(); else if (route) doors.openRoute(route); else doors.open(to); };
  return (
    <button type="button" className={'neu-ref' + (block ? ' neu-ref-block' : '') + (className ? ' ' + className : '')} data-ref={to || (door ? door.to : 'route')} onClick={go} {...rest}>
      {children}<span className="sr-only">, opens {where}</span>
    </button>
  );
}

/** The same mark for a value that opens something OUTSIDE the app: an address (maps), a phone (tel:), an email (mailto:). `href` comes from ContactLink's
 *  contactHref (verified data only, never a search URL); a value with no good href renders as plain text. */
export function RefOut({ href, children, outside = false, fit = false }) {
  if (!href) return <>{children}</>;
  return <a className={'neu-ref' + (fit ? ' neu-ref-fit' : '')} href={href} {...(outside ? { target: '_blank', rel: 'noopener noreferrer' } : null)}>{children}<span className="sr-only">{outside ? ', opens in a new tab' : ''}</span></a>;
}
