// Filmt die Szenen aus der Stadt Bild für Bild: NUR=flug node werkzeuge/film/stadt.mjs <zielordner> werkzeuge/film/szenen.json <breite> <hoehe> — der Entwicklungsserver muss laufen. Am besten aus einer Kopie des Projekts: Speichert nebenher jemand eine Datei, lädt die Seite neu.
import { chromium } from 'playwright'; import fs from 'node:fs';
const S = ''; const [name,datei,B,H,jedes='1']=process.argv.slice(2); fs.mkdirSync(S+name,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}); const s=await(await b.newContext({viewport:{width:+B,height:+H}})).newPage();
s.on('pageerror',e=>console.log('FEHLER',e.message));
await s.addInitScript(()=>{const echt=requestAnimationFrame.bind(window);let w=[],offen=true,z=0;window.requestAnimationFrame=cb=>{if(cb.name!=='schleife'||offen)return echt(cb);w.push(cb);return 0};
for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const o=WebGL2RenderingContext.prototype[n];WebGL2RenderingContext.prototype[n]=function(...a){if(!globalThis.STUMM)return o.apply(this,a)}}
globalThis.STUMM=false;globalThis.__leapQualitaet=3;globalThis.__leapStart={spiel:true,held:{x:0,z:0},stand:{begonnen:true,taler:600,geschichte:3}};
globalThis.__zu=()=>{offen=false;z=performance.now()+1e5};globalThis.__bild=(nehmen)=>new Promise(r=>echt(()=>{z+=1000/24;const q=w.splice(0);q.forEach(f=>f(z));r(nehmen?document.querySelector('canvas').toDataURL('image/jpeg',.94):null)}));});
await s.goto('http://127.0.0.1:5180/#/leapcity');await s.waitForFunction(()=>globalThis.__leapSetze&&document.body.innerText.includes('SPRUNG'),null,{timeout:300000});await s.waitForTimeout(500);await s.evaluate(()=>__zu());
const t0=Date.now();let n=0;
const nur=process.env.NUR?.split(',');for(const z of JSON.parse(fs.readFileSync(datei)).filter(q=>!nur||nur.includes(q.name))){n=0;fs.mkdirSync(S+name+'/'+z.name,{recursive:true}); await s.evaluate(z=>{globalThis.__leapKamera=undefined;__leapSetze(z.start);globalThis.KAM=new Function('t','h','p',z.kamera);},z);
 for(let i=-(z.vor??3);i<z.dauer*24;i++){const t=i/24;const bild=i>=0&&i%+jedes===0; const e=(z.tasten??[]).filter(q=>Math.round(q[0]*24)===i); for(const [,art,code] of e)await s.keyboard[art==='ab'?'down':'up'](code);
  const d=await s.evaluate(([t,hoch,bild,voll])=>{const h=__leapStand().held;globalThis.__leapKamera=KAM(t,hoch,h);globalThis.STUMM=!bild&&!voll;return __bild(bild)},[t,+H>+B,bild,i<0]); if(d)fs.writeFileSync(`${S}${name}/${z.name}/${String(n++).padStart(5,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64'));}
 console.log(z.name,n,JSON.stringify(await s.evaluate(()=>{const h=__leapStand().held;return [h.x|0,h.y|0,h.z|0,h.modus]})),((Date.now()-t0)/1000|0)+'s');}
await b.close();
