// "WHAT WENT OUT" SAYS HOW IT WENT OUT (coordinator relay, 12/1/2026; owner,
// UX_07/UX_08): the record's line is lib/guestPath inviteSentLine, its own
// date kept, never a bare "Sent". Both records: the shell's InviteSentRecord
// and the guests kit's SentSheet. The same three plans as the e2e.
import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import InviteSentRecord from '../src/InviteSentRecord.jsx';
import { SentSheet } from '@app/guestsKit/InviteSheets.jsx';
import { inviteSentLabel } from '@app/lib/guestPath';

const AT = '2026-12-01T15:00:00.000Z';
const msg = { at: AT, subject: 'You’re invited', body: 'Come celebrate Dana.', voice: 'as-written' };
const BASE = { id: 'ev', guestCount: 12, guestMode: 'list', invitesSentAt: AT, invitesSentMessage: msg, guests: [] };
const PLANS = [
  ['old plan, no one named', BASE, 'Link shared'],
  ['marked by the host', { ...BASE, invitesSentVia: 'marked' }, 'You marked it sent'],
  ['two named guests got it', { ...BASE, invitesSentVia: 'delivered', guests: [
    { id: 'g1', name: 'Rosa Lane', email: 'rosa@example.com', invitedAt: AT, invitedVia: 'email' },
    { id: 'g2', name: 'Sam Ortiz', phone: '555-010-2211', invitedAt: AT, invitedVia: 'text' },
    { id: 'g3', name: 'Ann Cho' }] }, 'Sent to 2'],
];
const sentAt = (html) => (/data-sent-at[^>]*>([^<]*)</.exec(html) || [])[1] || '';

describe('What went out says how it went out', () => {
  for (const [what, ev, says] of PLANS) {
    it(`${what}: the shell's record`, () => {
      const html = renderToStaticMarkup(createElement(InviteSentRecord, { sent: ev.invitesSentMessage, recipients: [], label: inviteSentLabel(ev), onUpdate: () => {} }));
      expect(sentAt(html)).toMatch(new RegExp('^' + says + ' on '));
    });
    it(`${what}: the guests kit's record`, () => {
      const html = renderToStaticMarkup(createElement(SentSheet, { ev, onDone: () => {} }));
      expect(sentAt(html)).toMatch(new RegExp('^' + says + ' on '));
    });
  }
});
