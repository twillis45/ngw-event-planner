// ─── ASK NO GUESSWORK CAN BE ANSWERED BACK (owner phone screenshot 12/10/2026) ──
// "How much am I over budget" missed the matcher, its miss text wore the bold of an answer, the broader look's **bold**
// showed raw, and there was nowhere to reply. A miss is a quiet line, **bold** is <strong>, and a Reply field leads
// somewhere (the broader look with the thread as history, or the matcher again).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SHELL = fs.readFileSync(path.join(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8');
const CSS = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu-ask.css'), 'utf8');
const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');

describe('the ask sheet', () => {
  it('shows a miss as a quiet grounding line, never as the bold of an answer', () => {
    expect(SHELL).toMatch(/askResult && !askResult\.matched && \(\s*<p className="grounding"[^>]*data-ask-miss>/);
    expect(SHELL).not.toMatch(/<p className="f-name"[^>]*>\{askResult\.answer\}/);
  });
  it('renders **bold** as <strong> by splitting on ** pairs, never innerHTML', () => {
    expect(SHELL).toContain("split('**')");
    expect(SHELL).toMatch(/<strong key=\{i\}>\{t\}<\/strong>/);
    const ask = SHELL.slice(SHELL.indexOf("sheet.kind === 'ask' && (() =>"), SHELL.indexOf('THE ☰ MENU (Figma Nav B)'));
    expect(ask).not.toContain('dangerouslySetInnerHTML');
  });
  it('a Reply field sends the earlier turns as history to the broader look, and is cleared by New question', () => {
    expect(SHELL).toContain('placeholder="Ask a follow-up, or say yes"');
    expect(SHELL).toMatch(/runOrchestration\(\{ question: q, ctx: \{ event \}, transport, history: history \|\| \[\] \}\)/);
    expect(SHELL).toMatch(/isOrchestratorApiConfigured\(\)\) \{\s*if \(!session\)/);
    expect(SHELL).toMatch(/const newQuestion = \(\) => \{[^}]*setAskThread\(\[\]\)/);
    expect(SHELL).not.toContain('>Ask another<');
  });
});

describe('the depth look of the ask sheet', () => {
  it('is its own file, imported from neu.css, every selector under .neu- or [data-neu]', () => {
    expect(NEU).toContain("@import './neu-ask.css';");
    const sel = CSS.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map((r) => r.split('{')[0].trim()).filter(Boolean);
    for (const s of sel) for (const one of s.split(',')) expect(one.trim()).toMatch(/^(\.neu-|\[data-neu\])/);
    expect(CSS).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
});
