// WHO OWNS AN ESCAPE KEY: the one test the shell's sheet and the Guests page both ask (12/25/2026, review GQ2 finding G1).
// A text field, a text area, a select, or an editable region has something of its own for Escape to do (cancel the edit, close its list),
// so the key is left to it and no page or sheet closes behind it. A button, checkbox, radio, file picker and the like have nothing for
// Escape to cancel, so Escape there is the page's. A field marked data-esc-closes (Ask's question, focused on open) has nothing to cancel either.
const NOT_TEXT = ['file', 'checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'image'];

export const escapeBelongsToField = (n) => !!n && !n.hasAttribute('data-esc-closes') && (
  (n.tagName === 'INPUT' && !NOT_TEXT.includes(String(n.type).toLowerCase())) || n.tagName === 'TEXTAREA' || n.tagName === 'SELECT' || !!n.isContentEditable
);
