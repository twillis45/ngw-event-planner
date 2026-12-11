// Merge guard (12/11/2026): the deep-and-bright papers (flat, no suffix) and the stocks (foil, copper, debossed)
// share ONE parseInviteStyle. Each rule must survive the other's presence.
import { parseInviteStyle, INVITE_DEEP, INVITE_STOCKS } from '../inviteTone';

describe('parseInviteStyle with deep papers and stocks together', () => {
  const deep = INVITE_DEEP[0].key;
  const stock = INVITE_STOCKS.find((s) => s.key.startsWith('linen-')).key;

  test('a deep paper parses as a flat paper with no foil menu', () => {
    expect(parseInviteStyle(deep)).toMatchObject({ kind: 'paper', key: deep, metal: 'gold', press: 'embossed' });
  });

  test('a deep paper with any suffix is the unknown value it always was', () => {
    ['flat', 'silver', 'rose', 'copper', 'debossed', 'flat:debossed'].forEach((suffix) => {
      expect(parseInviteStyle(`${deep}:${suffix}`)).toEqual({ kind: 'legacy', value: '' });
    });
  });

  test('a stock keeps its copper and its debossed press', () => {
    expect(parseInviteStyle(`${stock}:copper`)).toMatchObject({ kind: 'paper', key: stock });
    expect(parseInviteStyle(`${stock}:flat`)).toMatchObject({ kind: 'paper', key: stock, foil: false });
  });

  test("':copper' on an older paper stays unknown", () => {
    expect(parseInviteStyle('taupe-suede:copper')).toEqual({ kind: 'legacy', value: '' });
  });
});
