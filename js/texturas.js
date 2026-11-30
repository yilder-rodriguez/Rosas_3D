/* =====================================================================
   RAMO 3D — texturas.js
   Texturas generadas con <canvas> (sin descargar imágenes):
   venas de pétalo, nervaduras de hoja, fibras de papel kraft y seda.
   ===================================================================== */
import * as THREE from "three";

function lienzo(tam = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = tam;
  return [c, c.getContext("2d")];
}

function aTextura(canvas, repetir = [1, 1]) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repetir);
  return t;
}

/** Pétalo: base más oscura, borde claro y venitas finas que salen de la base */
export function texturaPetalo() {
  const [c, g] = lienzo(256);
  const grad = g.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, "#9a8f94");
  grad.addColorStop(0.35, "#e9e3e6");
  grad.addColorStop(0.9, "#ffffff");
  grad.addColorStop(1, "#f4eef1");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);

  // venas
  for (let i = 0; i < 70; i++) {
    const xFin = Math.random() * 256;
    g.strokeStyle = `rgba(110, 90, 100, ${0.05 + Math.random() * 0.07})`;
    g.lineWidth = 0.6 + Math.random() * 0.8;
    g.beginPath();
    g.moveTo(128 + (Math.random() - 0.5) * 30, 256);
    g.quadraticCurveTo(128 + (xFin - 128) * 0.4, 140, xFin, -10);
    g.stroke();
  }
  // grano aterciopelado
  ruido(g, 256, 0.05);
  return aTextura(c);
}

/** Hoja: verde con nervio central y nervaduras laterales */
export function texturaHoja() {
  const [c, g] = lienzo(256);
  const grad = g.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, "#1f5a26");
  grad.addColorStop(0.5, "#3f9a46");
  grad.addColorStop(1, "#1f5a26");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);

  g.strokeStyle = "rgba(190, 235, 170, .55)";
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(128, 256); g.lineTo(128, 0); g.stroke();

  g.lineWidth = 1.2;
  for (let y = 240; y > 10; y -= 18) {
    for (const s of [-1, 1]) {
      g.strokeStyle = "rgba(170, 225, 150, .3)";
      g.beginPath();
      g.moveTo(128, y);
      g.quadraticCurveTo(128 + s * 50, y - 14, 128 + s * 120, y - 40);
      g.stroke();
    }
  }
  ruido(g, 256, 0.06);
  return aTextura(c);
}

/** Papel kraft: color marrón con fibras y manchitas */
export function texturaKraft() {
  const [c, g] = lienzo(512);
  g.fillStyle = "#c79d72";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2500; i++) {
    const claro = Math.random() > 0.5;
    g.strokeStyle = claro ? `rgba(240, 210, 170, ${Math.random() * 0.25})` : `rgba(90, 60, 30, ${Math.random() * 0.18})`;
    g.lineWidth = Math.random() * 1.2;
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const a = Math.random() * Math.PI;
    const l = 4 + Math.random() * 18;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  ruido(g, 512, 0.08);
  return aTextura(c, [4, 1]);
}

/** Papel de seda: rosado con arrugas suaves */
export function texturaSeda() {
  const [c, g] = lienzo(512);
  g.fillStyle = "#f7c9da";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) {
    g.strokeStyle = Math.random() > 0.5 ? "rgba(255,255,255,.18)" : "rgba(190,110,140,.12)";
    g.lineWidth = 1 + Math.random() * 3;
    g.beginPath();
    const x = Math.random() * 512;
    g.moveTo(x, 0);
    g.bezierCurveTo(x + (Math.random() - 0.5) * 80, 170, x + (Math.random() - 0.5) * 80, 340, x + (Math.random() - 0.5) * 60, 512);
    g.stroke();
  }
  ruido(g, 512, 0.04);
  return aTextura(c, [3, 1]);
}

function ruido(g, tam, fuerza) {
  const img = g.getImageData(0, 0, tam, tam);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 255 * fuerza;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}
