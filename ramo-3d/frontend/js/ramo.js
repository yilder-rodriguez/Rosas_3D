/* =====================================================================
   RAMO 3D — ramo.js  (versión realista)
   Todo generado por código, sin modelos descargados:
     • rosas en 3 variantes (abierta, media, botón) con pétalos irregulares
     • pétalos con venas, borde ondulado y terciopelo (sheen)
     • hojas con nervaduras, florecitas blancas con tallito
     • papel kraft con fibras + papel de seda arrugado
     • cinta satinada con lazo, tallos y sombras reales
   ===================================================================== */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { texturaPetalo, texturaHoja, texturaKraft, texturaSeda } from "./texturas.js";

const ANGULO_AUREO = Math.PI * (3 - Math.sqrt(5));     // ≈ 137.5°, igual que en las flores reales
const CENTRO = new THREE.Vector3(0, -0.6, 0);            // punto desde donde "salen" las flores
const ARRIBA = new THREE.Vector3(0, 1, 0);

// colores reales de rosas (no saturados al máximo, así se ven menos "plástico")
const COLORES = {
  rojo: 0xb30f2c, rojoOscuro: 0x7d0a1f, rosa: 0xf07aa6, rosaPalido: 0xf6b9cc,
  durazno: 0xf6a77f, amarillo: 0xf2c14e, blanco: 0xf1e9e4, lila: 0xb99ad6, coral: 0xec6a5e,
};

// [x, y, z, color, tipo]   tipo: A = abierta, M = media, B = botón
const ROSAS = [
  [0.0, 0.92, 0.08, "rojo", "A"],
  [-0.68, 0.72, 0.32, "rosa", "A"],
  [0.7, 0.72, 0.3, "durazno", "A"],
  [0.0, 0.66, -0.66, "blanco", "M"],
  [-0.6, 0.55, -0.6, "rojoOscuro", "M"],
  [0.62, 0.55, -0.58, "rosaPalido", "A"],
  [-0.5, 0.45, 0.82, "blanco", "A"],
  [0.54, 0.46, 0.8, "rojo", "M"],
  [-1.08, 0.3, -0.08, "amarillo", "M"],
  [1.08, 0.3, -0.1, "lila", "A"],
  [0.03, 0.36, 1.08, "coral", "M"],
  // botones que sobresalen
  [-0.3, 1.25, -0.25, "rojo", "B"],
  [0.42, 1.18, -0.2, "rosa", "B"],
  [-0.95, 0.85, 0.1, "durazno", "B"],
];

/* =====================================================================
   API pública
   ===================================================================== */
