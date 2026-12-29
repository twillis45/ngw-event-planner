// InviteDesignSheet — "Invite page" (owner-approved render r3-3, 11/24/2026;
// renamed from "Your invite" 11/24/2026, one door, one name).
// The host's one place to shape what guests see when they open her link:
//   · the layout, "Classic" or "At a glance" (event.inviteLayout);
//   · her message, the line under the event's name (event.deckLine — the ONE
//     field; "Make it yours" sends her here), 200 characters, Start over;
//   · who it's from: Hosted by, her photo, how guests reach her;
//   · Paper (inviteStyle), Replies by (the shell's one reply-by editor),
//     Artwork (inviteCrest);
//   · a LIVE preview that is the guest's own invite component (InviteV2 with
//     `preview`), not a copy, and one lit "Save your invite page".
// Nothing is sent from here. Saving writes the event; the link shows it.
// Order (owner, 12/2/2026, renders approved): the preview, then Paper's colors and
// Arrange, then the layout, the message, who it's from and the rest; from 1024
// wide the preview is pinned in its own column beside them.
import { Fragment, lazy, Suspense, useMemo, useState } from 'react';
import { SettledRow, OptionList } from './parity/askKit';
import HostPhotoRow, { useMyHostPhoto } from './HostPhotoRow.jsx';
import { suggestedInviteLine, INVITE_MESSAGE_MAX } from '@app/lib/inviteDeck';
import { hostNameFor } from '@app/lib/hostNameFor';
import { storedInviteMessage, inviteDesignEdit } from '@app/lib/inviteDesign';
import ContactInput from './ContactInput.jsx';
import { contactForStore } from '@app/lib/contactFormat';
import { INVITE_PALETTES, INVITE_DEEP, INVITE_WINES, INVITE_GOLD, INVITE_STOCK_FAMILIES, parseInviteStyle, formatInviteStyle, formatPaper, inviteStyleLabel, arrangementsFor, autoInvitePalette, monthPalette, paletteByKey, paperByKey } from '@app/lib/inviteTone';
import { lookFoils, lookFinishes } from '@app/lib/inviteLooks';
import { NEW_INVITE_COLORS, NEW_INVITE_TEXTURES } from '@app/lib/inviteNewLooks';

const InviteV2 = lazy(() => import('./InviteV2.jsx'));

// A palette as three dots, the paper biggest (SVG fills: the colors are data).
function Swatch({ paper, ink, accent, line }) {
  return (
    <svg className="ivd-sw" viewBox="0 0 44 32" aria-hidden="true">
      <circle cx="15" cy="16" r="13" fill={paper} stroke={line || ink} strokeWidth="1" />
      <circle cx="33" cy="10" r="7" fill={ink} />
      <circle cx="33" cy="23" r="7" fill={accent} />
    </svg>
  );
}
const LEGACY_LABEL = { '': 'Today’s cream', bright: 'Today’s cream', elegant: 'Elegant dark' };
const LAYOUTS = [['classic', 'Classic'], ['glance', 'At a glance']];

