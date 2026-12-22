/* =============================================================
   JUGADOR — Estado, estadísticas derivadas y progresión
   -------------------------------------------------------------
   Ninguna estadística se guarda "cocinada": todo se recalcula a
   partir de nivel + equipo + pasivas. Así nunca se desincronizan
   los números que ve el jugador con los que usa el combate.
   ============================================================= */

const Jugador = (() => {
  'use strict';

  function crear(claseId) {
    const def = Datos.CLASES[claseId];
    const j = {
      clase: claseId,
      def: def,
      nivel: 1,
      xp: 0,
      pv: 0,
      recurso: 0,
      equipo: { arma: null, armadura: null, amuleto: null },
      pociones: { vida: 1, recurso: 1 },
      pasivas: [],
      mejoras: {},               // mejoras acumulables de jefe (ver Datos.MEJORAS)
      oro: 0,
      // --- Contadores deterministas de combate ---
      golpesDados: 0,          // para "Filo Certero" (cada 3.º es crítico)
      // Restos fraccionarios de la regeneración por casilla. Sin esto,
      // redondear hacia arriba a nivel bajo dobla la curación real.
      restoPV: 0,
      restoRecurso: 0,
      escudoArcano: false,     // absorbe el próximo golpe
      ultimaVoluntadLista: true,
      // --- Estadísticas de la partida ---
      monstruosMatados: 0,
      jefesMatados: 0,
      casillasExploradas: 0,
      pasos: 0
    };
    j.pv = pvMax(j);
    j.recurso = recursoMax(j);
    return j;
  }

  function tienePasiva(j, id) {
    return j.pasivas.indexOf(id) !== -1;
  }

  // Cuántas veces se ha elegido una mejora acumulable.
  function nivelMejora(j, id) {
    return (j.mejoras && j.mejoras[id]) || 0;
  }

  // Suma un bono concreto de las tres piezas de equipo.
  function bonoEquipo(j, campo) {
    let total = 0;
    for (const k in j.equipo) {
      const o = j.equipo[k];
      if (o) total += (o[campo] || 0);
    }
    return total;
  }

  function pvMax(j) {
    const d = j.def;
    let v = d.pvBase + d.pvNivel * (j.nivel - 1) + bonoEquipo(j, 'pvMax');
    if (tienePasiva(j, 'vitalidad')) v *= 1.20;
    if (tienePasiva(j, 'coloso'))    v *= 1.10;
    v *= Math.pow(1.12, nivelMejora(j, 'm_pv'));
    return Math.round(v);
  }

  function recursoMax(j) {
    const d = j.def;
    let v = d.enBase + d.enNivel * (j.nivel - 1) + bonoEquipo(j, 'recursoMax');
    if (tienePasiva(j, 'erudito')) v *= 1.30;
    return Math.round(v);
  }

  function dano(j) {
    const d = j.def;
    let v = d.danoBase + d.danoNivel * (j.nivel - 1) + bonoEquipo(j, 'dano');
    if (tienePasiva(j, 'coloso')) v *= 1.15;
    v *= Math.pow(1.12, nivelMejora(j, 'm_dano'));
    return Math.max(1, Math.round(v));
  }

  function armadura(j) {
    const d = j.def;
    let v = d.armaduraBase + Math.floor(d.armaduraNivel * (j.nivel - 1)) + bonoEquipo(j, 'armadura');
    if (tienePasiva(j, 'piel_piedra')) v += 4;
    v += 3 * nivelMejora(j, 'm_arm');
    return Math.max(0, Math.round(v));
  }

  /* Curación por pisar una casilla NUEVA, en valor EXACTO (con decimales).
     Es la estadística más sensible del juego: si sube, el jugador va
     siempre a tope y la partida se queda sin decisiones. */
  function regenPVExacto(j) {
    let v = pvMax(j) * j.def.regenPV;
    if (tienePasiva(j, 'explorador')) v *= 1.60;
    v *= Math.pow(1.15, nivelMejora(j, 'm_regen'));
    return v;
  }

  function regenRecursoExacto(j) {
    let v = recursoMax(j) * j.def.regenEn;
    if (tienePasiva(j, 'erudito')) v *= 2;
    return v;
  }

  /* Aplica la regeneración de UNA casilla nueva arrastrando los decimales.
     Redondear cada casilla por separado (y encima hacia arriba) hacía que
     a nivel 1 cada casilla curase el 2,4% en vez del 0,8% previsto. */
  function regenerarPorCasilla(j) {
    j.restoPV += regenPVExacto(j);
    j.restoRecurso += regenRecursoExacto(j);
    const pv = Math.floor(j.restoPV);
    const rec = Math.floor(j.restoRecurso);
    j.restoPV -= pv;
    j.restoRecurso -= rec;
    return { pv: pv > 0 ? curar(j, pv) : 0, recurso: rec > 0 ? restaurar(j, rec) : 0 };
  }

  // ¿El siguiente golpe será crítico? (solo con Filo Certero)
  function proximoEsCritico(j) {
    return tienePasiva(j, 'filo_certero') && (j.golpesDados % 3) === 2;
  }

  /* El coste viene en fracción del recurso máximo (ver Datos.HECHIZOS). */
  function costeHechizo(j, h) {
    return Math.max(1, Math.round(recursoMax(j) * h.coste));
  }

  function hechizos(j) {
    return Datos.HECHIZOS[j.clase].filter(h => h.nivel <= j.nivel);
  }

  function hechizosBloqueados(j) {
    return Datos.HECHIZOS[j.clase].filter(h => h.nivel > j.nivel);
  }

  /* --- Progresión ------------------------------------------------- */

  // Devuelve cuántos niveles ha subido (0 si ninguno).
  function ganarXP(j, cantidad) {
    if (tienePasiva(j, 'cazador')) cantidad = Math.round(cantidad * 1.35);
    j.xp += cantidad;
    let subidas = 0;
    while (j.xp >= Datos.xpNecesaria(j.nivel)) {
      j.xp -= Datos.xpNecesaria(j.nivel);
      j.nivel++;
      subidas++;
    }
    /* Subir de nivel cura un 35%, NO del todo. Con curación completa
       el jugador acaba cada piso siempre a tope y no hay que gestionar
       nada: son 4-5 curaciones gratis por piso que se comen toda la
       tensión. Un 35% sigue premiando rematar al bicho justo cuando
       estás al límite, que es la jugada bonita. Un 20%: lo justo para
       premiar el temple, no para sacarte del apuro. */
    if (subidas > 0) {
      curar(j, Math.round(pvMax(j) * 0.20 * subidas));
      restaurar(j, Math.round(recursoMax(j) * 0.20 * subidas));
    }
    return subidas;
  }

  function curar(j, cantidad) {
    const antes = j.pv;
    j.pv = Math.min(pvMax(j), j.pv + cantidad);
    return j.pv - antes;
  }

  function restaurar(j, cantidad) {
    const antes = j.recurso;
    j.recurso = Math.min(recursoMax(j), j.recurso + cantidad);
    return j.recurso - antes;
  }

  /* Equipa el objeto si mejora al actual. Devuelve un informe para
     que la interfaz pueda contarlo bien en el registro. */
  function equipar(j, obj) {
    const ranura = obj.tipo; // 'arma' | 'armadura' | 'amuleto'
    const actual = j.equipo[ranura];
    const mejora = Objetos.poder(obj) > Objetos.poder(actual);
    if (!mejora) return { equipado: false, anterior: actual };

    // Al cambiar de armadura/amuleto puede bajar el PV máximo:
    // conservamos la proporción de vida para no regalar ni robar salud.
    const proporcion = j.pv / pvMax(j);
    const proporcionRec = j.recurso / recursoMax(j);
    j.equipo[ranura] = obj;
    j.pv = Math.max(1, Math.round(pvMax(j) * proporcion));
    j.recurso = Math.round(recursoMax(j) * proporcionRec);
    return { equipado: true, anterior: actual };
  }

  /* Acepta tanto pasivas únicas como mejoras acumulables ('m_...'). */
  function anadirPasiva(j, id) {
    const esMejora = id.indexOf('m_') === 0;
    if (!esMejora && tienePasiva(j, id)) return false;
    const proporcion = j.pv / pvMax(j);
    const proporcionRec = j.recurso / recursoMax(j);
    if (esMejora) j.mejoras[id] = nivelMejora(j, id) + 1;
    else j.pasivas.push(id);
    // Las pasivas que suben máximos no deben "curar" gratis.
    j.pv = Math.max(1, Math.round(pvMax(j) * proporcion));
    j.recurso = Math.round(recursoMax(j) * proporcionRec);
    return true;
  }

  // Puntuación final de la partida.
  function puntuacion(j, pisoAlcanzado, casillasAhorradas) {
    return (pisoAlcanzado - 1) * 1000
         + j.nivel * 120
         + j.monstruosMatados * 15
         + j.oro
         + casillasAhorradas * 12;
  }

  return {
    crear, tienePasiva, pvMax, recursoMax, dano, armadura,
    regenPVExacto, regenRecursoExacto, regenerarPorCasilla, proximoEsCritico,
    hechizos, hechizosBloqueados, costeHechizo,
    ganarXP, curar, restaurar, equipar, anadirPasiva, puntuacion, bonoEquipo, nivelMejora
  };
})();
