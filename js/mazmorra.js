/* =============================================================
   MAZMORRA — Generación procedural del piso
   -------------------------------------------------------------
   El piso es una REJILLA COMPLETA, como un buscaminas: no hay
   muros ni pasillos. Todas las casillas se pueden pisar y todas
   empiezan tapadas por la niebla.

   Solo se descubre la casilla que pisas. Al intentar entrar en
   una casilla tapada:
     · si está vacía o tiene botín  -> entras y te curas
     · si hay un monstruo           -> aparece y NO entras
   Descubrir un monstruo te bloquea el paso: ese es el momento de
   tensión del juego.

   El jefe vive en una hornacina del borde derecho, visible desde
   el primer segundo para que puedas planificar la ruta.
   ============================================================= */

const Mazmorra = (() => {
  'use strict';

  const MURO = 0;    // solo se usa para el arco de la hornacina del jefe
  const SUELO = 1;

  /* --------------------------------------------------------------
     Fábrica de monstruos
     -------------------------------------------------------------- */
  /* Un monstruo tapado no tiene nivel todavía: guarda un DESPLAZAMIENTO
     (-1 a +3) y no se concreta hasta que lo descubres, contra tu nivel
     de ESE momento.

     Es la corrección más importante del equilibrio: si el nivel se fija
     al generar el piso, en cuanto subes dos niveles el resto del piso
     son muertes gratis, vas siempre a vida llena y no hay que decidir
     nada. Así, cada bicho que destapas es siempre una amenaza real. */
  function crearMonstruoLatente(def, desplazamiento) {
    // El TIPO se fija aquí para que la semilla siga determinando el mapa;
    // lo único que se decide al descubrirlo es el NIVEL.
    return { tipo: 'monstruo', latente: true, def: def, desplazamiento: desplazamiento };
  }

  function crearMonstruo(def, nivel, piso, esJefe) {
    const pv = Datos.pvMonstruo(nivel, def.mulPV, piso);
    const dano = Datos.danoMonstruo(nivel, def.mulDano);
    return {
      tipo: esJefe ? 'jefe' : 'monstruo',
      def: def,
      nombre: def.nombre,
      sprite: def.sprite,
      nivel: nivel,
      // Guardamos las cifras base: la Vigilia las multiplica después.
      pvBase: pv,
      danoBase: dano,
      pvMax: pv,
      pv: pv,
      dano: dano,
      vigilia: 1,
      rasgos: def.rasgos.slice(),
      esJefe: !!esJefe,
      debilitado: 0,
      intercambios: 0
    };
  }

  /* --------------------------------------------------------------
     VIGILIA — cuanto más destapas, más fuerte está lo que queda
     -------------------------------------------------------------- */
  function multVigilia(m) {
    return Datos.multVigilia(m.reveladas, m.totalSuelo);
  }

  /* Al descubrir un monstruo se decide QUÉ es: nivel según el tuyo
     actual y estadísticas multiplicadas por la Vigilia. A partir de
     ahí queda congelado. */
  function despertar(m, celda, nivelJugador) {
    const mo = celda.contenido;
    if (!mo || mo.tipo !== 'monstruo') return mo;
    if (!mo.latente) return mo;   // ya estaba concretado

    const nivel = Math.max(1, nivelJugador + mo.desplazamiento);
    const real = crearMonstruo(mo.def, nivel, m.piso, false);

    // La Vigilia solo engorda la vida: el daño ya está fijado por el nivel.
    const mult = multVigilia(m);
    real.vigilia = mult;
    real.pvMax = Math.max(1, Math.round(real.pvBase * mult));
    real.pv = real.pvMax;
    celda.contenido = real;
    return real;
  }

  /* El jefe se ve desde el principio, así que se recalcula EN VIVO:
     ves crecer sus números conforme saqueas el piso. Esa es la
     tensión: cada casilla extra te lo pone más difícil. */
  function actualizarJefe(m) {
    if (!m.jefePos) return;
    const jefe = m.celdas[m.jefePos.y][m.jefePos.x].contenido;
    if (!jefe || jefe.tipo !== 'jefe') return;
    const mult = multVigilia(m);
    const proporcion = jefe.pvMax > 0 ? jefe.pv / jefe.pvMax : 1;
    jefe.vigilia = mult;
    jefe.pvMax = Math.max(1, Math.round(jefe.pvBase * mult));
    jefe.pv = Math.max(1, Math.round(jefe.pvMax * proporcion));
  }

  // Cuenta una casilla recién destapada por el jugador.
  function contarRevelada(m) {
    m.reveladas++;
    actualizarJefe(m);
  }

  /* --------------------------------------------------------------
     Generación
     -------------------------------------------------------------- */
  function generar(piso, clase, nivelJugador, azar) {
    const cols  = Math.min(19, 15 + Math.floor((piso - 1) / 2));
    const filas = Math.min(13, 11 + Math.floor((piso - 1) / 3));

    const m = {
      cols: cols,
      filas: filas,
      piso: piso,
      celdas: [],
      inicio: { x: 0, y: 0 },
      jefePos: null,
      totalSuelo: 0,
      reveladas: 0,        // casillas destapadas por el jugador -> Vigilia
      jefeVencido: false
    };

    for (let y = 0; y < filas; y++) {
      const fila = [];
      for (let x = 0; x < cols; x++) {
        fila.push({
          suelo: SUELO,
          revelado: false,   // ¿la has descubierto?
          pisada: false,     // ¿has estado encima? -> solo esto cura
          contenido: null,
          variante: azar.entero(0, 7),
          hornacina: false   // decorado del arco del jefe
        });
      }
      m.celdas.push(fila);
    }

    /* --- Hornacina del jefe, pegada al borde derecho ---
       Ocupa DOS columnas por TRES filas para que el sprite del jefe se
       vea grande de verdad. El jefe se sienta en la columna izquierda
       del hueco (la de dentro es decorado), así que se le puede atacar
       desde la izquierda y desde las dos diagonales. */
    const ay = Math.floor(filas / 2);
    m.jefePos = { x: cols - 2, y: ay };
    m.jefeArea = { x: cols - 2, y: ay - 1, ancho: 2, alto: 3 };
    marcarArco(m, cols - 1, ay - 1);
    marcarArco(m, cols - 1, ay);
    marcarArco(m, cols - 1, ay + 1);
    marcarArco(m, cols - 2, ay - 1);
    marcarArco(m, cols - 2, ay + 1);
    m.celdas[ay][cols - 2].hornacina = true;

    /* Casillas desde las que se puede atacar al jefe. Se marcan en el
       mapa para que se vea de un vistazo por dónde se entra: el arco
       tapa tres de sus lados y sin señalarlo hay que deducirlo. */
    m.jefeEntradas = vecinos8(m.jefePos.x, m.jefePos.y)
      .filter(v => {
        const c = celda(m, v.x, v.y);
        return c && c.suelo === SUELO;
      });

    // --- Punto de entrada: tercio izquierdo ---
    m.inicio = { x: azar.entero(0, 1), y: azar.entero(1, filas - 2) };

    poblar(m, piso, clase, nivelJugador, azar);

    for (let y = 0; y < filas; y++)
      for (let x = 0; x < cols; x++)
        if (m.celdas[y][x].suelo === SUELO) m.totalSuelo++;

    // La casilla de entrada ya está descubierta y pisada.
    const ini = m.celdas[m.inicio.y][m.inicio.x];
    ini.revelado = true;
    ini.pisada = true;
    m.reveladas = 1;
    actualizarJefe(m);

    return m;
  }

  function marcarArco(m, x, y) {
    const c = celda(m, x, y);
    if (!c) return;
    c.suelo = MURO;
    c.hornacina = true;
    c.revelado = true;   // el arco se ve desde el principio
  }

  /* --------------------------------------------------------------
     Poblado del piso
     -------------------------------------------------------------- */
  function poblar(m, piso, clase, nivelJugador, azar) {
    // --- Jefe ---
    const defJefe = Datos.JEFES[(piso - 1) % Datos.JEFES.length];
    const vuelta = Math.floor((piso - 1) / Datos.JEFES.length);
    const nivelJefe = Math.max(3, nivelJugador + 5 + Math.floor(piso / 2) + vuelta);
    const jefe = crearMonstruo(defJefe, nivelJefe, piso, true);
    m.celdas[m.jefePos.y][m.jefePos.x].contenido = jefe;
    m.celdas[m.jefePos.y][m.jefePos.x].revelado = true;   // siempre a la vista

    // --- Casillas candidatas ---
    const libres = [];
    for (let y = 0; y < m.filas; y++) {
      for (let x = 0; x < m.cols; x++) {
        const c = m.celdas[y][x];
        if (c.suelo !== SUELO || c.contenido) continue;
        const dRey = Math.max(Math.abs(x - m.inicio.x), Math.abs(y - m.inicio.y));
        if (dRey === 0) continue;
        libres.push({ x: x, y: y, dRey: dRey, dist: Math.abs(x - m.inicio.x) + Math.abs(y - m.inicio.y) });
      }
    }
    azar.barajar(libres);

    // Monstruos de este piso: los que ya tocan + los secuaces del jefe.
    const catalogo = Datos.catalogoPiso(piso, defJefe);
    const disponibles = libres.length;

    const nMonstruos   = Math.max(12, Math.min(42, Math.round(disponibles * 0.22)));
    const nTrampas     = Math.max(3, Math.round(disponibles * 0.055));
    const nCristalVida = Math.max(3, Math.round(disponibles * 0.026));
    const nCristalMana = Math.max(2, Math.round(disponibles * 0.022));
    const nEquipo      = 4;
    const nPociones    = 2;
    const nCofres      = 1 + (piso % 2 === 0 ? 1 : 0);
    const nPergaminos  = 1;

    let i = 0;
    const siguiente = (distMin) => {
      while (i < libres.length) {
        const p = libres[i++];
        if (!distMin || p.dRey >= distMin) return p;
      }
      return null;
    };

    for (let k = 0; k < nMonstruos; k++) {
      // Nunca pegados a la entrada: hay que poder dar los primeros pasos.
      const p = siguiente(2); if (!p) break;
      const lejania = p.dist / (m.cols + m.filas);
      // Cuanto más lejos de la entrada, más peligroso.
      m.celdas[p.y][p.x].contenido =
        crearMonstruoLatente(azar.elegirPeso(catalogo), desplazamientoNivel(azar, lejania));
    }

    const soltar = (n, hacer) => {
      for (let k = 0; k < n; k++) {
        const p = siguiente(); if (!p) return;
        m.celdas[p.y][p.x].contenido = hacer();
      }
    };

    // Las trampas van lejos de la entrada: los primeros pasos no matan.
    for (let k = 0; k < nTrampas; k++) {
      const p = siguiente(2); if (!p) break;
      const def = azar.elegirPeso(Datos.TRAMPAS);
      m.celdas[p.y][p.x].contenido = { tipo: 'trampa', def: def, sprite: def.sprite };
    }
    soltar(nCristalVida, () => ({ tipo: 'cristal_vida', sprite: 'cristal_vida', valor: 0.25 }));
    soltar(nCristalMana, () => ({ tipo: 'cristal_mana', sprite: 'cristal_mana', valor: 0.40 }));
    soltar(nEquipo, () => {
      const obj = Objetos.generarEquipo(piso, clase, azar);
      return { tipo: 'objeto', sprite: obj.sprite, objeto: obj };
    });
    soltar(nPociones, () => {
      const esVida = azar.suerte(0.6);
      return { tipo: 'pocion', sprite: esVida ? 'pocion_vida' : 'pocion_mana', clase: esVida ? 'vida' : 'recurso' };
    });
    soltar(nCofres, () => ({ tipo: 'cofre', sprite: 'cofre' }));
    soltar(nPergaminos, () => ({ tipo: 'pergamino', sprite: 'pergamino' }));

    garantizarEspacioLibre(m);
  }

  // Reparto de niveles alrededor del nivel del jugador.
  function desplazamientoNivel(azar, lejania) {
    const r = azar.siguiente() + lejania * 0.35;   // el fondo del piso es más peligroso
    if (r < 0.16) return -1;
    if (r < 0.46) return 0;
    if (r < 0.76) return 1;
    if (r < 0.93) return 2;
    return 3;
  }

  /* Zona a la que se llega SIN pelear. Con rejilla abierta y movimiento
     en 8 direcciones es rarísimo quedarse encerrado, pero un corro de
     monstruos alrededor de la entrada aún podría conseguirlo. */
  function regionSinPelear(m) {
    const vistos = new Set();
    const k = (x, y) => y * m.cols + x;
    const cola = [m.inicio];
    vistos.add(k(m.inicio.x, m.inicio.y));
    while (cola.length) {
      const a = cola.shift();
      for (const v of vecinos8(a.x, a.y)) {
        const c = celda(m, v.x, v.y);
        if (!c || c.suelo !== SUELO) continue;
        const kk = k(v.x, v.y);
        if (vistos.has(kk) || bloqueada(m, v.x, v.y)) continue;
        vistos.add(kk);
        cola.push(v);
      }
    }
    return vistos;
  }

  function garantizarEspacioLibre(m) {
    let suelo = 0;
    for (let y = 0; y < m.filas; y++)
      for (let x = 0; x < m.cols; x++)
        if (m.celdas[y][x].suelo === SUELO) suelo++;
    const minimo = Math.round(suelo * 0.55);

    for (let intento = 0; intento < 30; intento++) {
      const region = regionSinPelear(m);
      if (region.size >= minimo) return;

      const tapones = [];
      for (const kk of region) {
        const x = kk % m.cols, y = Math.floor(kk / m.cols);
        for (const v of vecinos8(x, y)) {
          const c = celda(m, v.x, v.y);
          if (c && c.contenido && c.contenido.tipo === 'monstruo') tapones.push(c);
        }
      }
      if (!tapones.length) return;

      let mejor = null, mejorTam = -1;
      for (const t of tapones) {
        const guardado = t.contenido;
        t.contenido = null;
        const tam = regionSinPelear(m).size;
        t.contenido = guardado;
        if (tam > mejorTam) { mejorTam = tam; mejor = t; }
      }
      if (!mejor || mejorTam <= region.size) return;
      mejor.contenido = null;
    }
  }

  /* --------------------------------------------------------------
     Consultas y utilidades
     -------------------------------------------------------------- */
  function dentro(m, x, y) {
    return x >= 0 && y >= 0 && x < m.cols && y < m.filas;
  }

  function celda(m, x, y) {
    return dentro(m, x, y) ? m.celdas[y][x] : null;
  }

  // ¿Hay algo que impida entrar? Los monstruos DESCUBIERTOS bloquean.
  function bloqueada(m, x, y) {
    const c = celda(m, x, y);
    if (!c || c.suelo === MURO) return true;
    return !!(c.contenido && (c.contenido.tipo === 'monstruo' || c.contenido.tipo === 'jefe'));
  }

  // Movimiento y vecindad SIEMPRE en 8 direcciones.
  function vecinos8(x, y) {
    const v = [];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        if (dx || dy) v.push({ x: x + dx, y: y + dy });
    return v;
  }

  // Distancia de rey: 1 = adyacente, diagonales incluidas.
  function distancia(a, b) {
    return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  }

  function esAdyacente(a, b) {
    return distancia(a, b) === 1;
  }

  /* Camino más corto por casillas YA descubiertas y libres.
     Se usa para el auto-desplazamiento al hacer clic lejos. */
  function buscarCamino(m, desde, hasta) {
    if (desde.x === hasta.x && desde.y === hasta.y) return [];
    const clave = p => p.y * m.cols + p.x;
    const previo = new Map();
    const visto = new Set([clave(desde)]);
    const cola = [desde];

    while (cola.length) {
      const actual = cola.shift();
      for (const v of vecinos8(actual.x, actual.y)) {
        const k = clave(v);
        if (visto.has(k)) continue;
        const c = celda(m, v.x, v.y);
        if (!c || !c.revelado || bloqueada(m, v.x, v.y)) continue;
        visto.add(k);
        previo.set(k, actual);
        if (v.x === hasta.x && v.y === hasta.y) {
          const ruta = [];
          let p = v;
          while (p && !(p.x === desde.x && p.y === desde.y)) {
            ruta.unshift(p);
            p = previo.get(clave(p));
          }
          return ruta;
        }
        cola.push(v);
      }
    }
    return null;
  }

  function casillasSinExplorar(m) {
    let n = 0;
    for (let y = 0; y < m.filas; y++)
      for (let x = 0; x < m.cols; x++)
        if (m.celdas[y][x].suelo === SUELO && !m.celdas[y][x].pisada) n++;
    return n;
  }

  return {
    MURO, SUELO, generar, crearMonstruo, dentro, celda, bloqueada,
    multVigilia, despertar, actualizarJefe, contarRevelada, crearMonstruoLatente,
    vecinos8, distancia, esAdyacente, buscarCamino, casillasSinExplorar,
    regionSinPelear
  };
})();
