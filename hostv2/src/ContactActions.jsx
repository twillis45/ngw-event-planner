// THE ONE CONTACT ROW (GAPS6 part 3): Call, Text, Email, Website and Directions for a contactOf() record, only for what
// is there, each a ContactLink. It opens her own apps; nothing is sent from here.
import ContactLink, { contactHref } from './ContactLink.jsx';

const VALUE = { call: (c) => c.phone, text: (c) => (c.textOk ? c.phone : ''), email: (c) => c.email, web: (c) => c.website, map: (c) => c.address };

export default function ContactActions({ who, kinds = ['call', 'text', 'email', 'web', 'map'], onAdd, base, ...rest }) {
  if (!who) return null;
  const shown = kinds.filter((k) => contactHref(k, VALUE[k](who)));
  if (!shown.length) return onAdd ? <div className="actions-row" {...rest}><button type="button" className="mini" onClick={onAdd}>Add a phone</button></div> : null;
  return <div className="actions-row" {...rest}>{shown.map((k) => <ContactLink key={k} kind={k} value={VALUE[k](who)} base={base} />)}</div>;
}
