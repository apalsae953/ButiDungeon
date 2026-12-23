# Bitácora de ButiDungeon

## 1. Qué es

Roguelike táctico tipo «buscaminas RPG» para navegador, con combate sin azar.
HTML + CSS + JavaScript a pelo, sin dependencias ni compilación.

- **Arrancar:** `python servidor-local.py 8126` y abrir `http://localhost:8126`.
- **Probar:** no hay pruebas automáticas; se comprueba jugando.
- **Compilar:** no hace falta.
- **Publicar:** `git push` a `main`; Vercel despliega solo en
  <https://butidungeon.vercel.app>.

## 2. Mapa

- `index.html`: las dos pantallas (menú y partida). Carga los `js/` en orden.
- `css/estilo.css`: toda la estética.
- `js/datos.js`: catálogo y fórmulas de equilibrio (el mando de dificultad).
- `js/combate.js`: matemática del combate; la usan la previsualización y el golpe real.
- `js/mazmorra.js`: generación del piso, niveles de monstruos y del jefe.
- `js/juego.js`: máquina de estados y bucle de partida.
- `js/jugador.js`, `js/objetos.js`, `js/bestiario.js`, `js/azar.js`: personaje,
  botín, colección guardada y azar con semilla.
- `js/render.js`, `js/ui.js`, `js/main.js`: canvas, panel y tooltips, menú y entrada.
- `js/sprites.js`: pixel art por código; la constante `SUSTITUCIONES` enchufa los PNG.
- `assets/sprites/`: imágenes que usa el juego (216 KB).
- `assets/originales/`: imágenes de partida (84 MB); el juego no las carga.
- `herramientas/convertir-sprite.py`: convierte una imagen de OpenArt en sprite.
- `README.md`: reglas y guía de equilibrio. `CONTENIDO.md`: lista de contenido y arte.

## 3. Decisiones y convenciones

- Código, comentarios y textos en español de España.
- El azar solo genera el mapa y el botín, nunca interviene en el combate.
- Antes de tocar el equilibrio, leer «Si quieres tocar el equilibrio» y las
  «tres trampas de diseño» del README.
- Vercel sirve la raíz del repositorio tal cual, sin framework ni compilación.
- `assets/originales/` se sube al repositorio, que es público, por decisión expresa.
- Móvil: disposición propia en el bloque «DISPOSICIÓN COMPACTA» de `estilo.css`. Su
  condición está repetida en `UI.CONSULTA_COMPACTA`; hay que cambiar las dos a la vez.
- Entrada con eventos `pointer`, nunca `mouse`: tras un toque el navegador simula un
  ratón, y eso abría el tooltip al tocar una casilla.
- Con el dedo, tocar un monstruo no ataca: abre su ficha (`fichaCombate`) y se ataca
  con el botón o tocándolo otra vez, para ver el golpe antes de darlo.
- En móvil el mapa se desplaza (casillas de 48 px como mínimo) y `Render.seguir` lo
  centra al moverse el personaje.
- Vercel distingue mayúsculas en las rutas y Windows no: respetar el nombre exacto.

## 4. Estado actual

- Publicado en Vercel, con la adaptación a móvil incluida.
- La adaptación a móvil está probada con toques simulados de 320 a 768 px y en
  apaisado; falta probarla en un teléfono real. En ordenador no cambia.
- El README está desfasado en el arte: dice que faltan sprites que
  `SUSTITUCIONES` ya incluye.
- No hay `.gitignore`: se subió también `herramientas/__pycache__/`.

## 5. Próximos pasos

- Probar la adaptación en un móvil real.
- Seguir iterando las mecánicas hasta la idea final.
- Opcional: añadir un `.gitignore` para los temporales de Python.

## 6. Historial

- 2026-12-23: adaptación a móvil: disposición, controles táctiles, ficha de combate y
  cámara que sigue al personaje.
- 2026-12-22: se sube el juego completo a GitHub. Vercel daba 404 porque el primer
  commit solo tenía el README. Se crea esta bitácora.
