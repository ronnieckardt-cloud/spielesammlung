import * as THREE from 'three';
import type { Tageszeit } from '../../kuestenstadt/himmel';
import type { Ort } from './bahnen';

/** Licht und Farben der vier Plätze. */
const f = (r: number, g: number, b: number) => new THREE.Color(r, g, b);

export type OrtBild = Tageszeit & {
  fuell: number;
  /** Zwei Töne des Rasens auf der Bahn (Mähstreifen). */
  rasen: readonly [string, string];
  bande: string; bandeOben: string; insel: string;
  boden: readonly [string, string];
  sand: string;
  wasserTon: string; wasserGrund: string;
  akzent: string;
  /** Wie stark Leuchtendes leuchtet. */
  glut: number;
};

export const ORTE: Record<Ort, OrtBild> = {
  garten: {
    sonne: new THREE.Vector3(-0.55, 0.72, 0.42).normalize(), sonnenfarbe: f(1, 0.94, 0.82), sonnenkraft: 3.4, umgebung: 0.8,
    zenit: f(0.05, 0.17, 0.47), mitte: f(0.18, 0.42, 0.8), horizont: f(0.64, 0.8, 0.93), wolkeHell: f(1.3, 1.27, 1.22), wolkeDunkel: f(0.55, 0.63, 0.75), dunst: f(0.55, 0.7, 0.72),
    wasser: 0, lichter: 0, belichtung: 1, wolken: 0.7, fuell: 0.35,
    rasen: ['#4fa544', '#439639'], bande: '#a9713f', bandeOben: '#d49a5e', insel: '#8d8b85', boden: ['#55752f', '#7c8f45'], sand: '#e2c88f', wasserTon: '#2b8fb0', wasserGrund: '#1d5a66', akzent: '#ef4444', glut: 0,
  },
  strand: {
    sonne: new THREE.Vector3(0.62, 0.6, 0.4).normalize(), sonnenfarbe: f(1, 0.88, 0.7), sonnenkraft: 3.7, umgebung: 0.85,
    zenit: f(0.05, 0.22, 0.52), mitte: f(0.2, 0.5, 0.84), horizont: f(0.8, 0.86, 0.88), wolkeHell: f(1.4, 1.3, 1.18), wolkeDunkel: f(0.62, 0.64, 0.72), dunst: f(0.72, 0.8, 0.82),
    wasser: 0, lichter: 0, belichtung: 0.95, wolken: 0.55, fuell: 0.35,
    rasen: ['#35a889', '#2c9a7c'], bande: '#e9e1d2', bandeOben: '#ffffff', insel: '#c98f5a', boden: ['#d9bb85', '#e8d2a2'], sand: '#f0d79c', wasserTon: '#16b3c4', wasserGrund: '#0d7f8c', akzent: '#f97316', glut: 0,
  },
  winter: {
    sonne: new THREE.Vector3(-0.66, 0.5, 0.5).normalize(), sonnenfarbe: f(1, 0.86, 0.72), sonnenkraft: 2.9, umgebung: 0.75,
    zenit: f(0.09, 0.2, 0.44), mitte: f(0.3, 0.48, 0.74), horizont: f(0.86, 0.84, 0.88), wolkeHell: f(1.3, 1.2, 1.16), wolkeDunkel: f(0.6, 0.64, 0.76), dunst: f(0.74, 0.8, 0.9),
    wasser: 0, lichter: 0, belichtung: 0.95, wolken: 0.8, fuell: 0.6,
    rasen: ['#3f8f6f', '#368263'], bande: '#b8322f', bandeOben: '#f3f6fa', insel: '#dfe9f3', boden: ['#e6eef8', '#ffffff'], sand: '#e2c88f', wasserTon: '#3b7fb5', wasserGrund: '#1b466b', akzent: '#dc2626', glut: 0.2,
  },
  nacht: {
    sonne: new THREE.Vector3(-0.45, 0.74, 0.35).normalize(), sonnenfarbe: f(0.62, 0.72, 1), sonnenkraft: 2.1, umgebung: 1.5,
    zenit: f(0.012, 0.012, 0.06), mitte: f(0.05, 0.03, 0.14), horizont: f(0.16, 0.08, 0.26), wolkeHell: f(0.2, 0.14, 0.32), wolkeDunkel: f(0.03, 0.02, 0.07), dunst: f(0.09, 0.055, 0.17),
    wasser: 0, lichter: 1, belichtung: 1.5, nacht: true, wolken: 0.5, fuell: 0.3,
    rasen: ['#2f6d86', '#285f79'], bande: '#4a3a86', bandeOben: '#8d7be0', insel: '#5c4a94', boden: ['#22364a', '#2b4a55'], sand: '#a99bd0', wasserTon: '#7a3bff', wasserGrund: '#2a0f5c', akzent: '#f0abfc', glut: 1,
  },
};
