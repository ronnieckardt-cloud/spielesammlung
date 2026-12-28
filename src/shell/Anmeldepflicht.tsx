import { useState, type ReactNode } from 'react';
import { KontoSeite } from './KontoSeite';
import type { Konto } from './konto';

/**
 * Gespielt wird nur angemeldet (Ronnis Vorgabe): Florian hatte lange ohne Konto gespielt, und seine Punkte lagen nur auf dem Gerät.
 *
 * Geprüft wird beim Hineingehen. Wer einmal drin ist, bleibt drin, auch wenn die Sitzung unterwegs endet: Niemand soll mitten im Sprung vor einem Formular stehen.
 * Netz braucht nur das Anmelden selbst, danach geht alles auch offline.
 */
export function Anmeldepflicht({ konto, onZurueck, onAvatar, children }: { konto: Konto | null; onZurueck: () => void; onAvatar: () => void; children: ReactNode }) {
  const [drin, setDrin] = useState(konto !== null);
  if (konto && !drin) setDrin(true);
  return drin || konto ? <>{children}</> : <div className="min-h-0 flex-1 overflow-y-auto"><KontoSeite pflicht konto={null} onZurueck={onZurueck} onAvatar={onAvatar} /></div>;
}
