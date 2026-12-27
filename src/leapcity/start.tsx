import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { sfxEinstellen } from '../core/sfx';
import { alsAppErkennen, dienstStarten } from '../shell/aktualisierung';
import { anwesenheitStarten } from '../shell/anwesenheit';
import { kontoLaden } from '../shell/konto';
import { einstellungenLesen } from '../shell/speicher';
import '../styles/index.css';

/** LEAP CITY für sich allein, unter `/leapcity`. Gleiche Adresse wie die Sammlung, also derselbe Spielstand und dasselbe Konto. */
const LeapCitySeite = lazy(() => import('./LeapCitySeite').then((q) => ({ default: q.LeapCitySeite })));
alsAppErkennen();
kontoLaden();
anwesenheitStarten();
// Laut und leise stellt man hier im Spiel selbst.
const einstellungen = { ...einstellungenLesen(), sound: true };
sfxEinstellen({ an: true });
document.documentElement.classList.toggle('ruhig', einstellungen.reducedMotion);
createRoot(document.getElementById('wurzel')!).render(
  <StrictMode>
    <Suspense fallback={<div className="h-full w-full flex-1" style={{ background: '#17303f' }} role="status" aria-label="LEAP CITY lädt" />}>
      <LeapCitySeite einstellungen={einstellungen} />
    </Suspense>
  </StrictMode>,
);
dienstStarten();
