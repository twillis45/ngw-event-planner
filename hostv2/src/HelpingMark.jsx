// THE HELPING MARK (owner 12/19/2026, Option 1): one badge, drawn once. It sits at the bottom-right of a guest's token (the Maybe
// light keeps the top-right), on the guest list's row token, in the Helping key and on the open guest. Decorative: the token or row
// that holds it says the job in words (lib/guestHelping), so a screen reader never depends on the picture.
import { Glyph } from './glyphs';

export default function HelpingMark() {
  return <span className="neu-g-mark" data-helping-mark aria-hidden="true"><Glyph name="helping" size={12} /></span>;
}
