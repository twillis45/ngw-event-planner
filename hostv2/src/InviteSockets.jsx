// The host's dashed sockets on the invite card (preview edit only). Its own module, loaded on demand by
// InviteV2, because inviteSockets -> inviteGaps -> outwardReady reads the playbook corpus and a guest
// opening an invitation must never download it (guestPayloadGate.spec.mjs).
import { inviteSockets } from './inviteSockets.js';

export default function InviteSockets({ event }) {
  const socks = inviteSockets(event);
  return socks.length ? (
    <div className="neu-inv-socks" data-edit-sockets>
      {socks.map((k) => (
        <span key={k.k} className={'neu-inv-sock' + (k.lit ? ' is-lit' : '') + (k.need ? ' is-need' : '')} data-edit={k.k} data-socket={k.k}>
          {(k.lit || k.need) && <i className="neu-inv-led" aria-hidden="true" />}{k.label}
        </span>
      ))}
    </div>
  ) : null;
}
