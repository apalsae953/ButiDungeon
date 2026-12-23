/* =============================================================
   JUEGO — Máquina de estados y bucle de partida
   -------------------------------------------------------------
   Reglas centrales:
   · Pisar una casilla NUEVA te cura PV y recurso. La niebla es un
     recurso finito: si la gastas toda antes del jefe, estás muerto.
   · Los monstruos NO te obligan a pelear, pero BLOQUEAN su casilla.
   · Un clic sobre un monstruo = un intercambio. Puedes irte cuando
     quieras y volver luego.
   · Subir de nivel restaura vida y recurso al máximo.
   ============================================================= */

const Juego = (() => {
  'use strict';

  const CLAVE_RECORD = 'butidungeon_record_v1';

  const estado = {
    fase: 'menu',            // menu | jugando | modal | muerto
    jugador: null,
    mazmorra: null,
    pos: { x: 0, y: 0 },
    piso: 1,
    azar: null,
    semillaTexto: '',
    hover: null,
    hoverAccion: null,
    ruta: [],
    hechizoActivo: null,
    animando: false,
    casillasAhorradas: 0,
    tiempoInicio: 0,
    confirmarMuerte: null    // {x, y, hasta} para el doble clic de seguridad
  };

  let temporizadorRuta = null;

  /* ==============================================================
     ARRANQUE
     ============================================================== */
  function iniciarPartida(claseId, semillaTexto) {
    estado.semillaTexto = (semillaTexto || Azar.semillaAleatoria()).toUpperCase();
    estado.azar = new Azar(Azar.semillaDesdeTexto(estado.semillaTexto));
    estado.jugador = Jugador.crear(claseId);
    estado.piso = 1;
    estado.casillasAhorradas = 0;
    estado.tiempoInicio = Date.now();
    estado.fase = 'jugando';
    UI.limpiarRegistro();
    UI.registrar('Desciendes al piso 1. Semilla: ' + estado.semillaTexto, 'sistema');
    UI.registrar('Pisa casillas NUEVAS para curarte. La niebla se acaba.', 'aviso');
    generarPiso(estado.piso);
    UI.mostrarPantalla('juego');
    UI.refrescar(estado);
  }

  function generarPiso(piso) {
    const j = estado.jugador;
    estado.mazmorra = Mazmorra.generar(piso, j.clase, j.nivel, estado.azar);
    estado.pos = { x: estado.mazmorra.inicio.x, y: estado.mazmorra.inicio.y };
    estado.mazmorra.celdas[estado.pos.y][estado.pos.x].pisada = true;
    estado.hechizoActivo = null;
    estado.ruta = [];
    j.ultimaVoluntadLista = true;
    j.escudoArcano = false;

    // Alquimista: provisiones frescas en cada piso.
    if (Jugador.tienePasiva(j, 'alquimista')) {
      j.pociones.vida++;
      j.pociones.recurso++;
    }
    // El jefe se ve desde el primer segundo, así que ya cuenta como
    // descubierto para el bestiario.
    const cj = estado.mazmorra.celdas[estado.mazmorra.jefePos.y][estado.mazmorra.jefePos.x];
    if (cj && cj.contenido) Bestiario.registrarVisto(cj.contenido, piso);

    Render.ajustarTamano(estado.mazmorra);
  }

  /* ==============================================================
     ENTRADA DEL JUGADOR
     ============================================================== */
  function clicEnCasilla(x, y) {
    if (estado.fase !== 'jugando' || estado.animando) return;
    const m = estado.mazmorra;
    const c = Mazmorra.celda(m, x, y);
    if (!c) return;

    // 1) ¿Estamos apuntando con un hechizo?
    if (estado.hechizoActivo) {
      resolverObjetivoHechizo(x, y, c);
      return;
    }

    const adyacente = Mazmorra.esAdyacente(estado.pos, { x: x, y: y });

    // 2) Monstruo ya descubierto y al lado → un intercambio de golpes
    if (adyacente && c.revelado && c.contenido &&
        (c.contenido.tipo === 'monstruo' || c.contenido.tipo === 'jefe')) {
      atacar(x, y);
      return;
    }

    // 3) Casilla adyacente TAPADA → la destapas al intentar entrar
    if (adyacente && !c.revelado && c.suelo === Mazmorra.SUELO) {
      destapar(x, y);
      return;
    }

    // 4) Casilla adyacente ya descubierta y libre → un paso
    if (adyacente && !Mazmorra.bloqueada(m, x, y)) {
      darPaso(x, y);
      return;
    }

    // 5) Casilla lejana ya descubierta → auto-desplazamiento por lo conocido
    if (c.revelado && !Mazmorra.bloqueada(m, x, y)) {
      const ruta = Mazmorra.buscarCamino(m, estado.pos, { x: x, y: y });
      if (ruta && ruta.length) recorrer(ruta);
      else UI.registrar('No hay camino conocido hasta ahí.', 'aviso');
    }
  }

  /* Destapa una casilla vecina. Si sale un monstruo, NO entras: se
     queda ahí bloqueando y ya decides tú si peleas o lo rodeas.

     Cada casilla destapada sube la VIGILIA, que fortalece a todo lo
     que aún no has descubierto y al jefe. Explorar deja de ser gratis
     y aparece la decisión: ¿sigo saqueando o bajo ya? */
  function destapar(x, y) {
    const m = estado.mazmorra;
    const c = Mazmorra.celda(m, x, y);
    const antes = Mazmorra.multVigilia(m);
    c.revelado = true;
    Mazmorra.contarRevelada(m);
    const ahora = Mazmorra.multVigilia(m);
    if (Math.floor(ahora * 10) > Math.floor(antes * 10)) {
      UI.registrar('La mazmorra se despierta: enemigos por descubrir y jefe al x' + ahora.toFixed(1) + '.', 'aviso');
    }

    const cont = c.contenido;

    if (cont && (cont.tipo === 'monstruo' || cont.tipo === 'jefe')) {
      // El bicho se concreta AHORA, contra tu nivel actual.
      const mo = Mazmorra.despertar(m, c, estado.jugador.nivel);
      Bestiario.registrarVisto(mo, estado.piso);
      Render.aviso(x, y, '¡' + mo.nombre.toUpperCase() + '!', '#ff8b6b', 9);
      Render.destello(x, y, '#d94f45');
      UI.registrar('Descubres ' + mo.nombre + ' (Lv.' + mo.nivel + '). Te bloquea el paso.' +
                   (UI.esTactil() ? ' Tócalo para ver el combate.' : ''), 'aviso');
      UI.refrescar(estado);
      return;
    }

    if (cont && cont.tipo === 'trampa') {
      dispararTrampa(c, x, y);
      if (estado.fase === 'muerto') return;
      // La casilla queda gastada: la trampa sustituye a la curación.
      c.pisada = true;
      darPaso(x, y);
      return;
    }

    darPaso(x, y);
  }

  /* Trampas: el daño es exacto y queda escrito en el registro. Lo que
     no sabes es DÓNDE están, que es justo lo que hace que andar a
     ciegas por el piso tenga precio. */
  function dispararTrampa(c, x, y) {
    const j = estado.jugador;
    const m = estado.mazmorra;
    const def = c.def || c.contenido.def;
    c.contenido = null;
    Render.destello(x, y, '#e0653a');
    Render.sacudir(9);

    switch (def.id) {
      case 'puas': {
        const dano = Math.max(1, Math.round(Jugador.pvMax(j) * Datos.danoTrampa(estado.piso)));
        j.pv -= dano;
        Render.aviso(x, y, '-' + dano, '#ff4d4d', 12);
        UI.registrar('¡' + def.nombre + '! Pierdes ' + dano + ' HP.', 'mal');
        break;
      }
      case 'drenaje': {
        const perdido = Math.round(j.recurso * 0.60);
        j.recurso -= perdido;
        Render.aviso(x, y, '-' + perdido + ' ' + j.def.recurso, '#a56bd8', 11);
        UI.registrar('¡' + def.nombre + '! Se te escapan ' + perdido + ' de ' + j.def.recurso + '.', 'mal');
        break;
      }
      case 'alarma': {
        const salto = Math.max(6, Math.round(m.totalSuelo * 0.06));
        m.reveladas += salto;
        Mazmorra.actualizarJefe(m);
        Render.aviso(x, y, '¡ALARMA!', '#e8c25a', 12);
        UI.registrar('¡' + def.nombre + '! La Vigilia salta a x' +
                     Mazmorra.multVigilia(m).toFixed(2) + '. El jefe se ha hecho más fuerte.', 'mal');
        break;
      }
    }
    if (j.pv <= 0) { morir('Te ha matado una ' + def.nombre.toLowerCase() + '.'); return; }
    UI.refrescar(estado);
  }

  // Distancia de rey (las diagonales cuentan como 1).
  function distancia(a, b) {
    return Mazmorra.distancia(a, b);
  }

  // Recorre una ruta paso a paso, con animación.
  function recorrer(ruta) {
    estado.animando = true;
    estado.ruta = ruta.slice();
    let i = 0;
    clearInterval(temporizadorRuta);
    temporizadorRuta = setInterval(() => {
      if (i >= ruta.length || estado.fase !== 'jugando') {
        clearInterval(temporizadorRuta);
        estado.animando = false;
        estado.ruta = [];
        UI.refrescar(estado);
        return;
      }
      const p = ruta[i++];
      if (Mazmorra.bloqueada(estado.mazmorra, p.x, p.y)) {
        clearInterval(temporizadorRuta);
        estado.animando = false;
        estado.ruta = [];
        return;
      }
      darPaso(p.x, p.y);
      estado.ruta = ruta.slice(i);
    }, 65);
  }

  /* --------------------------------------------------------------
     Movimiento
     -------------------------------------------------------------- */
  function darPaso(x, y) {
    const m = estado.mazmorra;
    const j = estado.jugador;
    const c = Mazmorra.celda(m, x, y);
    if (!c || Mazmorra.bloqueada(m, x, y)) return;

    estado.pos = { x, y };
    j.pasos++;
    c.revelado = true;

    // --- Regeneración por casilla nueva: el motor del juego ---
    if (!c.pisada) {
      c.pisada = true;
      j.casillasExploradas++;
      const r = Jugador.regenerarPorCasilla(j);
      if (r.pv > 0) Render.aviso(x, y, '+' + r.pv, '#6fd46f', 9);
      if (r.recurso > 0 && r.pv <= 0) Render.aviso(x, y, '+' + r.recurso, '#74b4e8', 9);
    }

    // Los monstruos regeneradores aprovechan que te muevas.
    regenerarMonstruos();

    if (c.contenido) recoger(c, x, y);
    UI.refrescar(estado);
  }

  function regenerarMonstruos() {
    const m = estado.mazmorra;
    for (let y = 0; y < m.filas; y++) {
      for (let x = 0; x < m.cols; x++) {
        const cont = m.celdas[y][x].contenido;
        if (!cont || !cont.rasgos) continue;
        if (cont.rasgos.indexOf('regenerador') === -1) continue;
        if (cont.pv <= 0 || cont.pv >= cont.pvMax) continue;
        const cura = Math.max(1, Math.round(cont.pvMax * 0.08));
        cont.pv = Math.min(cont.pvMax, cont.pv + cura);
        if (m.celdas[y][x].revelado) Render.aviso(x, y, '+' + cura, '#8ce88c', 8);
      }
    }
  }

  /* --------------------------------------------------------------
     Recogida de contenido
     -------------------------------------------------------------- */
  function recoger(c, x, y) {
    const j = estado.jugador;
    const cont = c.contenido;

    switch (cont.tipo) {
      case 'cristal_vida': {
        const cur = Jugador.curar(j, Math.round(Jugador.pvMax(j) * cont.valor));
        // Si ya ibas a tope, el cristal se desaprovecha: mejor decirlo.
        if (cur > 0) {
          Render.aviso(x, y, '+' + cur + ' PV', '#6fd46f', 11);
          UI.registrar('Absorbes un cristal de vida: +' + cur + ' PV.', 'bien');
        } else {
          UI.registrar('Rompes un cristal de vida estando a tope: desperdiciado.', 'aviso');
        }
        c.contenido = null;
        break;
      }
      case 'cristal_mana': {
        const r = Jugador.restaurar(j, Math.round(Jugador.recursoMax(j) * cont.valor));
        if (r > 0) {
          Render.aviso(x, y, '+' + r + ' ' + j.def.recurso, '#74b4e8', 11);
          UI.registrar('Absorbes un cristal arcano: +' + r + ' de ' + j.def.recurso + '.', 'bien');
        } else {
          UI.registrar('Rompes un cristal arcano estando a tope: desperdiciado.', 'aviso');
        }
        c.contenido = null;
        break;
      }
      case 'pocion': {
        if (cont.clase === 'vida') j.pociones.vida++;
        else j.pociones.recurso++;
        UI.registrar('Guardas una poción de ' + (cont.clase === 'vida' ? 'vida' : j.def.recurso) + '.', 'bien');
        c.contenido = null;
        break;
      }
      case 'objeto': {
        procesarObjeto(cont.objeto);
        c.contenido = null;
        break;
      }
      case 'cofre': {
        const extra = Jugador.tienePasiva(j, 'saqueador') ? 2 : 1;
        for (let i = 0; i < extra; i++) {
          procesarObjeto(Objetos.generarEquipo(estado.piso, j.clase, estado.azar));
        }
        let oro = Math.round(Datos.unidadOro(j.nivel) * 1.4);
        if (Jugador.tienePasiva(j, 'saqueador')) oro *= 2;
        j.oro += oro;
        Render.aviso(x, y, '+' + oro + ' oro', '#f2c14e', 11);
        UI.registrar('Abres un cofre: +' + oro + ' de oro.', 'bien');
        c.contenido = null;
        break;
      }
      case 'pergamino': {
        revelarZona(x, y, 3);
        UI.registrar('Pergamino de cartografía: se despeja la niebla a tu alrededor.', 'bien');
        Render.aviso(x, y, 'MAPA', '#e8d8a0', 11);
        c.contenido = null;
        break;
      }
      case 'portal': {
        abrirTienda();
        break;
      }
    }
  }

  /* El pergamino revela sin gastar Vigilia (no son tus pasos) y además
     desactiva las trampas que encuentra. Es información pura: sigues
     teniendo que pisar las casillas para curarte. */
  function revelarZona(cx, cy, radio) {
    const m = estado.mazmorra;
    let trampas = 0;
    for (let y = cy - radio; y <= cy + radio; y++) {
      for (let x = cx - radio; x <= cx + radio; x++) {
        const c = Mazmorra.celda(m, x, y);
        if (!c || c.revelado) continue;
        c.revelado = true;
        if (c.contenido && c.contenido.tipo === 'trampa') { c.contenido = null; trampas++; }
        else if (c.contenido && c.contenido.tipo === 'monstruo') Bestiario.registrarVisto(Mazmorra.despertar(m, c, estado.jugador.nivel), estado.piso);
      }
    }
    if (trampas) UI.registrar('El pergamino desactiva ' + trampas + ' trampa(s).', 'bien');
  }

  /* Si el objeto mejora tu equipo, te lo pones. Si no, lo vendes:
     así ningún hallazgo se siente inútil. */
  function procesarObjeto(obj) {
    const j = estado.jugador;
    const res = Jugador.equipar(j, obj);
    if (res.equipado) {
      UI.registrar('¡' + obj.nombre + ' (' + obj.calidad.nombre + ')! ' + Objetos.resumen(obj), 'objeto', obj.calidad.color);
      Render.aviso(estado.pos.x, estado.pos.y, '¡EQUIPADO!', obj.calidad.color, 10);
    } else {
      let oro = Math.max(3, Math.round(Objetos.poder(obj) / 2));
      if (Jugador.tienePasiva(j, 'saqueador')) oro *= 2;
      j.oro += oro;
      UI.registrar('Vendes ' + obj.nombre + ' (no mejora tu equipo): +' + oro + ' de oro.', 'normal');
    }
  }

  /* ==============================================================
     COMBATE
     ============================================================== */
  /* Si el intercambio te mata, el primer clic solo avisa. El segundo,
     dentro de 4 segundos, sí ataca. La información sigue siendo la
     misma (el tooltip ya te lo decía): esto solo evita perder la
     partida por un clic mal puesto. */
  function requiereConfirmacion(x, y, mo) {
    const previo = Combate.preverIntercambio(estado.jugador, mo);
    if (!previo.jugadorMuerto) { estado.confirmarMuerte = null; return false; }
    const ahora = Date.now();
    const c = estado.confirmarMuerte;
    if (c && c.x === x && c.y === y && ahora < c.hasta) { estado.confirmarMuerte = null; return false; }
    estado.confirmarMuerte = { x: x, y: y, hasta: ahora + 4000 };
    UI.registrar('¡CUIDADO! Ese intercambio TE MATA. Vuelve a pulsar si lo tienes claro.', 'critico');
    Render.aviso(x, y, '¡TE MATA!', '#ff4d4d', 12);
    return true;
  }

  function atacar(x, y) {
    const j = estado.jugador;
    const c = Mazmorra.celda(estado.mazmorra, x, y);
    const mo = c.contenido;
    if (requiereConfirmacion(x, y, mo)) { UI.refrescar(estado); return; }
    const ev = Combate.atacar(j, mo);

    if (ev.danoInfligido) {
      Render.aviso(x, y, '-' + ev.danoInfligido, ev.critico ? '#ffd34d' : '#ff7a5a', ev.critico ? 13 : 10);
      if (ev.critico) UI.registrar('¡CRÍTICO! Golpe doble por ' + ev.danoInfligido + '.', 'critico');
    }
    if (ev.retorno) Render.aviso(x, y, '-' + ev.retorno, '#c8a2ff', 9);
    if (ev.espinas) UI.registrar('Las espinas de ' + mo.nombre + ' te hacen ' + ev.espinas + ' de daño.', 'mal');
    if (ev.robo) Render.aviso(estado.pos.x, estado.pos.y, '+' + ev.robo, '#6fd46f', 9);
    if (ev.bloqueado) {
      Render.aviso(estado.pos.x, estado.pos.y, 'BLOQUEADO', '#74b4e8', 10);
      UI.registrar('Tu Escudo Arcano absorbe el golpe por completo.', 'bien');
    }
    if (ev.danoRecibidoTotal > 0) {
      Render.aviso(estado.pos.x, estado.pos.y, '-' + ev.danoRecibidoTotal, '#ff4d4d', 11);
      Render.sacudir(4 + Math.min(8, ev.danoRecibidoTotal / 6));
    }
    if (ev.salvado) {
      UI.registrar('¡ÚLTIMA VOLUNTAD! Sobrevives con 1 PV.', 'critico');
      Render.aviso(estado.pos.x, estado.pos.y, '¡1 PV!', '#ffd34d', 13);
    }

    if (ev.monstruoMuerto) matarMonstruo(x, y, mo);
    if (j.pv <= 0) { morir('Te ha matado ' + mo.nombre + ' (Lv.' + mo.nivel + ').', mo); return; }

    UI.refrescar(estado);
  }

  function matarMonstruo(x, y, mo) {
    const j = estado.jugador;
    const c = Mazmorra.celda(estado.mazmorra, x, y);
    c.contenido = null;

    Bestiario.registrarMuerte(mo);
    const xp = Datos.xpMonstruo(mo.nivel, j.nivel, mo.vigilia);
    const oro = Datos.oroMonstruo(mo.nivel, mo.esJefe) * (Jugador.tienePasiva(j, 'saqueador') ? 2 : 1);
    j.oro += oro;
    j.monstruosMatados++;

    if (Jugador.tienePasiva(j, 'sanguijuela')) {
      const cur = Jugador.curar(j, Math.round(Jugador.pvMax(j) * 0.08));
      if (cur > 0) Render.aviso(estado.pos.x, estado.pos.y, '+' + cur, '#6fd46f', 9);
    }

    const subidas = Jugador.ganarXP(j, xp);
    Render.aviso(x, y, '+' + xp + ' XP', '#a8d46a', 10);
    UI.registrar('Derrotas a ' + mo.nombre + ' (Lv.' + mo.nivel + '). +' + xp + ' XP, +' + oro + ' oro.', 'bien');

    if (subidas > 0) {
      Render.aviso(estado.pos.x, estado.pos.y, '¡NIVEL ' + j.nivel + '!', '#ffd34d', 13);
      UI.registrar('¡Subes al nivel ' + j.nivel + '! Vida y ' + j.def.recurso + ' al máximo.', 'nivel');
      const nuevos = Datos.HECHIZOS[j.clase].filter(h => h.nivel === j.nivel);
      for (const h of nuevos) UI.registrar('Aprendes: ' + h.nombre + '. ' + h.desc, 'nivel');
    }

    if (mo.esJefe) vencerJefe(x, y, mo);
    UI.refrescar(estado);
  }

  function vencerJefe(x, y, mo) {
    const j = estado.jugador;
    const m = estado.mazmorra;
    j.jefesMatados++;
    m.jefeVencido = true;
    m.celdas[y][x].marcada = false;
    m.celdas[y][x].contenido = { tipo: 'portal', sprite: 'portal' };
    UI.registrar('¡' + mo.nombre + ' ha caído! Se abre un portal al piso ' + (estado.piso + 1) + '.', 'jefe');
    Render.sacudir(14);

    /* Recompensa: eliges una de tres. Mientras queden pasivas nuevas se
       ofrecen esas; cuando ya las tienes todas pasamos a las mejoras
       acumulables, para que bajar siempre compense. */
    const disponibles = Datos.PASIVAS.filter(p => !Jugador.tienePasiva(j, p.id));
    let opciones;
    if (disponibles.length >= 3) {
      estado.azar.barajar(disponibles);
      opciones = disponibles.slice(0, 3);
    } else {
      const mezcla = disponibles.concat(Datos.MEJORAS.slice());
      estado.azar.barajar(mezcla);
      opciones = mezcla.slice(0, 3);
    }
    estado.fase = 'modal';
    UI.mostrarRecompensa(mo, opciones, id => {
      Jugador.anadirPasiva(j, id);
      const p = Datos.PASIVAS.find(pp => pp.id === id) || Datos.MEJORAS.find(pp => pp.id === id);
      UI.registrar('Recompensa: ' + p.nombre + '. ' + p.desc, 'nivel');
      estado.fase = 'jugando';
      UI.refrescar(estado);
    });
  }

  /* ==============================================================
     HECHIZOS Y HABILIDADES
     ============================================================== */
  function seleccionarHechizo(id) {
    if (estado.fase !== 'jugando') return;
    const j = estado.jugador;
    const h = Jugador.hechizos(j).find(x => x.id === id);
    if (!h) return;
    if (j.recurso < Jugador.costeHechizo(j, h)) {
      UI.registrar('No te llega el ' + j.def.recurso + ' para ' + h.nombre + '.', 'aviso');
      return;
    }
    if (estado.hechizoActivo && estado.hechizoActivo.id === id) {
      estado.hechizoActivo = null;
      UI.refrescar(estado);
      return;
    }
    // Los que no necesitan objetivo se lanzan directamente.
    if (h.objetivo === 'yo') { lanzarSobreMi(h); return; }
    if (h.objetivo === 'area') { lanzarEnArea(h); return; }

    estado.hechizoActivo = h;
    UI.registrar('Selecciona objetivo para ' + h.nombre +
                 (UI.esTactil() ? '.' : ' (clic derecho o Esc para cancelar).'), 'aviso');
    UI.refrescar(estado);
  }

  function cancelarHechizo() {
    if (estado.hechizoActivo) {
      estado.hechizoActivo = null;
      UI.refrescar(estado);
    }
  }

  function resolverObjetivoHechizo(x, y, c) {
    const j = estado.jugador;
    const h = estado.hechizoActivo;

    if (h.objetivo === 'casilla') {           // Parpadeo
      if (!c.revelado || Mazmorra.bloqueada(estado.mazmorra, x, y)) {
        UI.registrar('Solo puedes parpadear a una casilla explorada y libre.', 'aviso');
        return;
      }
      j.recurso -= Jugador.costeHechizo(j, h);
      estado.hechizoActivo = null;
      estado.pos = { x, y };
      c.revelado = true;
      if (!c.pisada) { c.pisada = true; j.casillasExploradas++; }
      Render.aviso(x, y, 'PARPADEO', '#74b4e8', 11);
      UI.registrar('Parpadeas a través de la mazmorra.', 'bien');
      if (c.contenido) recoger(c, x, y);
      UI.refrescar(estado);
      return;
    }

    // Objetivo enemigo: tiene que ser adyacente
    const esMonstruo = c.contenido && (c.contenido.tipo === 'monstruo' || c.contenido.tipo === 'jefe');
    if (!esMonstruo || distancia(estado.pos, { x, y }) !== 1) {
      UI.registrar('Necesitas un monstruo adyacente.', 'aviso');
      return;
    }
    lanzarSobreEnemigo(h, x, y);
  }

  function lanzarSobreMi(h) {
    const j = estado.jugador;
    j.recurso -= Jugador.costeHechizo(j, h);
    if (h.tipo === 'curar') {
      const cur = Jugador.curar(j, Math.round(Jugador.pvMax(j) * h.valor));
      Render.aviso(estado.pos.x, estado.pos.y, '+' + cur + ' PV', '#6fd46f', 12);
      UI.registrar(h.nombre + ': recuperas ' + cur + ' PV.', 'bien');
    } else if (h.tipo === 'escudo') {
      j.escudoArcano = true;
      Render.aviso(estado.pos.x, estado.pos.y, 'ESCUDO', '#74b4e8', 11);
      UI.registrar('Escudo Arcano activo: el próximo golpe no te hará nada.', 'bien');
    }
    estado.hechizoActivo = null;
    UI.refrescar(estado);
  }

  function lanzarEnArea(h) {
    const j = estado.jugador;
    const objetivos = [];
    for (const v of Mazmorra.vecinos8(estado.pos.x, estado.pos.y)) {
      const c = Mazmorra.celda(estado.mazmorra, v.x, v.y);
      if (c && c.contenido && (c.contenido.tipo === 'monstruo' || c.contenido.tipo === 'jefe')) {
        objetivos.push({ c, x: v.x, y: v.y });
      }
    }
    if (!objetivos.length) { UI.registrar('No hay ningún monstruo adyacente.', 'aviso'); return; }

    j.recurso -= Jugador.costeHechizo(j, h);
    const bruto = Combate.danoBrutoHechizo(j, h);
    for (const o of objetivos) {
      const ev = Combate.golpeEspecial(j, o.c.contenido, bruto, { esMagia: true, ignoraCoraza: true, sinRespuesta: true });
      Render.aviso(o.x, o.y, '-' + ev.danoInfligido, '#9ad4ff', 11);
      if (ev.monstruoMuerto) matarMonstruo(o.x, o.y, o.c.contenido);
    }
    UI.registrar('Ventisca: golpeas a ' + objetivos.length + ' enemigo(s).', 'bien');
    estado.hechizoActivo = null;
    UI.refrescar(estado);
  }

  function lanzarSobreEnemigo(h, x, y) {
    const j = estado.jugador;
    const c = Mazmorra.celda(estado.mazmorra, x, y);
    const mo = c.contenido;
    j.recurso -= Jugador.costeHechizo(j, h);
    estado.hechizoActivo = null;

    if (h.tipo === 'debilitar') {
      mo.debilitado = Math.max(mo.debilitado || 0, h.valor);
      Render.aviso(x, y, '-' + Math.round(h.valor * 100) + '% DAÑO', '#e8b07a', 10);
      UI.registrar(h.nombre + ': ' + mo.nombre + ' pega un ' + Math.round(h.valor * 100) + '% menos.', 'bien');
      UI.refrescar(estado);
      return;
    }

    const bruto = Combate.danoBrutoHechizo(j, h);
    const esMagia = (h.tipo === 'magia' || h.tipo === 'drenar');
    const sinRespuesta = (h.tipo === 'ataque_sin_respuesta' || esMagia);
    const ev = Combate.golpeEspecial(j, mo, bruto, {
      esMagia: esMagia,
      ignoraCoraza: true,
      sinRespuesta: sinRespuesta
    });

    Render.aviso(x, y, '-' + ev.danoInfligido, esMagia ? '#9ad4ff' : '#ffd34d', 12);
    UI.registrar(h.nombre + ' hace ' + ev.danoInfligido + ' de daño a ' + mo.nombre + '.', 'bien');

    if (h.tipo === 'drenar') {
      const cur = Jugador.curar(j, ev.danoInfligido);
      Render.aviso(estado.pos.x, estado.pos.y, '+' + cur + ' PV', '#6fd46f', 11);
    }
    if (ev.danoRecibido > 0) {
      Render.aviso(estado.pos.x, estado.pos.y, '-' + ev.danoRecibido, '#ff4d4d', 11);
      Render.sacudir(5);
    }
    if (ev.monstruoMuerto) matarMonstruo(x, y, mo);
    if (j.pv <= 0) { morir('Te ha matado ' + mo.nombre + ' contraatacando.', mo); return; }
    UI.refrescar(estado);
  }

  /* ==============================================================
     POCIONES
     ============================================================== */
  function usarPocion(clase) {
    if (estado.fase !== 'jugando') return;
    const j = estado.jugador;
    if (clase === 'vida') {
      if (j.pociones.vida <= 0) { UI.registrar('No te quedan pociones de vida.', 'aviso'); return; }
      if (j.pv >= Jugador.pvMax(j)) { UI.registrar('Ya estás a tope de vida.', 'aviso'); return; }
      j.pociones.vida--;
      const cur = Jugador.curar(j, Math.round(Jugador.pvMax(j) * 0.50));
      Render.aviso(estado.pos.x, estado.pos.y, '+' + cur + ' PV', '#6fd46f', 12);
      UI.registrar('Bebes una poción de vida: +' + cur + ' PV.', 'bien');
    } else {
      if (j.pociones.recurso <= 0) { UI.registrar('No te quedan pociones de ' + j.def.recurso + '.', 'aviso'); return; }
      if (j.recurso >= Jugador.recursoMax(j)) { UI.registrar('Ya estás a tope de ' + j.def.recurso + '.', 'aviso'); return; }
      j.pociones.recurso--;
      const r = Jugador.restaurar(j, Math.round(Jugador.recursoMax(j) * 0.60));
      Render.aviso(estado.pos.x, estado.pos.y, '+' + r, '#74b4e8', 12);
      UI.registrar('Bebes una poción de ' + j.def.recurso + ': +' + r + '.', 'bien');
    }
    UI.refrescar(estado);
  }

  /* ==============================================================
     TIENDA Y DESCENSO
     ============================================================== */
  function abrirTienda() {
    estado.fase = 'modal';
    const j = estado.jugador;
    /* Los precios van en UNIDADES DE ORO, que escalan con tu nivel igual
       que lo que sueltan los monstruos. Con precios fijos, al llegar al
       piso 2 el oro sobra y la tienda deja de ser una decisión. */
    const u = Datos.unidadOro(j.nivel);
    const ofertas = [
      { id: 'pv2',   nombre: '2 Pociones de Vida',  desc: 'Cada una cura el 50% de tu vida máxima.', precio: u * 3, sprite: 'pocion_vida' },
      { id: 'rec2',  nombre: '2 Pociones de ' + j.def.recurso, desc: 'Cada una restaura el 60% de tu ' + j.def.recurso + '.', precio: Math.round(u * 2.5), sprite: 'pocion_mana' },
      { id: 'cura',  nombre: 'Descanso Completo',   desc: 'Vida y ' + j.def.recurso + ' al máximo antes de bajar.', precio: u * 6, sprite: 'cristal_vida' }
    ];
    const objeto = Objetos.generarEquipo(estado.piso + 1, j.clase, estado.azar);
    const idx = Datos.CALIDADES.findIndex(c => c.id === objeto.calidad.id);
    ofertas.push({
      id: 'equipo', nombre: objeto.nombre, desc: Objetos.resumen(objeto) + ' · ' + objeto.calidad.nombre,
      precio: u * (5 + idx * 4), sprite: objeto.sprite, objeto: objeto, color: objeto.calidad.color
    });

    const restantes = Mazmorra.casillasSinExplorar(estado.mazmorra);
    UI.mostrarTienda(estado, ofertas, restantes, {
      comprar: id => comprar(id, ofertas),
      bajar: () => bajarPiso(restantes)
    });
  }

  function comprar(id, ofertas) {
    const j = estado.jugador;
    const of = ofertas.find(o => o.id === id);
    if (!of || of.vendido) return false;
    if (j.oro < of.precio) return false;
    j.oro -= of.precio;
    of.vendido = true;
    switch (id) {
      case 'pv2':  j.pociones.vida += 2; break;
      case 'rec2': j.pociones.recurso += 2; break;
      case 'cura': j.pv = Jugador.pvMax(j); j.recurso = Jugador.recursoMax(j); break;
      case 'equipo': procesarObjeto(of.objeto); break;
    }
    UI.registrar('Compras: ' + of.nombre + ' (-' + of.precio + ' oro).', 'bien');
    return true;
  }

  function bajarPiso(restantes) {
    const j = estado.jugador;
    // Bonificación por eficiencia: la niebla que NO gastaste cuenta.
    estado.casillasAhorradas += restantes;
    const bonoOro = restantes * Math.max(1, Math.round(Datos.unidadOro(j.nivel) / 12));
    j.oro += bonoOro;
    if (restantes > 0) {
      UI.registrar('Bajas dejando ' + restantes + ' casillas sin pisar: +' + bonoOro + ' de oro por eficiencia.', 'bien');
    }
    estado.piso++;
    generarPiso(estado.piso);
    estado.fase = 'jugando';
    UI.registrar('— PISO ' + estado.piso + ' —', 'sistema');
    UI.refrescar(estado);
  }

  /* ==============================================================
     MUERTE Y RÉCORDS
     ============================================================== */
  function morir(motivo, culpable) {
    if (culpable) Bestiario.registrarAsesino(culpable);
    estado.fase = 'muerto';
    const j = estado.jugador;
    const restantes = Mazmorra.casillasSinExplorar(estado.mazmorra);
    const puntos = Jugador.puntuacion(j, estado.piso, estado.casillasAhorradas + restantes);
    const record = cargarRecord();
    const nuevoRecord = puntos > (record.puntuacion || 0);
    if (nuevoRecord) {
      guardarRecord({
        puntuacion: puntos,
        piso: estado.piso,
        nivel: j.nivel,
        clase: j.def.nombre,
        fecha: new Date().toLocaleDateString('es-ES')
      });
    } else if (estado.piso > (record.piso || 0)) {
      record.piso = estado.piso;
      guardarRecord(record);
    }
    UI.registrar(motivo, 'mal');
    Render.sacudir(18);
    UI.mostrarMuerte({
      motivo: motivo,
      puntos: puntos,
      piso: estado.piso,
      jugador: j,
      nuevoRecord: nuevoRecord,
      record: cargarRecord(),
      duracion: Math.round((Date.now() - estado.tiempoInicio) / 1000),
      semilla: estado.semillaTexto
    });
  }

  function cargarRecord() {
    try {
      return JSON.parse(localStorage.getItem(CLAVE_RECORD)) || {};
    } catch (e) {
      return {};
    }
  }

  function guardarRecord(r) {
    try { localStorage.setItem(CLAVE_RECORD, JSON.stringify(r)); } catch (e) { /* modo privado */ }
  }

  /* ==============================================================
     HOVER (para el tooltip y el realce)
     ============================================================== */
  function actualizarHover(x, y) {
    if (estado.fase !== 'jugando') { estado.hover = null; return; }
    const m = estado.mazmorra;
    const c = Mazmorra.celda(m, x, y);
    if (!c) { estado.hover = null; estado.hoverAccion = null; estado.ruta = []; return; }

    estado.hover = { x, y };
    const adyacente = Mazmorra.esAdyacente(estado.pos, { x: x, y: y });
    const esMonstruo = c.revelado && c.contenido &&
                       (c.contenido.tipo === 'monstruo' || c.contenido.tipo === 'jefe');

    if (estado.hechizoActivo) {
      estado.hoverAccion = 'hechizo';
    } else if (adyacente && esMonstruo) {
      estado.hoverAccion = 'atacar';
    } else if (adyacente && !c.revelado && c.suelo === Mazmorra.SUELO) {
      estado.hoverAccion = 'destapar';
    } else if (c.revelado && !Mazmorra.bloqueada(m, x, y)) {
      estado.hoverAccion = 'mover';
    } else {
      estado.hoverAccion = null;
    }

    // Ruta previsualizada al pasar el ratón por una casilla lejana
    if (!estado.animando && estado.hoverAccion === 'mover' && !adyacente && c.revelado) {
      estado.ruta = Mazmorra.buscarCamino(m, estado.pos, { x, y }) || [];
    } else if (!estado.animando) {
      estado.ruta = [];
    }
  }

  return {
    estado, iniciarPartida, clicEnCasilla, actualizarHover,
    seleccionarHechizo, cancelarHechizo, usarPocion,
    cargarRecord, distancia, darPaso
  };
})();