export function crearRamo() {
  const grupo = new THREE.Group();
  const rosas = [];

  const texPetalo = texturaPetalo();
  const geos = {
    A: crearGeometriaRosa({ petalos: 34, apertura: 1.0 }),
    M: crearGeometriaRosa({ petalos: 26, apertura: 0.72 }),
    B: crearGeometriaRosa({ petalos: 14, apertura: 0.32 }),
  };
  const geoSepalos = crearSepalos();
  const matVerde = new THREE.MeshStandardMaterial({ color: 0x2f6f36, roughness: 0.75, side: THREE.DoubleSide });

  /* ---------- Rosas ---------- */
  ROSAS.forEach(([x, y, z, nombreColor, tipo], i) => {
    const color = new THREE.Color(COLORES[nombreColor]);
    // pequeña variación de tono para que no haya dos iguales
    color.offsetHSL((Math.random() - 0.5) * 0.02, 0, (Math.random() - 0.5) * 0.04);

    const mat = new THREE.MeshPhysicalMaterial({
      color,
      map: texPetalo,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.62,
      sheen: 1,                                             // terciopelo del pétalo
      sheenRoughness: 0.35,
      sheenColor: color.clone().lerp(new THREE.Color(0xffffff), 0.55),
      emissive: color,
      emissiveIntensity: 0.04,                              // simula luz que atraviesa el pétalo
    });

    const flor = new THREE.Group();
    const malla = new THREE.Mesh(geos[tipo], mat);
    malla.castShadow = true;
    malla.receiveShadow = true;
    flor.add(malla);
    const sepalos = new THREE.Mesh(geoSepalos, matVerde);
    sepalos.castShadow = true;
    flor.add(sepalos);

    const pos = new THREE.Vector3(x, y, z);
    const dir = pos.clone().sub(CENTRO).normalize();
    flor.position.copy(pos);
    flor.quaternion.setFromUnitVectors(ARRIBA, dir);
    flor.rotateY(Math.random() * Math.PI * 2);

    const escala = (tipo === "B" ? 0.42 : tipo === "M" ? 0.52 : 0.58) * (0.94 + Math.random() * 0.12);
    flor.userData = { escala, fase: Math.random() * Math.PI * 2, retraso: 0.5 + i * 0.1 };
    flor.scale.setScalar(0.001);
    grupo.add(flor);
    rosas.push(flor);

    // tallito visible para los botones
    if (tipo === "B") {
      const base = pos.clone().lerp(CENTRO, 0.45);
      const tallo = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.LineCurve3(base, pos), 4, 0.022, 6),
        matVerde
      );
      tallo.castShadow = true;
      grupo.add(tallo);
    }
  });

  /* ---------- Follaje base (tapa el interior del cono) ---------- */
  const musgo = new THREE.Mesh(
    new THREE.SphereGeometry(1.32, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x173d1d, roughness: 1 })
  );
  musgo.scale.set(1, 0.5, 1);
  musgo.position.y = 0.05;
  musgo.receiveShadow = true;
  grupo.add(musgo);

  grupo.add(crearHojas());
  grupo.add(crearNube());

  /* ---------- Papel ---------- */
  const seda = new THREE.Mesh(
    crearPapel({ rTip: 0.1, rTop: 1.5, yTop: 0.58, fase: 1.4, ondas: 6, frente: 0.7, arrugas: 0.035 }),
    new THREE.MeshPhysicalMaterial({
      map: texturaSeda(),
      roughness: 0.85,
      side: THREE.DoubleSide,
      sheen: 0.6,
      sheenColor: new THREE.Color(0xffe3ee),
      transparent: true,
      opacity: 0.93,
    })
  );
  const kraft = new THREE.Mesh(
    crearPapel({ rTop: 1.66, yTop: 0.22, fase: 0, ondas: 5, frente: 0.95, arrugas: 0.02 }),
    new THREE.MeshStandardMaterial({ map: texturaKraft(), roughness: 0.95, side: THREE.DoubleSide })
  );
  for (const p of [seda, kraft]) {
    p.castShadow = true;
    p.receiveShadow = true;
    grupo.add(p);
  }

  grupo.add(crearTallos(matVerde));
  grupo.add(crearLazo());

  /* ---------- Animación ---------- */
  grupo.scale.setScalar(0.001);

  function actualizar(t) {
    const kGrupo = easeOutBack(clamp(t / 1.6));
    grupo.scale.setScalar(Math.max(0.001, kGrupo));

    grupo.rotation.z = Math.sin(t * 0.7) * 0.025;
    grupo.rotation.x = Math.sin(t * 0.45) * 0.018;
    grupo.position.y = Math.sin(t * 0.9) * 0.035;

    for (const flor of rosas) {
      const { escala, fase, retraso } = flor.userData;
      const k = easeOutBack(clamp((t - retraso) / 1.4));
      const respira = 1 + 0.02 * Math.sin(t * 1.4 + fase);
      flor.scale.setScalar(Math.max(0.001, escala * k * respira));
    }
  }

  return { grupo, actualizar };
}

/* =====================================================================
   ROSAS
   ===================================================================== */

