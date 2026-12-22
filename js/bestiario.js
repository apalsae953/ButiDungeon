/* =============================================================
   BESTIARIO — Registro de todo lo que el jugador ha descubierto
   -------------------------------------------------------------
   Se guarda en el navegador y NO se borra al morir: es la
   colección de la cuenta, no de la partida. Cada bicho apunta
   cuántas veces lo has visto, cuántas lo has matado, cuántas te
   ha matado a ti y el nivel más alto al que te lo has cruzado.

   Los que aún no has visto salen como silueta negra con "???",
   para que se note lo que te queda por encontrar.
   ============================================================= */

const Bestiario = (() => {
  'use strict';

  const CLAVE = 'butidungeon_bestiario_v1';
  let datos = null;

  function cargar() {
    if (datos) return datos;
    try {
      datos = JSON.parse(localStorage.getItem(CLAVE)) || {};
    } catch (e) {
      datos = {};           // modo privado o almacenamiento bloqueado
    }
    return datos;
  }

  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(cargar())); } catch (e) { /* da igual */ }
  }

  function entrada(id) {
    const d = cargar();
    if (!d[id]) d[id] = { vistos: 0, matados: 0, muertes: 0, nivelMax: 0, pisoMin: 0 };
    return d[id];
  }

  /* --- Registro de sucesos ------------------------------------- */

  function registrarVisto(mo, piso) {
    if (!mo || !mo.def) return;
    const e = entrada(mo.def.id);
    e.vistos++;
    e.nivelMax = Math.max(e.nivelMax, mo.nivel || 0);
    if (!e.pisoMin || piso < e.pisoMin) e.pisoMin = piso;
    guardar();
  }

  function registrarMuerte(mo) {          // lo has matado tú
    if (!mo || !mo.def) return;
    entrada(mo.def.id).matados++;
    guardar();
  }

  function registrarAsesino(mo) {         // te ha matado a ti
    if (!mo || !mo.def) return;
    entrada(mo.def.id).muertes++;
    guardar();
  }

  function descubierto(id) {
    const d = cargar();
    return !!(d[id] && d[id].vistos > 0);
  }

  function obtener(id) {
    return cargar()[id] || null;
  }

  /* --- Consultas para la interfaz ------------------------------ */

  // Todas las fichas, jefes al final, con lo que sabemos de cada una.
  function fichas() {
    const lista = [];
    Datos.MONSTRUOS.forEach(def => {
      lista.push({ def: def, esJefe: false, piso: def.pisoMin, datos: obtener(def.id) });
    });
    Datos.JEFES.forEach((def, i) => {
      lista.push({ def: def, esJefe: true, piso: i + 1, cueva: def.cueva, datos: obtener(def.id) });
    });
    return lista;
  }

  function progreso() {
    const f = fichas();
    return { hallados: f.filter(x => x.datos && x.datos.vistos > 0).length, total: f.length };
  }

  function reiniciar() {
    datos = {};
    guardar();
  }

  return {
    registrarVisto, registrarMuerte, registrarAsesino,
    descubierto, obtener, fichas, progreso, reiniciar
  };
})();
