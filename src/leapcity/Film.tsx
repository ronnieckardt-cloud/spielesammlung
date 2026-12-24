import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { STADT_AB, textBei } from './film/schnitt';

/**
 * Der Vorspann: Flo am Schreibtisch, seine Idee, dann Weimar. Er läuft, während die Stadt gebaut wird, als fertiges Video — das
 * bleibt flüssig, auch wenn das Gerät nebenher rechnet. Klappt etwas nicht (kein Netz, kein Abspielen), ruft er `onEnde`, und das
 * gewohnte Ladebild steht da.
 */
export function Film({ kurz, geladen, fertig, ton, onEnde }: { /** Wer schon gespielt hat, steigt bei der Stadt ein und muss nicht bis zum Schluss warten. */ kurz: boolean; geladen: number; fertig: boolean; ton: boolean; onEnde: (geschafft: boolean) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [hoch] = useState(() => window.innerHeight >= window.innerWidth);
  const [laeuft, setLaeuft] = useState(false);
  const [stumm, setStumm] = useState(true);
  const [text, setText] = useState<ReturnType<typeof textBei>>(null);
  const [weg, setWeg] = useState(false);
  const endeRef = useRef(onEnde);
  endeRef.current = onEnde;

  // Vor dem ersten Bild: Gleich danach rechnet die Stadt, und ein später Start käme erst Sekunden später dran.
  useLayoutEffect(() => {
    const v = video.current;
    if (!v) return;
    let [aus, bild] = [false, 0];
    v.muted = true;
    if (kurz) v.currentTime = STADT_AB;
    // Wer gerade auf „LEAP CITY“ getippt hat, darf gleich Ton hören. Ohne Berührung erlaubt das kein Browser, dann läuft er stumm an.
    const an = async () => {
      const beruehrt = (navigator as { userActivation?: { isActive: boolean } }).userActivation?.isActive;
      if (ton && beruehrt) { v.muted = false; try { await v.play(); if (!aus) setStumm(false); return; } catch { if (aus) return; v.muted = true; } }
      try { await v.play(); } catch { if (!aus) endeRef.current(false); }
    };
    void an();
    const zeit = () => { if (aus) return; bild = requestAnimationFrame(zeit); const q = textBei(v.currentTime); setText((alt) => (alt === q ? alt : q)); };
    bild = requestAnimationFrame(zeit);
    // Hängt der Abruf, wartet niemand vor einem schwarzen Bild.
    const geduld = window.setTimeout(() => { if (!aus && v.readyState < 3) endeRef.current(false); }, 7000);
    const sicht = () => { if (document.hidden) v.pause(); else void v.play().catch(() => {}); };
    document.addEventListener('visibilitychange', sicht);
    return () => { aus = true; cancelAnimationFrame(bild); window.clearTimeout(geduld); document.removeEventListener('visibilitychange', sicht); v.pause(); };
    // Der Film wird genau einmal gestartet.
  }, []);

  const schluss = () => { if (weg) return; setWeg(true); window.setTimeout(() => endeRef.current(true), 320); };
  // Wer schon gespielt hat, will spielen: Ist die Stadt fertig, blendet der Film nach dem laufenden Satz aus.
  useEffect(() => { if (kurz && fertig && !text?.titel) { const t = window.setTimeout(schluss, 500); return () => window.clearTimeout(t); } return undefined; }, [kurz, fertig]);

  const knopf = { minHeight: 48, touchAction: 'manipulation', background: 'rgba(8,20,28,.62)' } as const;
  return (
    <div className="absolute inset-0 z-10 overflow-hidden text-white" style={{ background: '#0c1a22', opacity: weg ? 0 : 1, transition: 'opacity .3s' }}>
      <video ref={video} src={`/film/leapcity-${hoch ? 'hoch' : 'quer'}.mp4`} autoPlay muted playsInline preload="auto" disablePictureInPicture aria-label="Vorspann: Flo hat am Schreibtisch eine Idee und springt danach durch Weimar" className="pointer-events-none absolute inset-0 h-full w-full object-cover" style={{ opacity: laeuft ? 1 : 0, transition: 'opacity .4s' }} onPlaying={() => setLaeuft(true)} onEnded={schluss} onError={() => endeRef.current(false)} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2" style={{ background: 'linear-gradient(transparent, rgba(6,14,20,.72))' }} />
      {text && (text.titel ? (
        <div key="titel" className="vorspann-text pointer-events-none absolute inset-x-0 top-[12%] px-6 text-center">
          <p style={{ fontSize: 'clamp(3.25rem, 17vw, 8rem)', fontWeight: 900, lineHeight: 0.86, letterSpacing: '-.045em', textShadow: '0 4px 30px rgba(0,0,0,.6)' }}>LEAP <span style={{ color: '#ffb648' }}>CITY</span></p>
          <p className="mt-4 text-2xl font-bold" style={{ textShadow: '0 2px 12px rgba(0,0,0,.8)' }}>{text.text}</p>
        </div>
      ) : <p key={text.text} className="vorspann-text pointer-events-none absolute inset-x-0 px-8 text-center font-extrabold leading-tight" style={{ bottom: 'calc(6.5rem + env(safe-area-inset-bottom))', fontSize: 'clamp(1.6rem, 6.4vw, 2.75rem)', letterSpacing: '-.02em', textShadow: '0 2px 14px rgba(0,0,0,.85)', textWrap: 'balance' }}>{text.text}</p>)}
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 px-4" style={{ paddingBottom: 'max(1.1rem, env(safe-area-inset-bottom))' }}>
        {ton && <button type="button" aria-label={stumm ? 'Ton einschalten' : 'Ton ausschalten'} aria-pressed={!stumm} className="grid size-12 shrink-0 place-items-center rounded-xl" style={knopf} onClick={() => { const v = video.current; if (!v) return; v.muted = !stumm; setStumm(!stumm); }}>
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9.5v5h3.5L12 18.500V5.500L7.5 9.500z" fill="currentColor" />{stumm ? <path d="M16 9.500l5 5M21 9.500l-5 5" /> : <path d="M15.5 9a4.2 4.2 0 010 6M18 6.500a8 8 0 010 11" />}</svg>
        </button>}
        <div className="min-w-0 flex-1">{!fertig && <div role="status" aria-label="Weimar wird gebaut"><p className="text-sm font-semibold text-white/90">Weimar wird gebaut …</p><div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-[#ffb648]" style={{ width: `${8 + geladen * 92}%`, transition: 'width .3s' }} /></div></div>}</div>
        {fertig && <button type="button" data-haupt="ja" data-pad="zu" className="shrink-0 rounded-xl px-5 text-lg font-bold" style={{ ...knopf, background: '#ffb648', color: '#17232a' }} onClick={schluss}>{text?.titel ? 'Los geht’s' : 'Überspringen'}</button>}
      </div>
    </div>
  );
}
