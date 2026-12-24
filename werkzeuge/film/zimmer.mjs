// Filmt das Zimmer: node werkzeuge/film/zimmer.mjs <zielordner> <breite> <hoehe> 0 9.6 — der Entwicklungsserver muss laufen. Am besten aus einer Kopie des Projekts: Speichert nebenher jemand eine Datei, lädt die Seite neu.
import { chromium } from 'playwright'; import fs from 'node:fs';
const S = ''; const [name,B,H,von,bis,wahl]=process.argv.slice(2); fs.mkdirSync(S+name,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}); const s=await(await b.newContext({viewport:{width:+B,height:+H}})).newPage();
s.on('pageerror',e=>console.log('FEHLER',e.message)); s.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,300))); await s.addInitScript(()=>{globalThis.__leapQualitaet=3});
await s.goto('http://127.0.0.1:5180/werkzeuge/film/zimmer.html'); await s.waitForFunction(()=>/bereit|KAPUTT/.test(document.title),null,{timeout:90000}); console.log(await s.title()); const t0=Date.now();
const nur=wahl?wahl.split(',').map(Number):null; const a=Math.round(von*24),z=Math.round(bis*24); let n=0;
for(let i=nur?0:Math.max(0,a-6);i<(nur?nur.length:z);i++){const t=nur?nur[i]:i/24; if(nur)for(let k=6;k>0;k--)await s.evaluate(q=>{__zimmer(q[0],q[1],q[2])},[t-k/24,+B,+H]); const d=await s.evaluate(q=>__zimmer(...q),[t,+B,+H]); if(nur||i>=a){fs.writeFileSync(`${S}${name}/${String(nur?i:i).padStart(5,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64'));n++}}
console.log(n,((Date.now()-t0)/1000|0)+'s'); await b.close();