/** Pétalo: cuchara con borde ondulado que se voltea hacia afuera */
function crearPetalo(ancho, alto, copa, rizo, oscuro, giro) {
  const g = new THREE.PlaneGeometry(ancho, alto, 10, 14);
  g.translate(0, alto / 2, 0);
  const pos = g.attributes.position;
  const colores = [];
  const ondaFase = Math.random() * 10;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = x / (ancho / 2);
    const v = y / alto;
    const forma = Math.pow(Math.sin(Math.PI * (0.1 + 0.82 * v)), 0.6);       // angosto abajo, redondo arriba
    const z = copa * u * u * ancho * 0.5                                       // cuchara
            - rizo * Math.pow(v, 2.2) * alto                                   // punta volteada
            + 0.025 * Math.sin(u * 7 + ondaFase) * v * v;                      // borde ondulado
    const xx = x * forma;
    const tor = giro * v;                                                      // leve torsión
    pos.setXYZ(i, xx * Math.cos(tor) - z * Math.sin(tor), y, xx * Math.sin(tor) + z * Math.cos(tor));

    // sombreado: base oscura y orillas un poco más oscuras, como en las rosas reales
    const borde = Math.pow(Math.abs(u), 6) * 0.15;
    const c = (0.4 + 0.6 * Math.pow(v, 0.7) - borde) * oscuro;
    colores.push(c, c, c);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(colores, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * Rosa completa.
 * apertura 0.3 = botón cerrado · 1 = rosa abierta
 * Los pétalos de adentro se cierran hacia el centro y los de afuera se abren.
 */
function crearGeometriaRosa({ petalos, apertura }) {
  const piezas = [];
  for (let i = 0; i < petalos; i++) {
    const t = i / (petalos - 1);
    const azar = () => 1 + (Math.random() - 0.5) * 0.18;
    const alto = (0.3 + 0.58 * t) * azar();
    const ancho = alto * (0.8 + 0.35 * t) * azar();
    const g = crearPetalo(
      ancho,
      alto,
      1.1 - 0.6 * t,                         // los de adentro más ahuecados
      (0.02 + 0.4 * t * t) * apertura,       // los de afuera se voltean
      0.55 + 0.45 * t,                        // los de adentro más oscuros (en sombra)
      (Math.random() - 0.5) * 0.4
    );
    // inclinación: negativo = se cierra hacia adentro, positivo = se abre
    const inclinacion = (-0.22 + 1.6 * Math.pow(t, 1.5)) * apertura + (Math.random() - 0.5) * 0.12;
    g.rotateX(-inclinacion);
    g.translate(0, -0.04 * t, -(0.015 + 0.19 * t * (0.6 + 0.4 * apertura)));
    g.rotateY(i * ANGULO_AUREO + (Math.random() - 0.5) * 0.2);
    piezas.push(g);
  }
  return mergeGeometries(piezas);
}

/** Sépalos: hojitas verdes puntiagudas debajo de cada rosa + receptáculo */
function crearSepalos() {
  const piezas = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.ConeGeometry(0.08, 0.5, 4, 3, true);
    g.translate(0, 0.25, 0);
    g.scale(1, 1, 0.22);
    g.rotateX(-1.85);
    g.translate(0, -0.06, -0.1);
    g.rotateY((i / 5) * Math.PI * 2 + 0.3);
    piezas.push(g.toNonIndexed());
  }
  const base = new THREE.SphereGeometry(0.11, 12, 8);
  base.scale(1, 0.8, 1);
  base.translate(0, -0.06, 0);
  piezas.push(base.toNonIndexed());
  return mergeGeometries(piezas);
}

/* =====================================================================
   HOJAS Y FLORECITAS
   ===================================================================== */
function crearGeometriaHoja() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.3, 0.28, 0.24, 0.85, 0, 1.2);
  s.bezierCurveTo(-0.24, 0.85, -0.3, 0.28, 0, 0);
  const g = new THREE.ShapeGeometry(s, 20);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + 0.3) / 0.6, y / 1.2);
    // se curva hacia atrás, se dobla en el nervio y tiene el borde ondulado
    pos.setZ(i, -0.3 * y * y + 0.32 * Math.abs(x) + 0.06 * Math.sin(y * 18) * Math.abs(x));
  }
  g.computeVertexNormals();
  return g;
}

