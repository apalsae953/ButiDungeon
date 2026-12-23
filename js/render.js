/* =============================================================
   RENDER — Dibujado de la mazmorra en canvas
   -------------------------------------------------------------
   Estética objetivo: rejilla de losetas separadas por juntas
   oscuras. Las casillas tapadas son placas de pizarra azulada con
   un destello; las descubiertas son piedra clara de mazmorra.
   El contraste entre ambas es lo que dibuja tu recorrido.

   Pixel art nítido: suavizado desactivado siempre y todo cuadrado
   a la rejilla.
   ============================================================= */

const Render = (() => {
  'use strict';

  const TILE = 48;              // píxeles por casilla
  const HUECO = 3;              // junta entre losetas
  const FUENTE = '"Press Start 2P", "Courier New", monospace';

  let canvas, ctx;
  let mapaActual = null;   // el mapa que se está pintando (para la hornacina)
  let sacudida = 0;
  const efectos = [];           // textos flotantes
  const destellos = [];         // ondas al descubrir algo

  const COL = {
    fondo:        '#14161d',
    junta:        '#0e1015',

    // Casilla tapada (niebla)
    tapada:       '#3a4152',
    tapadaAlt:    '#353c4c',
    tapadaLuz:    '#48506380',
    tapadaBorde:  '#262b36',

    // Casilla descubierta (piedra de mazmorra)
    suelo:        '#a3835c',
    sueloAlt:     '#99794f',
    sueloOscuro:  '#8a6a45',
    sueloJunta:   '#6f5436',
    sueloLuz:     '#b59468',

    // Hornacina del jefe
    piedra:       '#4b4b55',
    piedraLuz:    '#5f5f6b',
    piedraOsc:    '#2c2c34',
    hueco:        '#171820'
  };

  function iniciar(elCanvas) {
    canvas = elCanvas;
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
  }

  function ajustarTamano(m) {
    canvas.width = m.cols * TILE;
    canvas.height = m.filas * TILE;
    ctx.imageSmoothingEnabled = false;
    // El CSS compacto calcula con esto el tamaño de casilla en pantalla.
    canvas.style.setProperty('--cols', m.cols);
    canvas.style.setProperty('--filas', m.filas);
    recentrar();
  }

  /* --------------------------------------------------------------
     Cámara (solo actúa si el mapa no cabe entero, o sea, en móvil)
     --------------------------------------------------------------
     El marco del lienzo es un contenedor con desplazamiento nativo: el
     jugador lo arrastra con el dedo y nosotros lo centramos cada vez
     que el personaje cambia de casilla. */
  const camara = { x: null, y: null, siguiendo: false, saltar: true, dx: 0, dy: 0 };

  // Coloca la vista en el personaje de golpe (piso nuevo, giro, zoom).
  function recentrar() { camara.siguiendo = true; camara.saltar = true; }

  // El dedo manda: si el jugador toca el mapa, dejamos de moverlo.
  function soltarCamara() { camara.siguiendo = false; }

  function seguir(pos, dt) {
    const marcoMapa = canvas.parentElement;
    if (pos.x !== camara.x || pos.y !== camara.y) {
      camara.x = pos.x; camara.y = pos.y;
      if (!camara.siguiendo) { camara.dx = marcoMapa.scrollLeft; camara.dy = marcoMapa.scrollTop; }
      camara.siguiendo = true;
    }
    if (!camara.siguiendo || !marcoMapa.clientWidth) return;

    const lado = canvas.offsetWidth / (canvas.width / TILE);
    const limitar = (v, max) => Math.max(0, Math.min(v, max));
    const fx = limitar(canvas.offsetLeft + (pos.x + 0.5) * lado - marcoMapa.clientWidth / 2,
                       marcoMapa.scrollWidth - marcoMapa.clientWidth);
    const fy = limitar(canvas.offsetTop + (pos.y + 0.5) * lado - marcoMapa.clientHeight / 2,
                       marcoMapa.scrollHeight - marcoMapa.clientHeight);

    const sinAnimacion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const k = (camara.saltar || sinAnimacion) ? 1 : 1 - Math.exp(-dt / 70);
    // La posición exacta se lleva aparte porque scrollLeft redondea.
    camara.dx += (fx - camara.dx) * k;
    camara.dy += (fy - camara.dy) * k;
    if (Math.abs(fx - camara.dx) < 0.5 && Math.abs(fy - camara.dy) < 0.5) {
      camara.dx = fx; camara.dy = fy;
      camara.siguiendo = false;
      camara.saltar = false;
    }
    marcoMapa.scrollLeft = camara.dx;
    marcoMapa.scrollTop = camara.dy;
  }

  // Bordes en pantalla de una fila del mapa (para no taparla con la ficha).
  function filaEnPantalla(y) {
    const r = canvas.getBoundingClientRect();
    const lado = r.height / (canvas.height / TILE);
    return { arriba: r.top + y * lado, abajo: r.top + (y + 1) * lado };
  }

  function casillaDesdeEvento(ev) {
    const r = canvas.getBoundingClientRect();
    const px = (ev.clientX - r.left) * (canvas.width / r.width);
    const py = (ev.clientY - r.top) * (canvas.height / r.height);
    return { x: Math.floor(px / TILE), y: Math.floor(py / TILE) };
  }

  /* --------------------------------------------------------------
     Utilidades
     -------------------------------------------------------------- */
  function texto(str, x, y, tam, color, align, grosor) {
    ctx.font = tam + 'px ' + FUENTE;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = grosor || 4;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.9)';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  // Ruido determinista: misma casilla, mismo resultado siempre.
  function ruido(x, y, semilla) {
    let h = (x * 374761393 + y * 668265263 + semilla * 2246822519) >>> 0;
    h = (h ^ (h >>> 13)) >>> 0;
    h = Math.imul(h, 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  /* --------------------------------------------------------------
     Losetas
     -------------------------------------------------------------- */

  // Casilla aún sin descubrir: placa de pizarra con destello.
  function dibujarTapada(cx, cy, x, y, t) {
    const s = TILE - HUECO;
    const par = ((x + y) % 2 === 0);

    ctx.fillStyle = COL.tapadaBorde;
    ctx.fillRect(cx + 1, cy + 1, s + 1, s + 1);
    ctx.fillStyle = par ? COL.tapada : COL.tapadaAlt;
    ctx.fillRect(cx + 2, cy + 2, s - 1, s - 1);

    // Bisel: luz arriba/izquierda, sombra abajo/derecha
    ctx.fillStyle = COL.tapadaLuz;
    ctx.fillRect(cx + 2, cy + 2, s - 1, 2);
    ctx.fillRect(cx + 2, cy + 2, 2, s - 1);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(cx + 2, cy + s, s - 1, 2);
    ctx.fillRect(cx + s, cy + 2, 2, s - 1);

    // Destello: posición fija por casilla, brillo que late
    const n = ruido(x, y, 77);
    if (n > 0.34) {
      const fase = t * 0.0016 + n * 6.28;
      const brillo = 0.28 + 0.42 * (0.5 + 0.5 * Math.sin(fase));
      const sx = cx + 10 + Math.floor(ruido(x, y, 78) * (s - 20));
      const sy = cy + 10 + Math.floor(ruido(x, y, 79) * (s - 20));
      estrella(sx, sy, brillo);
    }
  }

  // Destello de 4 puntas, en píxeles.
  function estrella(sx, sy, brillo) {
    ctx.fillStyle = 'rgba(178,205,255,' + (brillo * 0.85).toFixed(3) + ')';
    ctx.fillRect(sx - 1, sy - 5, 3, 11);
    ctx.fillRect(sx - 5, sy - 1, 11, 3);
    ctx.fillStyle = 'rgba(255,255,255,' + brillo.toFixed(3) + ')';
    ctx.fillRect(sx, sy - 3, 1, 7);
    ctx.fillRect(sx - 3, sy, 7, 1);
  }

  // Casilla descubierta: piedra clara de mazmorra.
  function dibujarSuelo(cx, cy, c, x, y) {
    const s = TILE - HUECO;

    ctx.fillStyle = COL.sueloJunta;
    ctx.fillRect(cx + 1, cy + 1, s + 1, s + 1);
    ctx.fillStyle = (c.variante % 3 === 0) ? COL.sueloAlt : COL.suelo;
    ctx.fillRect(cx + 2, cy + 2, s - 1, s - 1);

    // Bisel
    ctx.fillStyle = COL.sueloLuz;
    ctx.fillRect(cx + 2, cy + 2, s - 1, 2);
    ctx.fillStyle = COL.sueloOscuro;
    ctx.fillRect(cx + 2, cy + s, s - 1, 2);
    ctx.fillRect(cx + s, cy + 2, 2, s - 1);

    // Grano de la piedra
    for (let i = 0; i < 3; i++) {
      const rx = 6 + Math.floor(ruido(x, y, i + 1) * (s - 12));
      const ry = 6 + Math.floor(ruido(x, y, i + 9) * (s - 12));
      ctx.fillStyle = ruido(x, y, i + 21) > 0.5 ? 'rgba(255,240,214,0.16)' : 'rgba(80,55,30,0.16)';
      ctx.fillRect(cx + rx, cy + ry, 3, 2);
    }
    // Alguna grieta suelta
    if (ruido(x, y, 33) > 0.88) {
      ctx.fillStyle = 'rgba(70,48,26,0.35)';
      ctx.fillRect(cx + 10, cy + 12, 2, 9);
      ctx.fillRect(cx + 12, cy + 20, 6, 2);
    }
  }

  /* Hornacina del jefe: se dibuja como UNA pieza de tres casillas de
     alto, no como tres losetas sueltas. Así se lee como una capilla
     excavada en la pared y no como bloques pegados. */
  function dibujarHornacina(m, t) {
    const a = m.jefeArea || { x: m.jefePos.x, y: m.jefePos.y - 1, ancho: 1, alto: 3 };
    const bx = a.x * TILE;
    const by = a.y * TILE;
    const w = a.ancho * TILE, h = a.alto * TILE;

    // Muro de sillares
    ctx.fillStyle = COL.piedraOsc;
    ctx.fillRect(bx, by, w, h);
    ctx.fillStyle = COL.piedra;
    ctx.fillRect(bx + 2, by + 2, w - 4, h - 4);
    ctx.fillStyle = COL.piedraLuz;
    ctx.fillRect(bx + 2, by + 2, w - 4, 3);
    for (let i = 1; i < 6; i++) {          // juntas horizontales
      ctx.fillStyle = COL.piedraOsc;
      ctx.fillRect(bx + 2, by + Math.round(h * i / 6), w - 4, 2);
    }

    // Hueco interior en forma de arco
    const ix = bx + 7, iw = w - 12;
    const iy = by + TILE * 0.42, ih = h - TILE * 0.42 - 8;
    ctx.fillStyle = COL.hueco;
    ctx.beginPath();
    ctx.moveTo(ix, iy + iw / 2);
    ctx.arc(ix + iw / 2, iy + iw / 2, iw / 2, Math.PI, 0);
    ctx.lineTo(ix + iw, iy + ih);
    ctx.lineTo(ix, iy + ih);
    ctx.closePath();
    ctx.fill();

    // Resplandor rojo del interior
    const pulso = 0.5 + 0.5 * Math.sin(t * 0.0022);
    const g = ctx.createRadialGradient(ix + iw / 2, iy + ih * 0.55, 2, ix + iw / 2, iy + ih * 0.55, iw);
    g.addColorStop(0, 'rgba(224,74,68,' + (0.20 + 0.16 * pulso).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(224,74,68,0)');
    ctx.fillStyle = g;
    ctx.fillRect(ix, iy, iw, ih);
  }

  /* --------------------------------------------------------------
     Contenido
     -------------------------------------------------------------- */
  function colorNivel(nivelM, nivelJ) {
    const d = nivelM - nivelJ;
    if (d <= -2) return '#7cc47c';
    if (d <= -1) return '#a8d46a';
    if (d === 0) return '#f0d264';
    if (d === 1) return '#e79a45';
    if (d === 2) return '#e0603a';
    return '#e04a44';
  }

  function dibujarSombra(cx, cy, ancho) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(cx + TILE / 2, cy + TILE - 8, (ancho || TILE * 0.30), TILE * 0.10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function dibujarBarraVida(cx, cy, ratio, ancho) {
    const w = ancho || TILE - 16;
    const x = cx + (TILE - w) / 2;
    const y = cy + 4;
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(x - 1, y - 1, w + 2, 6);
    ctx.fillStyle = '#40161a';
    ctx.fillRect(x, y, w, 4);
    ctx.fillStyle = ratio > 0.5 ? '#5ec25a' : (ratio > 0.22 ? '#e0a53a' : '#d94f45');
    ctx.fillRect(x, y, Math.max(1, Math.round(w * ratio)), 4);
  }

  function hexAlfa(hex, a) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }

  function dibujarContenido(c, cx, cy, x, y, jugador, t) {
    const cont = c.contenido;
    if (!cont) return;
    const flote = Math.sin(t * 0.003 + (x * 1.7 + y * 2.3)) * 2;

    if (cont.tipo === 'monstruo' || cont.tipo === 'jefe') {
      const esJefe = cont.tipo === 'jefe';
      if (!esJefe) dibujarSombra(cx, cy);

      if (esJefe) {
        const a = (mapaActual && mapaActual.jefeArea) || { x: x, y: y - 1, ancho: 1, alto: 3 };
        const gx = (a.x + a.ancho / 2) * TILE, gy = (a.y + a.alto / 2) * TILE;
        const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, TILE * 1.4);
        g.addColorStop(0, 'rgba(224,74,68,0.40)');
        g.addColorStop(1, 'rgba(224,74,68,0)');
        ctx.fillStyle = g;
        ctx.fillRect(gx - TILE * 1.5, gy - TILE * 1.5, TILE * 3, TILE * 3);
      }

      if (esJefe) {
        /* El jefe se pinta centrado en TODA la hornacina (2x3 casillas),
           no en su casilla suelta: es lo que hace que su sprite se lea. */
        const a = (mapaActual && mapaActual.jefeArea) || { x: x, y: y - 1, ancho: 1, alto: 3 };
        const ax = a.x * TILE, ay = a.y * TILE;
        const aw = a.ancho * TILE, ah = a.alto * TILE;
        const tam = Math.round(aw * 1.02);
        Sprites.dibujar(ctx, cont.sprite,
                        ax + (aw - tam) / 2,
                        ay + ah - tam - 12 + flote * 0.5, tam);
        if (cont.pv < cont.pvMax) {
          dibujarBarraVida(ax + (aw - TILE) / 2, ay + 4, cont.pv / cont.pvMax, aw - 16);
        }
        return;
      }

      const tam = TILE - 8;
      Sprites.dibujar(ctx, cont.sprite, cx + (TILE - tam) / 2, cy + (TILE - tam) / 2 - 4 + flote * 0.5, tam);

      if (cont.pv < cont.pvMax) dibujarBarraVida(cx, cy, cont.pv / cont.pvMax, TILE - 16);
      if (!esJefe) {
        texto('Lv. ' + cont.nivel, cx + TILE / 2, cy + TILE - 7, 7, colorNivel(cont.nivel, jugador.nivel));
      }
      return;
    }

    // Botín y decorados
    let halo = 'rgba(240,210,120,0.30)';
    if (cont.tipo === 'cristal_vida') halo = 'rgba(110,208,90,0.42)';
    if (cont.tipo === 'cristal_mana') halo = 'rgba(96,168,240,0.42)';
    if (cont.tipo === 'portal')       halo = 'rgba(120,190,255,0.52)';
    if (cont.tipo === 'objeto' && cont.objeto) halo = hexAlfa(cont.objeto.calidad.color, 0.42);

    const pulso = 0.78 + 0.22 * Math.sin(t * 0.004 + x + y);
    const g = ctx.createRadialGradient(cx + TILE / 2, cy + TILE / 2, 1, cx + TILE / 2, cy + TILE / 2, TILE * 0.5 * pulso);
    g.addColorStop(0, halo);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx, cy, TILE, TILE);

    const tam = TILE - 14;
    Sprites.dibujar(ctx, cont.sprite, cx + (TILE - tam) / 2, cy + (TILE - tam) / 2 + flote, tam);
  }

  /* --------------------------------------------------------------
     Jugador
     -------------------------------------------------------------- */
  function dibujarJugador(pos, jugador, t) {
    const cx = pos.x * TILE, cy = pos.y * TILE;
    const flote = Math.sin(t * 0.005) * 1.2;

    dibujarSombra(cx, cy, TILE * 0.26);
    const g = ctx.createRadialGradient(cx + TILE / 2, cy + TILE / 2, 2, cx + TILE / 2, cy + TILE / 2, TILE * 1.35);
    g.addColorStop(0, 'rgba(255,206,140,0.13)');
    g.addColorStop(1, 'rgba(255,206,140,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - TILE * 1.4, cy - TILE * 1.4, TILE * 3.8, TILE * 3.8);

    const tam = TILE - 4;
    Sprites.dibujar(ctx, jugador.def.sprite, cx + (TILE - tam) / 2, cy + (TILE - tam) / 2 - 3 + flote, tam);
  }

  /* --------------------------------------------------------------
     Efectos
     -------------------------------------------------------------- */
  function aviso(x, y, str, color, tam) {
    if (!str) return;
    const px = x * TILE + TILE / 2;
    let py = y * TILE + TILE / 2;
    let apilados = 0;
    for (const e of efectos) {
      if (e.t < 320 && Math.abs(e.x - px) < TILE && Math.abs(e.y - py) < TILE * 1.2) apilados++;
    }
    py -= apilados * 13;
    if (efectos.length > 14) efectos.shift();
    efectos.push({ x: px, y: py, texto: str, color: color || '#ffffff', tam: tam || 10, t: 0, dur: 900 });
  }

  // Onda al destapar una casilla con sorpresa.
  function destello(x, y, color) {
    destellos.push({ x: x * TILE + TILE / 2, y: y * TILE + TILE / 2, color: color || '#ffffff', t: 0, dur: 380 });
    if (destellos.length > 8) destellos.shift();
  }

  function sacudir(fuerza) {
    sacudida = Math.max(sacudida, fuerza || 6);
  }

  function dibujarEfectos(dt) {
    for (let i = destellos.length - 1; i >= 0; i--) {
      const d = destellos[i];
      d.t += dt;
      if (d.t >= d.dur) { destellos.splice(i, 1); continue; }
      const p = d.t / d.dur;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = d.color;
      ctx.lineWidth = 3;
      ctx.strokeRect(d.x - TILE / 2 * (0.4 + p), d.y - TILE / 2 * (0.4 + p),
                     TILE * (0.4 + p), TILE * (0.4 + p));
      ctx.restore();
    }
    for (let i = efectos.length - 1; i >= 0; i--) {
      const e = efectos[i];
      e.t += dt;
      if (e.t >= e.dur) { efectos.splice(i, 1); continue; }
      const p = e.t / e.dur;
      ctx.save();
      ctx.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
      texto(e.texto, e.x, e.y - 26 * p - 6, e.tam, e.color);
      ctx.restore();
    }
  }

  /* --------------------------------------------------------------
     Dibujado principal
     -------------------------------------------------------------- */
  function dibujar(estado, t, dt) {
    const m = estado.mazmorra;
    if (!m) return;
    mapaActual = m;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = COL.fondo;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    if (sacudida > 0.3) {
      const a = Math.random() * Math.PI * 2;
      ctx.translate(Math.cos(a) * sacudida, Math.sin(a) * sacudida);
      sacudida *= 0.86;
    } else {
      sacudida = 0;
    }

    // --- Capa 1: losetas ---
    for (let y = 0; y < m.filas; y++) {
      for (let x = 0; x < m.cols; x++) {
        const c = m.celdas[y][x];
        const cx = x * TILE, cy = y * TILE;
        if (c.hornacina)      continue;               // se pinta aparte, entera
        else if (c.revelado)  dibujarSuelo(cx, cy, c, x, y);
        else                  dibujarTapada(cx, cy, x, y, t);
      }
    }

    // --- Hornacina del jefe (pieza entera) y sus entradas ---
    if (m.jefePos) dibujarHornacina(m, t);
    if (m.jefeEntradas) dibujarEntradasJefe(m, t);

    // --- Capa 2: contenido ---
    for (let y = 0; y < m.filas; y++) {
      for (let x = 0; x < m.cols; x++) {
        const c = m.celdas[y][x];
        if (!c.revelado) continue;
        dibujarContenido(c, x * TILE, y * TILE, x, y, estado.jugador, t);
      }
    }

    // --- Placa del jefe ---
    if (m.jefePos && !m.jefeVencido) dibujarPlacaJefe(m, t);

    // --- Capa 3: jugador ---
    dibujarJugador(estado.pos, estado.jugador, t);

    // --- Capa 4: interacción ---
    for (const v of Mazmorra.vecinos8(estado.pos.x, estado.pos.y)) {
      const c = Mazmorra.celda(m, v.x, v.y);
      if (!c || c.suelo === Mazmorra.MURO) continue;
      if (c.revelado && c.contenido) continue;
      const pulso = 0.09 + 0.09 * Math.sin(t * 0.004);
      marco(v.x * TILE, v.y * TILE, 'rgba(160,225,255,' + pulso.toFixed(3) + ')', 2);
    }

    if (estado.ruta && estado.ruta.length) {
      for (const p of estado.ruta) {
        ctx.fillStyle = 'rgba(255,225,150,0.40)';
        ctx.fillRect(p.x * TILE + TILE / 2 - 3, p.y * TILE + TILE / 2 - 3, 6, 6);
      }
    }

    if (estado.hover) {
      const c = Mazmorra.celda(m, estado.hover.x, estado.hover.y);
      if (c) {
        let color = 'rgba(255,255,255,0.28)';
        if (estado.hoverAccion === 'atacar')       color = 'rgba(230,70,60,0.90)';
        else if (estado.hoverAccion === 'destapar') color = 'rgba(255,225,150,0.85)';
        else if (estado.hoverAccion === 'mover')    color = 'rgba(120,220,255,0.75)';
        else if (estado.hoverAccion === 'hechizo')  color = 'rgba(190,120,255,0.95)';
        marco(estado.hover.x * TILE, estado.hover.y * TILE, color, 3);
      }
    }

    dibujarEfectos(dt);
    ctx.restore();
  }

  function marco(cx, cy, color, grosor) {
    ctx.strokeStyle = color;
    ctx.lineWidth = grosor || 3;
    ctx.strokeRect(cx + 3, cy + 3, TILE - HUECO - 3, TILE - HUECO - 3);
  }

  /* Marca las casillas desde las que se puede atacar al jefe.

     El arco le tapa tres lados, así que sin señalarlas hay que ir
     probando. Se pintan SIEMPRE, también sobre la niebla, porque dicen
     DÓNDE se entra, no QUÉ hay debajo: lo que esconda esa casilla
     (bicho, trampa o nada) se sigue descubriendo al pisarla. */
  function dibujarEntradasJefe(m, t) {
    const pulso = 0.5 + 0.5 * Math.sin(t * 0.0035);
    const jx = m.jefePos.x;

    for (const e of m.jefeEntradas) {
      const cx = e.x * TILE, cy = e.y * TILE;
      const haciaDerecha = jx > e.x;
      const bordeX = haciaDerecha ? cx + TILE - 7 : cx + 3;

      // Resplandor cálido sobre la casilla
      const g = ctx.createRadialGradient(cx + TILE / 2, cy + TILE / 2, 2,
                                         cx + TILE / 2, cy + TILE / 2, TILE * 0.75);
      g.addColorStop(0, 'rgba(240,200,90,' + (0.10 + 0.10 * pulso).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(240,200,90,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx, cy, TILE, TILE);

      // Umbral: franja luminosa en el lado que da a la hornacina
      ctx.fillStyle = 'rgba(240,200,90,' + (0.45 + 0.35 * pulso).toFixed(3) + ')';
      ctx.fillRect(bordeX, cy + 5, 4, TILE - 10);
      ctx.fillStyle = 'rgba(255,240,190,' + (0.30 + 0.30 * pulso).toFixed(3) + ')';
      ctx.fillRect(bordeX + 1, cy + 7, 2, TILE - 14);

      // Marco discontinuo, para que se lea como "puerta"
      ctx.strokeStyle = 'rgba(240,200,90,' + (0.30 + 0.25 * pulso).toFixed(3) + ')';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.strokeRect(cx + 3, cy + 3, TILE - 6, TILE - 6);
      ctx.setLineDash([]);

      // Punta de flecha señalando la hornacina, con sombra para que se
      // lea igual sobre niebla que sobre suelo.
      const fx = haciaDerecha ? cx + TILE - 17 : cx + 17;
      const dir = haciaDerecha ? 1 : -1;
      const desp = Math.round(pulso * 4);
      const flecha = (dx, dy, color) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(fx + dir * desp + dx, cy + TILE / 2 - 10 + dy);
        ctx.lineTo(fx + dir * (desp + 10) + dx, cy + TILE / 2 + dy);
        ctx.lineTo(fx + dir * desp + dx, cy + TILE / 2 + 10 + dy);
        ctx.closePath();
        ctx.fill();
      };
      flecha(0, 2, 'rgba(0,0,0,0.55)');
      flecha(0, 0, 'rgba(255,240,190,' + (0.70 + 0.30 * pulso).toFixed(3) + ')');
    }

    /* Rótulo ENCIMA de la columna de entradas. En una sola casilla no
       cabe (48 px dan para 5 letras), así que se centra sobre la columna
       y puede sobresalir a los lados. Arriba, además, no choca con el
       cartel de "JEFE FINAL", que va debajo de la hornacina. */
    const arriba = m.jefeEntradas.reduce((a, b) => (b.y < a.y ? b : a), m.jefeEntradas[0]);
    if (arriba) {
      const etiqueta = 'ENTRADA';
      ctx.font = '7px ' + FUENTE;
      const w = Math.ceil(ctx.measureText(etiqueta).width) + 14;
      const h = 15;
      let x = arriba.x * TILE + (TILE - w) / 2;
      x = Math.max(2, Math.min(x, canvas.width - w - 3));
      const y = Math.max(3, arriba.y * TILE - h - 3);
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
      ctx.fillStyle = '#4a3a14';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(240,200,90,' + (0.55 + 0.40 * pulso).toFixed(2) + ')';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
      texto(etiqueta, x + w / 2, y + h / 2 + 1, 7, '#ffe6a0', 'center', 3);
    }
  }

  /* Cartel rojo "JEFE FINAL" bajo la hornacina. */
  function dibujarPlacaJefe(m, t) {
    // El ancho sale del texto medido: si se calcula "a ojo", el rótulo
    // se recorta en cuanto cambia la fuente o el tamaño de casilla.
    const etiqueta = 'JEFE FINAL';
    ctx.font = '7px ' + FUENTE;
    const w = Math.ceil(ctx.measureText(etiqueta).width) + 18;
    const h = 17;
    const a = m.jefeArea || { x: m.jefePos.x, y: m.jefePos.y - 1, ancho: 1, alto: 3 };
    let x = a.x * TILE + (a.ancho * TILE - w) / 2;
    x = Math.max(2, Math.min(x, canvas.width - w - 3));
    let y = (a.y + a.alto) * TILE - 6;
    y = Math.min(y, canvas.height - h - 4);

    const pulso = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.003));
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#7a1f1f';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(240,140,120,' + pulso.toFixed(2) + ')';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    texto(etiqueta, x + w / 2, y + h / 2 + 1, 7, '#ffd9d0', 'center', 3);
  }

  return {
    TILE, iniciar, ajustarTamano, dibujar, casillaDesdeEvento,
    seguir, recentrar, soltarCamara, filaEnPantalla,
    aviso, destello, sacudir, colorNivel
  };
})();