export default function InviteDesignSheet({
  event, profile, patchEvent, patchProfile, signedIn, email, onDone, renderDeadlineEditor, hasArtwork,
}) {
  const suggestion = useMemo(() => suggestedInviteLine(event), [event]);
  const [layout, setLayout] = useState(event.inviteLayout === 'glance' ? 'glance' : 'classic');
  // THE FULL INVITE IS THIS ONE, OPENED IN PLACE (owner report, 11/24/2026).
  // It used to open the public link in a new tab, which shows the SAVED invite
  // (Classic while At a glance was picked), and the framed preview cut off the
  // reply buttons. Expanding the same draft shows exactly what she is editing.
  const [full, setFull] = useState(false);
  const [message, setMessage] = useState(String(event.deckLine || '').trim() || suggestion);
  const [host, setHost] = useState(hostNameFor(event, profile));
  const [contact, setContact] = useState(String(event.hostContact || ''));
  const [paper, setPaper] = useState(event.inviteStyle || '');
  const [crest, setCrest] = useState(event.inviteCrest === 'off' ? 'off' : '');
  const [open, setOpen] = useState('');            // which "other option" row is open
  const [contactErr, setContactErr] = useState('');
  const photoUrl = useMyHostPhoto((profile && profile.hostPhoto) || null);

  // The suggested line saved unchanged is stored empty (lib/inviteDesign).
  const stored = storedInviteMessage(event, message);
  const first = String(host || '').trim().split(/\s+/)[0] || '';
  const draft = useMemo(() => ({
    ...event, inviteLayout: layout, deckLine: stored, hostName: host.trim(), hostContact: contactForStore(contact),
    inviteStyle: paper, inviteCrest: crest,
  }), [event, layout, stored, host, contact, paper, crest]);

  const save = () => {
    const ed = inviteDesignEdit(event, { inviteLayout: layout, message, hostName: host, hostContact: contact, inviteStyle: paper, inviteCrest: crest });
    // The field's own line names what's wrong (ContactInput); this one says
    // what stops the save, so guests never get a link that can't reach her.
    if (ed.error) { setContactErr('Fix how guests reach you, or clear it, then save.'); return; }
    setContactErr('');
    patchEvent(ed.patch, ed.msg);
    onDone();
  };

  // COLORS (owner-approved palettes, 11/24/2026): "Match my event", the eight
  // palettes with the best fits for this event first, then the selected
  // palette's arrangements (only those that pass the contrast gate).
  const style = parseInviteStyle(paper);
  const fits = (() => {
    const a = autoInvitePalette(event);
    return [a, monthPalette(event.date)].filter((k) => paletteByKey(k));
  })();
  const ordered = [...fits.map(paletteByKey), ...INVITE_PALETTES.filter((p) => !fits.includes(p.key))]
    .filter((p, i, all) => all.indexOf(p) === i);
  const arrangements = style.kind === 'palette' ? arrangementsFor(style.key) : [];
  const stock = style.kind === 'paper' && paperByKey(style.key) && paperByKey(style.key).stock ? style.key : '';
  const replyBy = String(event.rsvpDeadline || '').trim();
  const replyLabel = replyBy ? new Date(replyBy + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : 'Not set';

  return (
    <div className="ivd" data-invite-panel>
      <p className="grounding ivd-sub">{event.name || 'Your event'} · what guests see when they open your link</p>

      {/* THE COLORS SIT BY THE PREVIEW (owner, 12/2/2026, renders approved): below
          1024 the colors come straight under the preview, then Layout; from 1024
          the preview is pinned in its own column beside them (styles.css .ivd-split). */}
      <div className="ivd-split" data-invite-split>
        <div className="ivd-side">
          <div className="ivd-pv">
            <div className="ivd-pv-top">
              <span className="ivd-live"><i aria-hidden="true" />Live preview · {layout === 'glance' ? 'At a glance' : 'Classic'}</span>
              <button type="button" className="ghost ivd-full" aria-expanded={full} onClick={() => setFull((f) => !f)}>{full ? 'Show less' : 'See the full invite'}</button>
            </div>
            <div className={'ivd-pv-frame' + (full ? ' full' : '')} data-invite-preview inert>
              <Suspense fallback={<p className="grounding">Loading the preview…</p>}>
                <InviteV2 code={event.rsvpCode || event.id} preview={draft} previewPhotoUrl={photoUrl} />
              </Suspense>
            </div>
          </div>
        </div>
        <div className="ivd-main">
          <div className="ivd-lab ivd-colors-h">Colors</div>
          <div className="ivd-colors" role="radiogroup" aria-label="Colors" data-invite-colors>
            <button type="button" role="radio" aria-checked={style.kind === 'auto'} className={'ivd-col' + (style.kind === 'auto' ? ' on' : '')}
              onClick={() => setPaper('auto')}>
              <span className="ivd-auto" aria-hidden="true">✦</span><span className="ivd-col-name">Match my event</span>
            </button>
            {ordered.map((p) => (
              <button key={p.key} type="button" role="radio" aria-checked={style.kind === 'palette' && style.key === p.key}
                className={'ivd-col' + (style.kind === 'palette' && style.key === p.key ? ' on' : '')} data-palette={p.key}
                onClick={() => setPaper(formatInviteStyle(p.key, 0))}>
                <Swatch {...p} /><span className="ivd-col-name">{p.name}</span>
              </button>
            ))}
          </div>
          {/* DEEP AND BRIGHT, WINES AND NEUTRALS and GOLD FOIL (owner, 12/8/2026): grounds in their
              own groups (lib/inviteTone INVITE_DEEP, INVITE_WINES, INVITE_GOLD). Each is one stored value: a paper. */}
          {(NEW_INVITE_COLORS || NEW_INVITE_TEXTURES) && (<>
          {[['Deep and bright', INVITE_DEEP, 'data-invite-deep', NEW_INVITE_COLORS], ['Wines and neutrals', INVITE_WINES, 'data-invite-wines', NEW_INVITE_COLORS], ['Gold foil', INVITE_GOLD, 'data-invite-gold', NEW_INVITE_TEXTURES]].filter((g) => g[3]).map(([label, list, attr]) => (
            <div key={label} className="ivd-group">
              <div className="ivd-lab ivd-gap">{label}</div>
              <div className="ivd-colors" role="radiogroup" aria-label={label} {...{ [attr]: '' }}>
                {list.map((p) => (
                  <button key={p.key} type="button" role="radio" aria-checked={style.kind === 'paper' && style.key === p.key}
                    className={'ivd-col' + (style.kind === 'paper' && style.key === p.key ? ' on' : '')} data-palette={p.key}
                    onClick={() => setPaper(p.key)}>
                    <Swatch paper={p.paper} ink={p.ink} accent={p.foil} line={p.sub} /><span className="ivd-col-name">{p.name}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
          </>)}
          <p className="grounding ivd-note">
            {style.kind === 'legacy' ? `Now: ${LEGACY_LABEL[style.value] || 'Today’s cream'}, the invite’s original paper.`
              : style.kind === 'auto' ? 'Picked for your occasion and its month. Change the date or the type and it follows.'
              : style.kind === 'paper' && paperByKey(style.key).group ? `${inviteStyleLabel(paper)}. One ground, one set of words and one accent.`
              : style.kind === 'paper' ? `${inviteStyleLabel(paper)}. One ground, one set of words and one accent.`
              : style.kind === 'paper' ? `${paperByKey(style.key).name}, with its own foil and finish below.`
              : `${paletteByKey(style.key).name}. Swap which color is the paper, the words and the accent below.`}
          </p>
          {arrangements.length > 1 && (
            <>
              <div className="ivd-lab ivd-gap">Arrange</div>
              <div className="ivd-arr" role="radiogroup" aria-label="Arrange" data-invite-arrange>
                {arrangements.map((a, i) => (
                  <button key={a.index} type="button" role="radio" aria-checked={style.arrangement === a.index}
                    aria-label={`Arrangement ${i + 1}${a.index === 0 ? ', as designed' : ''}`} data-arrangement={a.index}
                    className={'ivd-arr-b' + (style.arrangement === a.index ? ' on' : '')}
                    onClick={() => setPaper(formatInviteStyle(style.key, a.index))}>
                    <Swatch {...a} />
                  </button>
                ))}
              </div>
            </>
          )}
          {/* THE STOCK (owner-approved texture study, 12/10/2026): a textured ground for the paper,
              chosen beside the colors. It rides the paper's one stored value (lib/inviteTone),
              so foil and finish are its own two rows; a pick of "Plain paper" goes back to the colors. */}
          {NEW_INVITE_TEXTURES && (<>
          <div className="ivd-lab ivd-gap">Stock</div>
          <div className="ivd-colors" role="radiogroup" aria-label="Stock" data-invite-stocks>
            <button type="button" role="radio" aria-checked={!stock} className={'ivd-col' + (!stock ? ' on' : '')} data-stock-pick="plain"
              onClick={() => { if (stock) setPaper('auto'); }}>
              <span className="ivd-col-name">Plain paper</span>
            </button>
            {INVITE_STOCK_FAMILIES.map((f) => (
              <Fragment key={f.key}>
                {/* The textures, each with its grounds (12/11/2026): Linen, Leather, Paper. */}
                <div className="ivd-stock-h" aria-hidden="true">{f.short}</div>
                {f.stocks.map((s) => (
                  <button key={s.key} type="button" role="radio" aria-checked={stock === s.key} className={'ivd-col' + (stock === s.key ? ' on' : '')} data-stock-pick={s.key}
                    onClick={() => setPaper(stock ? formatPaper(s.key, style.foil, style.metal, s.deboss ? style.press : 'embossed') : s.key)}>
                    <Swatch paper={s.paper} ink={s.ink} accent={s.foil} line={s.foil} /><span className="ivd-col-name">{s.name}</span>
                  </button>
                ))}
              </Fragment>
            ))}
          </div>
          </>)}
          {stock && (
            <>
              <div className="ivd-lab ivd-gap">Foil</div>
              <OptionList ariaLabel="Foil" options={lookFoils(paper).map((o) => ({ value: o.value, label: o.name }))} value={paper} onPick={setPaper} />
              {lookFinishes(paper).length > 0 && (
                <>
                  <div className="ivd-lab ivd-gap">Finish</div>
                  <OptionList ariaLabel="Finish" options={lookFinishes(paper).map((o) => ({ value: o.value, label: o.name }))} value={paper} onPick={setPaper} />
                </>
              )}
            </>
          )}
          <div className="ivd-cap ivd-gap">Layout</div>
          <div className="ivd-pick" role="radiogroup" aria-label="Layout">
            {LAYOUTS.map(([val, label]) => (
              <button key={val} type="button" role="radio" aria-checked={layout === val} className={'ivd-lo' + (layout === val ? ' on' : '')}
                onClick={() => setLayout(val)}>
                <span className={'ivd-thumb ivd-thumb-' + val} aria-hidden="true">
                  <i className="t-mast" /><i className="t-name" /><i className="t-name s" /><i className="t-msg" />
                  {val === 'classic'
                    ? (<><i className="t-rule" /><i className="t-line" /><i className="t-line" /><i className="t-count" /></>)
                    : (<><i className="t-row" /><i className="t-row" /><i className="t-row" /><i className="t-btns" /></>)}
                </span>
                <span className="ivd-lo-name">{layout === val ? <span data-sel-mark="">✓ </span> : null}{label}</span>
              </button>
            ))}
          </div>

          <h3 className="ivd-h">Your message</h3>
          <p className="ivd-why">The first thing guests read, under your event’s name, in your words.</p>
          <div className="ivd-lab"><label htmlFor="ivd-msg">Message</label><span className="ivd-n" data-message-count>{message.length} / {INVITE_MESSAGE_MAX}</span></div>
          <textarea id="ivd-msg" className="field ivd-msg" aria-label="Message" maxLength={INVITE_MESSAGE_MAX} value={message}
            onChange={(e) => setMessage(e.target.value)} placeholder={suggestion} />
          <div className="ivd-help">
            <span className="grounding">
              {stored ? (first ? `Signed “— ${first}.” ` : '') + 'These are your words.' : 'Our line for this event, unsigned. Write your own and it’s signed with your name.'}
            </span>
            <button type="button" className="ghost" onClick={() => setMessage(suggestion)}>Start over</button>
          </div>

          <h3 className="ivd-h">Who it’s from</h3>
          <p className="ivd-why">So guests know who’s asking, see who it is, and can reach you.</p>
          <label className="ivd-lab" htmlFor="ivd-host">Hosted by</label>
          <input id="ivd-host" className="field" aria-label="Hosted by" value={host} maxLength={120} placeholder="Dana — or “Dana & Sam”"
            onChange={(e) => setHost(e.target.value)} />
          <div className="ivd-lab ivd-gap">Your photo</div>
          <HostPhotoRow profile={profile} patchProfile={patchProfile} signedIn={signedIn} hostName={host} variant="panel" />
          <label className="ivd-lab ivd-gap" htmlFor="ivd-contact">How guests reach you</label>
          {/* lib/contactFormat: a number reads "(240) 555-0123", an address is
              tidied, and what's wrong is named under the field (owner,
              12/2/2026: "Format verification everywhere."). */}
          <ContactInput kind="contact" id="ivd-contact" label="How guests reach you" className="field" value={contact} maxLength={120}
            placeholder="A cell phone number or an email" onWrite={(v) => { setContact(v); setContactErr(''); }} problemClassName="grounding warn-note ivd-note" />
          <p className="grounding ivd-note">{contactErr || `Shows as a “Message ${first || 'the host'}” link. Your number is never printed on the invite.`}</p>

          <div className="ivd-cap ivd-gap">Other invite options</div>
          <SettledRow label="Replies by" value={replyLabel} onOpen={() => setOpen(open === 'reply' ? '' : 'reply')} />
          {open === 'reply' && <div className="ivd-reply">{renderDeadlineEditor()}</div>}
          {hasArtwork && (
            <>
              <SettledRow label="Artwork" value={crest === 'off' ? 'Words only' : 'On the invite'} onOpen={() => setOpen(open === 'art' ? '' : 'art')} />
              {open === 'art' && (
                <OptionList ariaLabel="Artwork" options={[{ value: '', label: 'On the invite' }, { value: 'off', label: 'Words only' }]} value={crest}
                  onPick={(v) => { setCrest(v); setOpen(''); }} />
              )}
            </>
          )}
        </div>
      </div>

      <div className="ivd-foot">
        <button type="button" className="cta" onClick={save}>Save your invite page</button>
        <p className="grounding">Anyone who already has your link sees the changes next time they open it.</p>
      </div>
    </div>
  );
}