function crearHojas() {
  const N = 20;
  const malla = new THREE.InstancedMesh(
    crearGeometriaHoja(),
    new THREE.MeshPhysicalMaterial({ map: texturaHoja(), roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.5, side: THREE.DoubleSide }),
    N
  );
  malla.castShadow = true;
  malla.receiveShadow = true;
  const m = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + Math.random() * 0.25;
    const r = 0.9 + Math.random() * 0.15;
    m.position.set(Math.cos(a) * r, 0.08 + Math.random() * 0.2, Math.sin(a) * r);
    const dir = new THREE.Vector3(Math.cos(a) * 0.8, 0.5 + Math.random() * 0.35, Math.sin(a) * 0.8).normalize();
    m.quaternion.setFromUnitVectors(ARRIBA, dir);
    m.rotateY(Math.random() * 0.6 - 0.3);
    m.scale.setScalar(0.5 + Math.random() * 0.3);
    m.updateMatrix();
    malla.setMatrixAt(i, m.matrix);
    malla.setColorAt(i, color.setHSL(0, 0, 0.75 + Math.random() * 0.35));
  }
  return malla;
}

/** Florecitas blancas en racimos, cada una con su tallito */
function crearNube() {
  const grupo = new THREE.Group();
  const RACIMOS = 55;
  const POR_RACIMO = 9;

  // florecita = 5 bolitas en círculo
  const piezas = [];
  for (let k = 0; k < 5; k++) {
    const p = new THREE.SphereGeometry(0.014, 6, 4).toNonIndexed();
    const a = (k / 5) * Math.PI * 2;
    p.translate(Math.cos(a) * 0.016, 0, Math.sin(a) * 0.016);
    piezas.push(p);
  }
  const flores = new THREE.InstancedMesh(
    mergeGeometries(piezas),
    new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.7, emissive: 0xffffff, emissiveIntensity: 0.08 }),
    RACIMOS * POR_RACIMO
  );
  flores.castShadow = true;

  const posTallos = [];
  const m = new THREE.Object3D();
  const base = new THREE.Vector3(0, -0.3, 0);
  let k = 0;
  for (let r = 0; r < RACIMOS; r++) {
    const dir = new THREE.Vector3(Math.random() * 2 - 1, 0.3 + Math.random() * 0.9, Math.random() * 2 - 1).normalize();
    const centro = base.clone().add(dir.clone().multiplyScalar(1.2 + Math.random() * 0.25));
    for (let j = 0; j < POR_RACIMO; j++) {
      m.position.copy(centro).add(new THREE.Vector3((Math.random() - 0.5) * 0.18, (Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.18));
      m.quaternion.setFromUnitVectors(ARRIBA, dir);
      m.scale.setScalar(0.7 + Math.random() * 0.6);
      m.updateMatrix();
      flores.setMatrixAt(k++, m.matrix);
      posTallos.push(m.position.clone());
    }
  }
  grupo.add(flores);

  const verts = [];
  for (const p of posTallos) {
    const baja = p.clone().lerp(base, 0.22);
    verts.push(p.x, p.y, p.z, baja.x, baja.y, baja.z);
  }
  const geoL = new THREE.BufferGeometry();
  geoL.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  grupo.add(new THREE.LineSegments(geoL, new THREE.LineBasicMaterial({ color: 0x5f8f4e, transparent: true, opacity: 0.8 })));
  return grupo;
}

/* =====================================================================
   PAPEL, TALLOS Y LAZO
   ===================================================================== */
