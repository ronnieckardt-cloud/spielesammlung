import { describe, expect, it } from 'vitest';
import { GESCHICHTE_ANFANG, SCHRITTE, aufheben, liegtDa, obenAngekommen, schritt, sprechen, zuEnde, type Geschichte } from './geschichte';
import { LEERE_MISSION } from './mission';
import { WOHNVIERTEL } from './welt';
import { geschichteMarker, wohin } from './wohin';

const fertig = { ...LEERE_MISSION, phase: 'fertig' as const };

describe('Wegweiser', () => {
  it('führt am Anfang zu Kurt', () => {
    const w = wohin(LEERE_MISSION, GESCHICHTE_ANFANG, 0);
    expect(w.text).toContain('Kurt');
    expect(w.orte).toHaveLength(1);
  });

  it('zeigt bis zum Schluss immer auf einen Ort, an dem es weitergeht', () => {
    let g: Geschichte = GESCHICHTE_ANFANG;
    for (let i = 0; i < 90 && !zuEnde(g); i++) {
      const w = wohin(fertig, g, 0);
      expect(w.text.length).toBeGreaterThan(5);
      expect(w.orte.length).toBeGreaterThan(0);
      const s = schritt(g)!;
      if ('stuecke' in s) {
        const erstes = liegtDa(g)[0]!;
        expect(w.orte).toContainEqual(expect.objectContaining({ x: erstes.x, z: erstes.z }));
        g = aufheben(g, erstes.id).nachher;
      } else if (s.art === 'fahren') {
        g = obenAngekommen(g)!.nachher;
      } else {
        const wer = s.art === 'struppi' ? 'struppi' : s.wer;
        // Genau eine Figur trägt das Zeichen, und genau die bringt einen weiter.
        const mit = [...WOHNVIERTEL.npcs.map((n) => n.id), 'struppi'].filter((id) => geschichteMarker(fertig, g, id));
        expect(mit).toEqual([wer]);
        g = sprechen(g, wer)!.nachher;
      }
    }
    expect(g.schritt).toBe(SCHRITTE.length);
  });

  it('zählt nach der Geschichte die Sterne herunter', () => {
    const ende = { schritt: SCHRITTE.length, gefunden: [] };
    expect(wohin(fertig, ende, WOHNVIERTEL.sammelstuecke.length - 8).text).toContain('8 Sterne');
    expect(wohin(fertig, ende, WOHNVIERTEL.sammelstuecke.length).text).toContain('geschafft');
  });
});
