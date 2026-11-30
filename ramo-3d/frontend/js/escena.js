/* =====================================================================
   RAMO 3D — escena.js
   Etapa 2: renderer, cámara, controles, luces y cielo de estrellas.
   ===================================================================== */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export function crearEscena(canvas) {
  /* ---------- Renderer ---------- */
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,                       // fondo transparente: se ven las auroras del CSS
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));   // cuida PCs/cel. modestos
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;                      // sombras reales entre pétalos y papel
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  /* ---------- Escena y cámara ---------- */
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07060b, 0.018);

  // Iluminación de estudio (reflejos realistas en pétalos, satén y hojas)
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 300);
  const objetivo = new THREE.Vector3(0, -0.35, 0);
  camera.position.set(0, 3.2, 14);   // un poco desde arriba para ver las flores

  /* ---------- Controles (mouse / dedo) ---------- */
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(objetivo);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 3.5;
  controls.maxDistance = 14;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = 1.95;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.7;
  controls.enabled = false;            // se activa al terminar la entrada

  // si el usuario toca, pausamos el giro automático un rato
  let timerGiro;
  controls.addEventListener("start", () => {
    controls.autoRotate = false;
    clearTimeout(timerGiro);
  });
  controls.addEventListener("end", () => {
    timerGiro = setTimeout(() => (controls.autoRotate = true), 4000);
  });

  /* ---------- Luces ---------- */
  scene.add(new THREE.HemisphereLight(0xffe9f2, 0x1a0f1f, 0.45));

  const sol = new THREE.DirectionalLight(0xfff1e0, 2.6);       // luz principal cálida (proyecta sombras)
  sol.position.set(2.5, 5, 3.5);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  sol.shadow.camera.left = sol.shadow.camera.bottom = -3;
  sol.shadow.camera.right = sol.shadow.camera.top = 3;
  sol.shadow.camera.near = 1;
  sol.shadow.camera.far = 15;
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.02;
  sol.shadow.radius = 4;
  scene.add(sol);

  const contra = new THREE.DirectionalLight(0xa98bff, 1.8);    // contraluz lila
  contra.position.set(-4, 2, -5);
  scene.add(contra);

  const rosa = new THREE.PointLight(0xff5c9a, 2.0, 9, 1.6);      // brillo rosado frontal
  rosa.position.set(0, 0.6, 2.6);
  scene.add(rosa);

  /* ---------- Estrellas ---------- */
  const estrellas = crearEstrellas();
  estrellas.forEach((e) => scene.add(e));

  /* ---------- Tamaño ---------- */
  let distanciaFinal = 7;
  function ajustar() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    distanciaFinal = camera.aspect < 0.8 ? 10.5 : 8;           // en celular la cámara va más lejos
  }
  window.addEventListener("resize", ajustar);
  ajustar();

  /* ---------- Bucle ---------- */
  const reloj = new THREE.Clock(false);
  const tareas = [];
  const DUR_ENTRADA = 3.2;
  const offset = new THREE.Vector3();

  function cuadro() {
    const dt = Math.min(reloj.getDelta(), 0.05);
    const t = reloj.elapsedTime;

    // entrada: la cámara se acerca suavemente
    if (t < DUR_ENTRADA) {
      const k = 1 - Math.pow(1 - t / DUR_ENTRADA, 3);
      offset.copy(camera.position).sub(controls.target);
      offset.setLength(14 + (distanciaFinal - 14) * k);
      camera.position.copy(controls.target).add(offset);
    } else if (!controls.enabled) {
      controls.enabled = true;
    }

    // estrellas titilando (dos capas en contrafase)
    estrellas[0].material.opacity = 0.65 + 0.35 * Math.sin(t * 1.3);
    estrellas[1].material.opacity = 0.65 + 0.35 * Math.sin(t * 1.3 + Math.PI);
    estrellas[0].rotation.y = t * 0.004;
    estrellas[1].rotation.y = t * 0.004;

    for (const tarea of tareas) tarea(t, dt);

    controls.update();
    renderer.render(scene, camera);
  }

  return {
    scene,
    camera,
    renderer,
    controls,
    alActualizar(fn) {
      tareas.push(fn);
    },
    iniciar() {
      reloj.start();
      renderer.setAnimationLoop(cuadro);
    },
  };
}

/* ---------- Cielo: dos capas de puntos con textura redonda ---------- */
function crearEstrellas() {
  const tex = texturaPunto();
  const paleta = [0xffffff, 0xffd6e6, 0xd8ccff, 0xfff0c9].map((c) => new THREE.Color(c));

  return [0, 1].map(() => {
    const N = 1400;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      // puntos en una cáscara esférica lejos del ramo
      const r = 35 + Math.random() * 60;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph);
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const c = paleta[(Math.random() * paleta.length) | 0];
      col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.55,
      map: tex,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    return new THREE.Points(geo, mat);
  });
}

function texturaPunto() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,.8)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
