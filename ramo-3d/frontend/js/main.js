/* =====================================================================
   RAMO 3D — main.js
   Etapa 1: datos de la dedicatoria, intro del regalo, HUD y controles.
   En las siguientes etapas aquí se conectan escena.js, ramo.js, etc.
   ===================================================================== */

/* ---------- 1. Datos de la dedicatoria ----------
   Se pueden pasar por la URL:
   index.html?para=Mi%20Amor&msg=Eres%20mi%20flor%20favorita&de=Yilder
   (En la Etapa 6 estos datos vendrán del backend en Python.)          */
const parametros = new URLSearchParams(location.search);

const dedicatoria = {
  para: limpiar(parametros.get("para")) || "ti",
  mensaje: limpiar(parametros.get("msg")) || "Si cada flor fuera un te quiero, este ramo nunca se acabaría.",
  firma: limpiar(parametros.get("de")) || "",
};

function limpiar(texto) {
  return texto ? texto.trim().slice(0, 140) : "";
}

/* ---------- 2. Referencias al DOM ---------- */
const $ = (sel) => document.querySelector(sel);

const ui = {
  intro: $("#intro"),
  tarjeta: $(".tarjeta"),
  btnAbrir: $("#btnAbrir"),
  txtPara: $("#txtPara"),
  escena: $("#escena"),
  hudPara: $("#hudPara"),
  mensaje: $("#mensaje"),
  firma: $("#firma"),
  btnModo: $("#btnModo"),
  btnMusica: $("#btnMusica"),
  btnCompartir: $("#btnCompartir"),
  aviso: $("#aviso"),
  chispas: $("#chispas"),
};

// textContent (no innerHTML) para que nadie pueda meter código por la URL
ui.txtPara.textContent = dedicatoria.para;
ui.hudPara.textContent = `Para ${dedicatoria.para}`;
document.title = `Un regalo para ${dedicatoria.para} ✿`;

/* ---------- 3. Chispas que suben en el fondo ---------- */
const SIMBOLOS = ["✦", "·", "✧", "*", "+", "♥"];
const COLORES = ["#ffffff", "#ffb3cf", "#f3c46b", "#c9b6ff"];

function crearChispa() {
  const el = document.createElement("span");
  el.className = "chispa";
  el.textContent = SIMBOLOS[Math.floor(Math.random() * SIMBOLOS.length)];
  el.style.left = `${Math.random() * 100}vw`;
  el.style.top = `${100 + Math.random() * 10}vh`;
  el.style.fontSize = `${8 + Math.random() * 14}px`;
  el.style.color = COLORES[Math.floor(Math.random() * COLORES.length)];
  el.style.animationDuration = `${8 + Math.random() * 10}s`;
  ui.chispas.appendChild(el);
  el.addEventListener("animationend", () => el.remove());
}

const intervaloChispas = setInterval(crearChispa, 350);
for (let i = 0; i < 12; i++) setTimeout(crearChispa, i * 120);

/* ---------- 4. Efecto 3D de la tarjeta (sigue al mouse / giroscopio) ---------- */
function inclinarTarjeta(x, y) {
  // x, y entre -1 y 1
  ui.tarjeta.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`;
}

window.addEventListener("pointermove", (e) => {
  if (ui.intro.classList.contains("saliendo")) return;
  inclinarTarjeta((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
});

window.addEventListener("deviceorientation", (e) => {
  if (e.gamma == null || ui.intro.classList.contains("saliendo")) return;
  inclinarTarjeta(Math.max(-1, Math.min(1, e.gamma / 30)), Math.max(-1, Math.min(1, (e.beta - 45) / 30)));
});

/* ---------- 5. Abrir el regalo ---------- */
ui.btnAbrir.addEventListener("click", abrirRegalo, { once: true });

function abrirRegalo() {
  ui.tarjeta.style.transform = "";
  ui.intro.classList.add("saliendo");

  // explosión de chispas al abrir
  for (let i = 0; i < 40; i++) setTimeout(crearChispa, i * 25);

  setTimeout(() => {
    ui.intro.remove();
    clearInterval(intervaloChispas);
    ui.escena.hidden = false;
    requestAnimationFrame(() => ui.escena.classList.add("visible"));

    iniciar3D();

    // Aviso para las demás etapas
    window.dispatchEvent(new CustomEvent("regalo:abierto", { detail: dedicatoria }));

    setTimeout(() => escribirMensaje(dedicatoria.mensaje), 1200);
  }, 900);
}

/* ---------- 5b. Escena 3D (Etapas 2 y 3) ----------
   Los módulos se empiezan a descargar desde que carga la página,
   así cuando tocan "Abrir regalo" ya están listos. */
const precarga = Promise.all([import("./escena.js"), import("./ramo.js")]);

async function iniciar3D() {
  try {
    const [{ crearEscena }, { crearRamo }] = await precarga;
    const escena = crearEscena(document.querySelector("#lienzo3d"));
    const ramo = crearRamo();
    escena.scene.add(ramo.grupo);
    escena.alActualizar(ramo.actualizar);
    escena.iniciar();
  } catch (err) {
    console.error(err);
    avisar("No se pudo cargar el 3D (revisa tu internet)");
  }
}

/* ---------- 6. Mensaje tipo máquina de escribir ---------- */
function escribirMensaje(texto, velocidad = 55) {
  const cursor = document.createElement("span");
  cursor.className = "cursor";
  const nodo = document.createTextNode("");
  ui.mensaje.replaceChildren(nodo, cursor);

  let i = 0;
  const paso = () => {
    nodo.textContent = texto.slice(0, ++i);
    if (i < texto.length) {
      // pausa un poco más en comas y puntos, se siente más natural
      const extra = /[,.!?]/.test(texto[i - 1]) ? 260 : 0;
      setTimeout(paso, velocidad + extra);
    } else if (dedicatoria.firma) {
      ui.firma.textContent = `hecho con amor por ${dedicatoria.firma} ♥`;
      setTimeout(() => ui.firma.classList.add("visible"), 500);
    }
  };
  paso();
}

/* ---------- 7. Controles (se conectan de verdad en etapas 4 y 5) ---------- */
let modo = "3D";
ui.btnModo.addEventListener("click", () => {
  modo = modo === "3D" ? "ASCII" : "3D";
  ui.btnModo.firstElementChild.textContent = modo === "3D" ? "3D" : "A";
  window.dispatchEvent(new CustomEvent("modo:cambiar", { detail: modo }));
  avisar(`Modo ${modo}`);
});

ui.btnMusica.addEventListener("click", () => {
  const activo = ui.btnMusica.getAttribute("aria-pressed") !== "true";
  ui.btnMusica.setAttribute("aria-pressed", String(activo));
  window.dispatchEvent(new CustomEvent("musica:cambiar", { detail: activo }));
  avisar(activo ? "Música activada" : "Música en silencio");
});

ui.btnCompartir.addEventListener("click", async () => {
  const datos = { title: document.title, text: "Mira lo que te hice ✿", url: location.href };
  try {
    if (navigator.share) {
      await navigator.share(datos);
    } else {
      await navigator.clipboard.writeText(location.href);
      avisar("Link copiado ✓");
    }
  } catch {
    /* el usuario canceló */
  }
});

let timerAviso;
function avisar(texto) {
  ui.aviso.textContent = texto;
  ui.aviso.classList.add("visible");
  clearTimeout(timerAviso);
  timerAviso = setTimeout(() => ui.aviso.classList.remove("visible"), 1800);
}

export { dedicatoria, avisar };