function crearPapel({ yTip = -1.9, yTop = 0.35, rTip = 0.12, rTop = 1.55, ondas = 5, fase = 0, altoOnda = 0.2, frente = 0.55, arrugas = 0.02 }) {
  const SEG = 160;
  const ALT = 40;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let j = 0; j <= ALT; j++) {
    const s = j / ALT;
    for (let i = 0; i <= SEG; i++) {
      const th = (i / SEG) * Math.PI * 2;
      const borde = altoOnda * Math.sin(th * ondas + fase) - frente * Math.pow(Math.max(0, Math.sin(th)), 3);
      const y = yTip + s * (yTop - yTip + borde);
      let r = rTip + (rTop - rTip) * Math.pow(s, 1.15);
      r *= 1 + 0.055 * Math.sin(th * 16 + fase * 2) * s;                                   // pliegues grandes
      r *= 1 + arrugas * Math.sin(th * 41 + s * 13) * Math.sin(s * 27 + th * 7) * s;     // arrugas pequeñas
      pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
      uv.push(i / SEG, s);
    }
  }
  for (let j = 0; j < ALT; j++) {
    for (let i = 0; i < SEG; i++) {
      const a = j * (SEG + 1) + i;
      const b = a + SEG + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function crearTallos(mat) {
  const grupo = new THREE.Group();
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const jx = Math.cos(a) * 0.055;
    const jz = Math.sin(a) * 0.055;
    const curva = new THREE.CatmullRomCurve3([
      new THREE.Vector3(jx, -1.6, jz),
      new THREE.Vector3(jx * 1.5, -2.2, jz * 1.5),
      new THREE.Vector3(jx * 3, -2.78 - Math.random() * 0.06, jz * 3),
    ]);
    const tallo = new THREE.Mesh(new THREE.TubeGeometry(curva, 12, 0.026, 8, false), mat);
    tallo.castShadow = true;
    grupo.add(tallo);
  }
  return grupo;
}

function crearLazo() {
  const grupo = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xa30d33,
    roughness: 0.28,
    sheen: 1,
    sheenColor: new THREE.Color(0xff4d6d),     // brillo de satén
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
    side: THREE.DoubleSide,
  });
  const Y = -1.2;

  // cinta plana alrededor del cono
  const cinta = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.56, 0.11, 64, 1, true), mat);
  cinta.position.y = Y;
  grupo.add(cinta);

  for (const s of [-1, 1]) {
    // oreja del lazo
    const curva = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, Y, 0.0),
      new THREE.Vector3(s * 0.2, Y + 0.2, 0.08),
      new THREE.Vector3(s * 0.46, Y + 0.12, 0.02),
      new THREE.Vector3(s * 0.4, Y - 0.1, 0.08),
    ], true);
    const oreja = new THREE.Mesh(new THREE.TubeGeometry(curva, 48, 0.06, 12, true), mat);
    oreja.scale.z = 0.6;
    oreja.position.z = 0.64;
    oreja.castShadow = true;
    grupo.add(oreja);

    // colita
    const cola = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, Y, 0.66),
      new THREE.Vector3(s * 0.12, Y - 0.25, 0.7),
      new THREE.Vector3(s * 0.08, Y - 0.5, 0.66),
      new THREE.Vector3(s * 0.24, Y - 0.75, 0.7),
    ]);
    const malla = new THREE.Mesh(new THREE.TubeGeometry(cola, 24, 0.04, 8), mat);
    malla.castShadow = true;
    grupo.add(malla);
  }

  const nudo = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 16), mat);
  nudo.scale.set(1.1, 1.2, 0.8);
  nudo.position.set(0, Y + 0.01, 0.66);
  grupo.add(nudo);
  return grupo;
}

/* =====================================================================
   UTILIDADES
   ===================================================================== */
function clamp(v, a = 0, b = 1) {
  return Math.min(b, Math.max(a, v));
}

function easeOutBack(x) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}
