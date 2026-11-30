index.html
 ├── <link href="css/estilos.css">           → carga el diseño
 ├── <script type="importmap">                → dice de dónde bajar Three.js (internet)
 └── <script src="js/main.js">                → arranca todo
        │
        main.js
        ├── import("./escena.js")             → cámara, luces, estrellas
        └── import("./ramo.js")               → las flores
                │
                ramo.js
                └── import ... from "./texturas.js"   → texturas de pétalos y papel
