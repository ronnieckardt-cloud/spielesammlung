import { describe, expect, it } from 'vitest';
import { codeAusAdresse, einladungslink } from './einladung';

describe('Einladungslink', () => {
  it('trägt den Code hinter dem Rautezeichen und liest ihn zurück', () => {
    const link = einladungslink('https://beispiel.de/', 'TEST2026');
    expect(link).toBe('https://beispiel.de/#/konto/TEST2026');
    expect(codeAusAdresse(new URL(link).hash.split('/')[2])).toBe('TEST2026');
    expect(codeAusAdresse('test2026')).toBe('TEST2026');
  });
  it('nimmt nichts anderes an', () => {
    for (const q of [undefined, '', 'ab', '<b>', '%20x%20', 'a'.repeat(30)]) expect(codeAusAdresse(q)).toBe('');
  });
});
