/* =============================================================
   UI — Panel lateral, tooltips, registro y modales
   -------------------------------------------------------------
   El tooltip de combate es la pieza más importante de la interfaz:
   es el contrato del juego con el jugador. Todo lo que muestra
   sale de Combate.prever*(), es decir, del mismo código que
   resuelve el combate de verdad.
   ============================================================= */

const UI = (() => {
  'use strict';

  const $ = sel => document.querySelector(sel);
  const cacheURL = {};

  /* La misma condición que abre el bloque "DISPOSICIÓN COMPACTA" del CSS. */
  const CONSULTA_COMPACTA = window.matchMedia('(max-width: 760px), (max-width: 1080px) and (pointer: coarse)');
  const esCompacta = () => CONSULTA_COMPACTA.matches;

  /* Con qué se está jugando AHORA. No basta con mirar el dispositivo: hay
     portátiles táctiles y tabletas con ratón, así que manda la última pulsación. */
  let tactil = window.matchMedia('(pointer: coarse)').matches;
  const esTactil = () => tactil;
  function fijarPuntero(tipo) { tactil = tipo !== 'mouse'; }

  const SVG_MAPA = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 7V2h5M13 2h5v5M18 13v5h-5M7 18H2v-5"/></svg>';
  const SVG_SALIR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg>';

  /* Convierte un sprite en <img> para poder usarlo dentro de innerHTML. */
  function urlSprite(nombre) {
    if (cacheURL[nombre]) return cacheURL[nombre];
    const img = Sprites.obtener(nombre);
    if (!img) return '';
    const u = img.toDataURL ? img.toDataURL() : img.src;
    cacheURL[nombre] = u;
    return u;
  }

  function icono(nombre, clase) {
    const u = urlSprite(nombre);
    if (!u) return '';
    return '<img class="sprite ' + (clase || '') + '" src="' + u + '" alt="">';
  }

  function escapar(t) {
    return String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;')
                    .replace(/</g, '&lt;').replace(/\n/g, '&#10;');
  }

  /* ==============================================================
     PANTALLAS Y REGISTRO
     ============================================================== */
  function mostrarPantalla(nombre) {
    document.querySelectorAll('.pantalla').forEach(p => p.classList.remove('activa'));
    const el = document.getElementById('pantalla-' + nombre);
    if (el) el.classList.add('activa');
    window.scrollTo(0, 0);
  }

  function registrar(texto, tipo, color) {
    const cont = $('#registro');
    if (!cont) return;
    const linea = document.createElement('div');
    linea.className = 'log-linea log-' + (tipo || 'normal');
    if (color) linea.style.color = color;
    linea.textContent = texto;
    cont.appendChild(linea);
    while (cont.children.length > 60) cont.removeChild(cont.firstChild);
    cont.scrollTop = cont.scrollHeight;
  }

  function limpiarRegistro() {
    const cont = $('#registro');
    if (cont) cont.innerHTML = '';
  }

  /* ==============================================================
     PANEL LATERAL
     ============================================================== */
  function barra(actual, maximo, clase) {
    const pct = Math.max(0, Math.min(100, (actual / maximo) * 100));
    return '<div class="barra ' + clase + '">' +
             '<div class="barra-relleno" style="width:' + pct.toFixed(1) + '%"></div>' +
             '<span class="barra-texto">' + actual + '/' + maximo + '</span>' +
           '</div>';
  }

  // Una casilla del panel (inventario / habilidad / pasiva)
  function casilla(opciones) {
    const o = opciones || {};
    let cls = 'casilla';
    if (o.clase) cls += ' ' + o.clase;
    if (!o.sprite) cls += ' vacia';
    let html = '<div class="' + cls + '"' +
               (o.tip ? ' data-tip="' + escapar(o.tip) + '"' : '') +
               (o.accion ? ' data-accion="' + o.accion + '"' : '') +
               (o.hechizo ? ' data-hechizo="' + o.hechizo + '"' : '') +
               (o.borde ? ' style="border-color:' + o.borde + '"' : '') + '>';
    if (o.sprite) {
      html += '<div class="casilla-icono">' + icono(o.sprite) + '</div>';
      if (o.cantidad !== undefined) html += '<span class="cantidad">' + o.cantidad + '</span>';
      if (o.coste !== undefined) html += '<span class="coste">' + o.coste + '</span>';
      if (o.tecla !== undefined) html += '<span class="tecla">' + o.tecla + '</span>';
    } else if (o.bloqueo) {
      html += '<span class="candado">' + o.bloqueo + '</span>';
    }
    html += '</div>';
    if (o.pie !== undefined) {
      html = '<div class="celda-poder' + (o.hechizo ? ' lanzable' : '') + '">' + html + '<div class="celda-pie">' + (o.pie || '') + '</div></div>';
    }
    return html;
  }

  function refrescar(estado) {
    const j = estado.jugador;
    if (!j) return;
    const m = estado.mazmorra;

    // --- Barra superior ---
    const sinPisar = m ? Mazmorra.casillasSinExplorar(m) : 0;
    const totalSuelo = m ? m.totalSuelo : 1;
    const pctNiebla = (sinPisar / totalSuelo) * 100;
    // Vigilia: el reloj de arena del piso. Cuanto más destapas, peor.
    const vig = m ? Mazmorra.multVigilia(m) : 1;
    const gratis = m ? Math.round(m.totalSuelo * Datos.VIGILIA_UMBRAL) : 0;
    const restanGratis = m ? Math.max(0, gratis - m.reveladas) : 0;
    const pctVig = Math.min(100, ((vig - 1) / 1.5) * 100);
    const claseVig = vig < 1.2 ? '' : (vig < 1.7 ? ' aviso' : ' peligro');
    const tipVig = restanGratis > 0
      ? 'VIGILIA x' + vig.toFixed(2) + '\n' +
        'Te quedan ' + restanGratis + ' casillas que puedes destapar sin despertar nada.\n\n' +
        'A partir de ahí, cada casilla que destapes fortalece a los monstruos que aún no has ' +
        'descubierto Y al jefe. Saquear de más te lo pone todo más difícil.'
      : 'VIGILIA x' + vig.toFixed(2) + '\n' +
        'Cada casilla que destapes fortalece a los enemigos por descubrir y al jefe.\n\n' +
        'Mira los números del jefe: suben en vivo. Decide cuándo dejas de saquear y bajas.';

    $('#barra-superior').innerHTML =
      '<div class="bs-item"><span class="bs-etq">PISO</span><span class="bs-val">' + estado.piso + '</span></div>' +
      '<div class="bs-item bs-vigilia' + claseVig + '" data-tip="' + escapar(tipVig) + '">' +
        '<span class="bs-etq">VIGILIA</span>' +
        '<div class="mini-barra"><div class="mini-relleno vig" style="width:' + pctVig.toFixed(1) + '%"></div></div>' +
        '<span class="bs-val">x' + vig.toFixed(2) + '</span>' +
      '</div>' +
      '<div class="bs-item bs-niebla" data-tip="Casillas que aún no has pisado. Cada una te cura al pisarla, pero también sube la Vigilia. Es a la vez tu botiquín y tu reloj.">' +
        '<span class="bs-etq">NIEBLA</span>' +
        '<div class="mini-barra"><div class="mini-relleno" style="width:' + pctNiebla.toFixed(1) + '%"></div></div>' +
        '<span class="bs-val">' + sinPisar + '</span>' +
      '</div>' +
      '<div class="bs-item"><span class="bs-etq">ORO</span><span class="bs-val oro">' + j.oro + '</span></div>' +
      '<button id="boton-mapa" class="boton-icono solo-compacto' + (vistaCompleta() ? ' encendido' : '') +
        '" aria-label="Ver el mapa entero" aria-pressed="' + vistaCompleta() + '">' + SVG_MAPA + '</button>' +
      '<button id="boton-bestiario" class="boton-icono" aria-label="Bestiario" data-tip="Bestiario (tecla B): todo lo que has descubierto.">' +
        icono('pergamino') + '</button>' +
      '<button id="boton-abandonar" class="boton-icono" aria-label="Abandonar la partida" data-tip="Abandonar la partida y volver al menú.">' +
        '<span class="solo-amplio">' + icono('espada') + '</span>' +
        '<span class="solo-compacto">' + SVG_SALIR + '</span></button>';

    // --- Retrato ---
    $('#panel-retrato').innerHTML =
      '<div class="retrato-marco">' + icono(j.def.sprite, 'sprite-retrato') + '</div>' +
      '<div class="retrato-datos">' +
        '<div class="clase-nombre">' + j.def.nombre.toUpperCase() + '</div>' +
        '<div class="clase-lema">' + j.def.recurso + ' · Piso ' + estado.piso + '</div>' +
      '</div>';

    // --- Estadísticas ---
    const pvMax = Jugador.pvMax(j);
    const recMax = Jugador.recursoMax(j);
    const xpNec = Datos.xpNecesaria(j.nivel);
    const critInfo = Jugador.tienePasiva(j, 'filo_certero')
      ? '<div class="stat-fila destacado" data-tip="Filo Certero: cada 3.er golpe hace daño doble.">' +
        '<span>CRÍTICO EN</span><b>' + (3 - (j.golpesDados % 3)) + '</b></div>'
      : '';

    $('#panel-stats').innerHTML =
      '<div class="stat-barra"><span class="stat-etq pv">HP</span>' + barra(j.pv, pvMax, 'barra-pv') + '</div>' +
      '<div class="stat-barra"><span class="stat-etq rec">' + j.def.recurso.toUpperCase() + '</span>' + barra(j.recurso, recMax, 'barra-rec') + '</div>' +
      '<div class="fila-nivel">' +
        '<span class="nivel-grande">Lv. ' + j.nivel + '</span>' +
        '<div class="barra barra-xp"><div class="barra-relleno" style="width:' + Math.min(100, (j.xp / xpNec) * 100).toFixed(1) + '%"></div></div>' +
        '<span class="etq-xp">XP</span>' +
      '</div>' +
      '<div class="stat-rejilla">' +
        '<div class="stat-fila" data-tip="Daño que haces por golpe, ya con el arma incluida."><span>DAÑO</span><b>' + Jugador.dano(j) + '</b></div>' +
        '<div class="stat-fila" data-tip="Se resta del daño de cada golpe enemigo. Los ataques etéreos la ignoran."><span>ARMADURA</span><b>' + Jugador.armadura(j) + '</b></div>' +
        '<div class="stat-fila" data-tip="Lo que recuperas al pisar una casilla NUEVA. Las fracciones se acumulan: cuando suman 1 punto, se aplica.&#10;&#10;Es POCO a propósito. La vida de verdad está en los cristales, las pociones y las subidas de nivel: hay que ir a buscarla, no cae sola por andar."><span>+HP / CASILLA</span><b class="verde">+' + Jugador.regenPVExacto(j).toFixed(1) + '</b></div>' +
        '<div class="stat-fila" data-tip="' + j.def.recurso + ' que recuperas al pisar una casilla nueva."><span>+' + j.def.recurso.substring(0, 4).toUpperCase() + ' / CAS.</span><b class="azul">+' + Jugador.regenRecursoExacto(j).toFixed(1) + '</b></div>' +
        critInfo +
      '</div>';

    // --- Inventario ---
    let inv = '';
    ['arma', 'armadura', 'amuleto'].forEach(ranura => {
      const o = j.equipo[ranura];
      inv += o
        ? casilla({ sprite: o.sprite, borde: o.calidad.color, clase: 'llena',
                    tip: o.nombre + ' (' + o.calidad.nombre + ')\n' + Objetos.resumen(o) })
        : casilla({ tip: ranura.toUpperCase() + ': sin equipar' });
    });
    inv += casilla({ sprite: 'pocion_vida', clase: 'pocion' + (j.pociones.vida > 0 ? ' llena' : ' agotada'),
                     cantidad: j.pociones.vida, accion: 'pocion-vida',
                     tip: 'Poción de Vida (tecla Q)\nCura el 50% de tu vida máxima.' });
    inv += casilla({ sprite: 'pocion_mana', clase: 'pocion' + (j.pociones.recurso > 0 ? ' llena' : ' agotada'),
                     cantidad: j.pociones.recurso, accion: 'pocion-recurso',
                     tip: 'Poción de ' + j.def.recurso + ' (tecla E)\nRestaura el 60% de tu ' + j.def.recurso + '.' });
    $('#panel-inventario').innerHTML = inv;

    // --- Habilidades y pasivas, en una sola rejilla con rótulo ---
    let pod = '';
    let usados = 0;
    Jugador.hechizos(j).forEach((h, i) => {
      usados++;
      const coste = Jugador.costeHechizo(j, h);
      const puede = j.recurso >= coste;
      const activo = estado.hechizoActivo && estado.hechizoActivo.id === h.id;
      pod += casilla({
        sprite: h.sprite, hechizo: h.id, coste: coste, tecla: i + 1, pie: h.nombre,
        clase: 'poder' + (puede ? '' : ' sin-recurso') + (activo ? ' activo' : ''),
        tip: h.nombre + ' [' + (i + 1) + ']\nCoste: ' + coste + ' de ' + j.def.recurso +
             ' (' + Math.round(h.coste * 100) + '% del máximo)\n\n' + h.desc
      });
    });
    Jugador.hechizosBloqueados(j).forEach(h => {
      usados++;
      pod += casilla({ bloqueo: 'Lv' + h.nivel, pie: h.nombre, clase: 'poder bloqueado',
                       tip: h.nombre + '\nSe desbloquea en el nivel ' + h.nivel + '.\n\n' + h.desc });
    });
    j.pasivas.forEach(id => {
      const p = Datos.PASIVAS.find(pp => pp.id === id);
      if (!p) return;
      usados++;
      pod += casilla({ sprite: p.sprite, pie: p.nombre, clase: 'poder pasiva',
                       tip: p.nombre + '\n\n' + p.desc });
    });
    Datos.MEJORAS.forEach(mj => {
      const n = Jugador.nivelMejora(j, mj.id);
      if (n <= 0) return;
      usados++;
      pod += casilla({ sprite: mj.sprite, cantidad: n, pie: mj.nombre, clase: 'poder pasiva',
                       tip: mj.nombre + ' x' + n + '\n\n' + mj.desc });
    });
    // Rellenamos hasta completar filas de 4, como en la referencia.
    const huecos = (4 - (usados % 4)) % 4;
    for (let i = 0; i < huecos; i++) pod += casilla({ pie: '', clase: 'poder' });
    $('#panel-poderes').innerHTML = pod;
  }

  /* ==============================================================
     TOOLTIP DEL MAPA — el contrato matemático con el jugador
     ============================================================== */
  const tooltip = () => $('#tooltip');

  function ocultarTooltip() {
    const t = tooltip();
    if (t) t.classList.add('oculto');
  }

  // Vista del piso entero (botón del mapa, solo en la disposición compacta).
  function vistaCompleta() { return $('#marco-lienzo').classList.contains('vista-completa'); }

  function alternarVistaCompleta() {
    const activa = $('#marco-lienzo').classList.toggle('vista-completa');
    const b = $('#boton-mapa');
    if (b) { b.classList.toggle('encendido', activa); b.setAttribute('aria-pressed', activa); }
    Render.recentrar();
  }

  function colocarTooltip(ev) {
    const t = tooltip();
    if (!t || t.classList.contains('oculto')) return;
    const ancho = t.offsetWidth, alto = t.offsetHeight;
    let x = ev.clientX + 18, y = ev.clientY + 18;
    if (x + ancho > window.innerWidth - 10) x = ev.clientX - ancho - 18;
    if (y + alto > window.innerHeight - 10) y = window.innerHeight - alto - 10;
    if (y < 10) y = 10;
    t.style.left = x + 'px';
    t.style.top = y + 'px';
  }

  function pintarTooltip(html, ev) {
    const t = tooltip();
    if (!t) return;
    t.className = '';
    t.style.cssText = '';
    t.innerHTML = html;
    colocarTooltip(ev);
  }

  /* --------------------------------------------------------------
     FICHA ANCLADA — la versión táctil del tooltip
     --------------------------------------------------------------
     fila: fila del mapa que NO se debe tapar. La ficha va abajo, cerca
     del pulgar, salvo que ahí pise esa fila. Puede montarse sobre la
     barra superior y el registro, pero nunca sobre la vida. */
  function pintarAnclado(html, accion, fila) {
    const t = tooltip();
    if (!t) return;
    t.className = 'anclado';
    t.style.cssText = '';
    t.innerHTML =
      '<div class="tt-cuerpo">' + html + '</div>' +
      (accion ? '<div class="tt-acciones"><button class="boton-principal ' + (accion.clase || '') +
                '" data-ficha="' + accion.id + '">' + accion.texto + '</button></div>' : '') +
      '<button class="tt-cerrar" data-ficha="cerrar" aria-label="Cerrar">✕</button>';
    colocarAnclado(t, fila);
  }

  function colocarAnclado(t, fila) {
    if (!$('#capa-modal').classList.contains('oculto')) {
      t.style.left = t.style.right = '10px';
      t.style.maxHeight = '60%';
      t.style.bottom = 'calc(10px + env(safe-area-inset-bottom, 0px))';
      return;
    }

    const marcoMapa = $('#marco-lienzo');
    const r = marcoMapa.getBoundingClientRect();
    const ancho = Math.min(460, r.width);
    t.style.width = ancho + 'px';
    t.style.left = (r.left + (r.width - ancho) / 2) + 'px';

    // Hueco disponible: el mapa más lo que tenga justo encima y debajo.
    const encolumna = e => e.left < r.right - 10 && e.right > r.left + 10;
    const barra = $('#barra-superior').getBoundingClientRect();
    const registro = $('#registro').getBoundingClientRect();
    const techo = encolumna(barra) ? Math.min(r.top, barra.top) : r.top;
    const suelo = encolumna(registro) ? Math.max(r.bottom, registro.bottom) : r.bottom;
    const f = fila === undefined ? null : Render.filaEnPantalla(fila);
    const lado = f ? f.abajo - f.arriba : 48;
    // Nunca tan alta que no quede sitio para ver una casilla.
    t.style.maxHeight = Math.max(150, Math.min(suelo - r.top, r.bottom - techo) - lado - 4) + 'px';

    /* Cuánto pisaría la fila en cada lado y cuánto se puede correr el mapa
       para evitarlo. Gana el lado que no la tape; a igualdad, abajo. */
    const alto = t.offsetHeight + 2;
    let arriba = false, correr = 0;
    if (f) {
      const pisaAbajo = Math.max(0, alto - (suelo - f.abajo));
      const pisaArriba = Math.max(0, alto - (f.arriba - techo));
      const margenAbajo = marcoMapa.scrollHeight - marcoMapa.clientHeight - marcoMapa.scrollTop;
      const quedaAbajo = Math.max(0, pisaAbajo - margenAbajo);
      const quedaArriba = Math.max(0, pisaArriba - marcoMapa.scrollTop);
      arriba = quedaArriba < quedaAbajo || (quedaArriba === quedaAbajo && pisaArriba < pisaAbajo);
      correr = arriba ? -pisaArriba : pisaAbajo;
    }
    if (arriba) t.style.top = techo + 'px';
    else t.style.bottom = (window.innerHeight - suelo) + 'px';
    if (correr) { Render.soltarCamara(); marcoMapa.scrollTop += correr; }
  }

  /* Ficha de combate de la casilla (x, y). Devuelve false si ahí ya no
     queda ningún monstruo, para que quien llama la cierre. */
  function mostrarFichaCombate(estado, x, y) {
    const c = Mazmorra.celda(estado.mazmorra, x, y);
    const mo = c && c.revelado && c.contenido;
    if (!mo || (mo.tipo !== 'monstruo' && mo.tipo !== 'jefe')) return false;

    const j = estado.jugador;
    const adyacente = Mazmorra.esAdyacente(estado.pos, { x: x, y: y });
    let accion = null;
    if (adyacente) {
      const mortal = Combate.preverIntercambio(j, mo).jugadorMuerto;
      accion = { id: 'atacar', texto: mortal ? 'ATACAR (TE MATA)' : 'ATACAR', clase: mortal ? 'peligro' : '' };
    }
    pintarAnclado(fichaCombate(j, mo, adyacente), accion, y);
    return true;
  }

  // Mientras apuntas con una habilidad: qué hace, qué tocar y cómo salir.
  function mostrarFichaHechizo(estado) {
    const h = estado.hechizoActivo;
    if (!h) return;
    pintarAnclado(
      '<div class="tt-cab">' + h.nombre.toUpperCase() + '</div>' +
      '<div class="tt-txt">' + h.desc + '</div>' +
      '<div class="tt-aviso">' + (h.objetivo === 'casilla'
        ? 'Toca una casilla explorada y libre.'
        : 'Toca a un monstruo que tengas al lado.') + '</div>',
      { id: 'cerrar', texto: 'CANCELAR' }, estado.pos.y);
  }

  function mostrarTooltipMapa(estado, cx, cy, ev) {
    const m = estado.mazmorra;
    const j = estado.jugador;
    const c = Mazmorra.celda(m, cx, cy);
    if (!c) { ocultarTooltip(); return; }

    const adyacente = Mazmorra.esAdyacente(estado.pos, { x: cx, y: cy });

    // ¿Es una de las casillas desde las que se ataca al jefe?
    const esEntrada = !!(m.jefeEntradas &&
      m.jefeEntradas.some(e => e.x === cx && e.y === cy));
    const avisoEntrada = esEntrada
      ? '<div class="tt-entrada">ENTRADA A LA GUARIDA — desde aquí puedes atacar al jefe.</div>'
      : '';

    // --- Arco de la hornacina ---
    if (c.suelo === Mazmorra.MURO) {
      pintarTooltip('<div class="tt-cab">HORNACINA DEL JEFE</div>' +
                    '<div class="tt-txt">Piedra maciza. Solo se entra por delante.</div>', ev);
      return;
    }

    // --- Casilla sin descubrir ---
    if (!c.revelado) {
      pintarTooltip(
        '<div class="tt-cab">CASILLA SIN DESCUBRIR</div>' + avisoEntrada +
        '<div class="tt-txt">No sabes qué hay debajo.' +
          (adyacente
            ? ' Si la destapas y está vacía, entras y ganas <b class="verde">+' + Jugador.regenPVExacto(j).toFixed(1) + ' HP</b> y <b class="azul">+' + Jugador.regenRecursoExacto(j).toFixed(1) + ' ' + j.def.recurso + '</b>.'
            : ' Acércate para poder destaparla.') +
        '</div>' +
        '<div class="tt-pie">Puede haber un monstruo (aparece y te corta el paso) o una trampa. Destaparla sube la Vigilia.</div>', ev);
      return;
    }

    const cont = c.contenido;

    // --- Monstruo o jefe ---
    if (cont && (cont.tipo === 'monstruo' || cont.tipo === 'jefe')) {
      pintarTooltip(tooltipCombate(j, cont, adyacente), ev);
      return;
    }

    // --- Contenidos varios ---
    if (cont) {
      let html = '';
      switch (cont.tipo) {
        case 'objeto': {
          const o = cont.objeto;
          const actual = j.equipo[o.tipo];
          const mejora = Objetos.poder(o) > Objetos.poder(actual);
          html = '<div class="tt-cab" style="color:' + o.calidad.color + '">' + o.nombre.toUpperCase() + '</div>' +
                 '<div class="tt-sub" style="color:' + o.calidad.color + '">' + o.calidad.nombre + ' · ' + o.tipo + '</div>' +
                 '<div class="tt-stats">' + Objetos.resumen(o) + '</div>' +
                 '<div class="tt-sep"></div>' +
                 '<div class="tt-txt">Llevas: ' + (actual ? actual.nombre + ' (' + Objetos.resumen(actual) + ')' : 'nada') + '</div>' +
                 (mejora ? '<div class="tt-ok">Al pisarla te la equipas automáticamente.</div>'
                         : '<div class="tt-txt">No mejora lo tuyo: la venderías por <b class="oro">' + Math.max(3, Math.round(Objetos.poder(o) / 2)) + '</b> de oro.</div>');
          break;
        }
        case 'cristal_vida':
          html = '<div class="tt-cab verde">CRISTAL DE VIDA</div>' +
                 '<div class="tt-txt">Al pisarlo recuperas <b class="verde">' + Math.round(Jugador.pvMax(j) * cont.valor) + ' HP</b>.</div>';
          break;
        case 'cristal_mana':
          html = '<div class="tt-cab azul">CRISTAL ARCANO</div>' +
                 '<div class="tt-txt">Al pisarlo recuperas <b class="azul">' + Math.round(Jugador.recursoMax(j) * cont.valor) + ' de ' + j.def.recurso + '</b>.</div>';
          break;
        case 'pocion':
          html = '<div class="tt-cab">POCIÓN</div>' +
                 '<div class="tt-txt">Se guarda en el inventario para usarla cuando quieras.</div>';
          break;
        case 'cofre':
          html = '<div class="tt-cab oro">COFRE</div>' +
                 '<div class="tt-txt">Un objeto de equipo y <b class="oro">' + Math.round(Datos.unidadOro(j.nivel) * 1.4) + '</b> de oro.</div>';
          break;
        case 'pergamino':
          html = '<div class="tt-cab">PERGAMINO DE CARTOGRAFÍA</div>' +
                 '<div class="tt-txt">Destapa toda un área a tu alrededor de golpe. Destapar <b>no</b> cura: solo pisar cura.</div>';
          break;
        case 'portal':
          html = '<div class="tt-cab azul">PORTAL AL PISO ' + (estado.piso + 1) + '</div>' +
                 '<div class="tt-txt">Antes de bajar podrás comerciar. Las casillas que dejes sin pisar te dan oro extra.</div>';
          break;
      }
      pintarTooltip(html, ev);
      return;
    }

    // --- Suelo vacío ---
    pintarTooltip(c.pisada
      ? '<div class="tt-cab">SUELO YA PISADO</div>' + avisoEntrada +
        '<div class="tt-txt">Ya lo aprovechaste. Pasar por aquí es gratis, pero no cura.</div>'
      : '<div class="tt-cab">SUELO DESCUBIERTO</div>' + avisoEntrada +
        '<div class="tt-txt">Aún no lo has pisado: te dará <b class="verde">+' + Jugador.regenPVExacto(j).toFixed(1) + ' HP</b> y <b class="azul">+' + Jugador.regenRecursoExacto(j).toFixed(1) + ' ' + j.def.recurso + '</b>.</div>', ev);
  }

  /* El bloque estrella: previsualización exacta del combate. */
  function tooltipCombate(j, mo, adyacente) {
    const esJefe = mo.tipo === 'jefe';
    const colorNivel = Render.colorNivel(mo.nivel, j.nivel);

    let html = '<div class="tt-cab ' + (esJefe ? 'jefe' : '') + '">' + mo.nombre.toUpperCase() +
               ' <span style="color:' + colorNivel + '">Lv. ' + mo.nivel + '</span></div>';
    html += '<div class="tt-stats">HP <b>' + mo.pv + '</b>/' + mo.pvMax + ' · DAÑO BASE <b>' + mo.dano + '</b>' +
            (mo.debilitado ? ' <span class="verde">(-' + Math.round(mo.debilitado * 100) + '%)</span>' : '') + '</div>';
    if (mo.vigilia > 1.01) {
      html += '<div class="tt-vigilia">' +
                (esJefe
                  ? 'VIGILIA x' + mo.vigilia.toFixed(2) + ' — sigue creciendo con cada casilla que destapes. Baja cuanto antes o pagarás la diferencia.'
                  : 'VIGILIA x' + mo.vigilia.toFixed(2) + ' — estaba así de fuerte cuando lo descubriste.') +
              '</div>';
    }

    const rasgos = Combate.textoRasgos(mo);
    if (rasgos.length) {
      html += '<div class="tt-rasgos">';
      for (const r of rasgos) html += '<div><b>' + r.nombre + ':</b> ' + r.desc + '</div>';
      html += '</div>';
    }

    if (!adyacente) {
      html += '<div class="tt-sep"></div><div class="tt-txt">Ponte a su lado para poder atacarle. Bloquea el paso mientras siga vivo.</div>';
      return html;
    }

    const uno = Combate.preverIntercambio(j, mo);
    const todo = Combate.preverCombateCompleto(j, mo);
    const pvMax = Jugador.pvMax(j);

    // Resumen compacto, en la línea de la maqueta original
    let resultado, claseRes;
    if (uno.monstruoMuerto)      { resultado = 'Lo matas de un golpe'; claseRes = 'ok'; }
    else if (uno.jugadorMuerto)  { resultado = 'TE MATA'; claseRes = 'peligro'; }
    else                         { resultado = 'Sobrevives con ' + uno.pvRestante + ' HP'; claseRes = uno.pvRestante > pvMax * 0.4 ? 'ok' : 'aviso'; }

    html += '<div class="tt-resumen">' +
              '<span>TU DMG: <b>' + uno.danoInfligido + '</b></span>' +
              '<span class="sep">|</span>' +
              '<span>' + mo.nombre.toUpperCase() + ' DMG: <b>' + uno.danoRecibido + '</b></span>' +
              '<div class="tt-res-' + claseRes + '">RESULTADO: ' + resultado + '.</div>' +
            '</div>';

    html += '<div class="tt-bloque"><div class="tt-titulo">SI PELEAS HASTA EL FINAL</div>';
    if (todo.estancado) {
      html += '<div class="tt-peligro">NO PUEDES MATARLO: se cura más rápido de lo que le pegas.</div>';
    } else if (todo.ganas) {
      html += '<div>' + todo.intercambios + ' intercambio(s) · te cuesta <b class="rojo">' + todo.coste + '</b> HP</div>';
      const ratio = todo.pvRestante / pvMax;
      const clase = ratio > 0.5 ? 'tt-ok' : (ratio > 0.2 ? 'tt-aviso' : 'tt-peligro');
      html += '<div class="' + clase + '">Acabas con ' + todo.pvRestante + '/' + pvMax + ' HP · +' + todo.xp + ' XP</div>';
      const faltan = Datos.xpNecesaria(j.nivel) - j.xp;
      if (todo.xp >= faltan) html += '<div class="tt-ok">Con esta muerte SUBES DE NIVEL (+35% de vida y recurso).</div>';
    } else {
      html += '<div class="tt-peligro">MUERES en el intercambio ' + todo.intercambios + '. No le llegas.</div>';
    }
    html += '</div>';
    html += '<div class="tt-pie">Un clic = un intercambio. Puedes parar y volver cuando quieras.</div>';
    return html;
  }

  /* La misma previsualización, resumida para que quepa en el móvil sin
     tapar el combate. Los números salen de las mismas funciones. */
  function fichaCombate(j, mo, adyacente) {
    let html = '<div class="tt-cab ' + (mo.tipo === 'jefe' ? 'jefe' : '') + '">' + mo.nombre.toUpperCase() +
               ' <span style="color:' + Render.colorNivel(mo.nivel, j.nivel) + '">Lv. ' + mo.nivel + '</span>' +
               '<div class="fc-pv">' + mo.pv + '/' + mo.pvMax + ' HP</div></div>';
    if (mo.debilitado) {
      html += '<div class="fc-fila"><span>DEBILITADO</span><div class="verde">Pega un ' + Math.round(mo.debilitado * 100) + '% menos.</div></div>';
    }
    for (const r of Combate.textoRasgos(mo)) {
      html += '<div class="fc-fila"><span>' + r.nombre.toUpperCase() + '</span><div>' + r.desc + '</div></div>';
    }
    // Solo la del jefe sigue creciendo; la de los demás ya va en su vida.
    if (mo.tipo === 'jefe' && mo.vigilia > 1.01) {
      html += '<div class="fc-fila tt-aviso"><span>VIGILIA</span><div>x' + mo.vigilia.toFixed(2) + ' y subiendo con cada casilla.</div></div>';
    }
    if (!adyacente) return html + '<div class="fc-fila tt-aviso"><span>LEJOS</span><div>Ponte a su lado para poder atacarle.</div></div>';

    const uno = Combate.preverIntercambio(j, mo);
    const todo = Combate.preverCombateCompleto(j, mo);
    const pvMax = Jugador.pvMax(j);
    const tono = pv => pv > pvMax * 0.5 ? 'tt-ok' : (pv > pvMax * 0.2 ? 'tt-aviso' : 'tt-peligro');

    html += '<div class="fc-fila fc-golpe"><span>UN GOLPE</span><div>Le haces <b>' + uno.danoInfligido + '</b>, te hace <b>' + uno.danoRecibido + '</b>. ' +
      (uno.monstruoMuerto ? '<span class="tt-ok">Lo matas.</span>'
        : uno.jugadorMuerto ? '<span class="tt-peligro">TE MATA.</span>'
        : '<span class="' + tono(uno.pvRestante) + '">Te quedan ' + uno.pvRestante + ' HP.</span>') + '</div></div>';

    html += '<div class="fc-fila"><span>AL FINAL</span><div>';
    if (todo.estancado) html += '<span class="tt-peligro">No puedes matarlo: se cura más rápido de lo que le pegas.</span>';
    else if (!todo.ganas) html += '<span class="tt-peligro">Mueres en el golpe ' + todo.intercambios + '.</span>';
    else {
      html += todo.intercambios + (todo.intercambios === 1 ? ' golpe' : ' golpes') + ', te cuesta <b>' + todo.coste + '</b>. ' +
              '<span class="' + tono(todo.pvRestante) + '">Acabas con ' + todo.pvRestante + ' HP.</span> +' + todo.xp + ' XP' +
              (todo.xp >= Datos.xpNecesaria(j.nivel) - j.xp ? ' <span class="tt-ok">¡Subes de nivel!</span>' : '');
    }
    return html + '</div></div>';
  }

  function mostrarTooltipTexto(txt, ev) {
    const html = '<div class="tt-txt tt-simple">' + String(txt).replace(/\n/g, '<br>') + '</div>';
    if (ev) pintarTooltip(html, ev);
    else pintarAnclado(html);       // táctil: sin puntero al que pegarse
  }

  /* ==============================================================
     MODALES
     ============================================================== */
  function abrirModal(html, clase) {
    $('#modal').className = 'modal ' + (clase || '');
    $('#modal').innerHTML = html;
    $('#modal').scrollTop = 0;
    $('#capa-modal').classList.remove('oculto');
    ocultarTooltip();
  }

  function cerrarModal() {
    $('#capa-modal').classList.add('oculto');
    ocultarTooltip();
  }

  /* ==============================================================
     FICHA DEL PERSONAJE
     --------------------------------------------------------------
     En móvil el panel lateral se queda en las barras y los botones; lo
     demás (y lo que en el ordenador explican los tooltips) está aquí.
     ============================================================== */
  function mostrarPersonaje(estado, alCerrar) {
    const j = estado.jugador;
    const linea = (sprite, nombre, valor, desc, clase) =>
      '<div class="pj-linea' + (sprite ? '' : ' sin-icono') + (clase ? ' ' + clase : '') + '">' +
        (sprite ? icono(sprite) : '') +
        '<span class="pj-nombre">' + nombre + '</span><span class="pj-valor">' + valor + '</span>' +
        '<span class="pj-desc">' + desc + '</span></div>';
    const grupo = (titulo, lineas) => !lineas ? '' :
      '<div class="pj-grupo"><h3 class="seccion">' + titulo + '</h3>' + lineas + '</div>';

    const est =
      linea('', 'DAÑO', Jugador.dano(j), 'Por golpe, con el arma incluida.') +
      linea('', 'ARMADURA', Jugador.armadura(j), 'Se resta de cada golpe enemigo. Los ataques etéreos la ignoran.') +
      linea('', 'HP / CASILLA', '+' + Jugador.regenPVExacto(j).toFixed(1), 'Al pisar una casilla nueva. Las fracciones se acumulan.') +
      linea('', j.def.recurso.toUpperCase() + ' / CASILLA', '+' + Jugador.regenRecursoExacto(j).toFixed(1), 'Al pisar una casilla nueva.') +
      linea('', 'EXPERIENCIA', j.xp + '/' + Datos.xpNecesaria(j.nivel), 'Subir de nivel te cura un 35%.') +
      (Jugador.tienePasiva(j, 'filo_certero')
        ? linea('', 'CRÍTICO EN', 3 - (j.golpesDados % 3), 'Filo Certero: cada 3.er golpe hace daño doble.') : '');

    const equipo = ['arma', 'armadura', 'amuleto'].map(r => {
      const o = j.equipo[r];
      return o ? linea(o.sprite, '<span style="color:' + o.calidad.color + '">' + o.nombre + '</span>', '', Objetos.resumen(o))
               : linea('', r.toUpperCase(), '—', 'Sin equipar.', 'bloqueada');
    }).join('');

    const hechizos =
      Jugador.hechizos(j).map(h => linea(h.sprite, h.nombre, Jugador.costeHechizo(j, h) + ' ' + j.def.recurso, h.desc)).join('') +
      Jugador.hechizosBloqueados(j).map(h => linea(h.sprite, h.nombre, 'Lv. ' + h.nivel, h.desc, 'bloqueada')).join('');

    const pasivas =
      j.pasivas.map(id => Datos.PASIVAS.find(p => p.id === id)).filter(Boolean)
        .map(p => linea(p.sprite, p.nombre, '', p.desc)).join('') +
      Datos.MEJORAS.filter(m => Jugador.nivelMejora(j, m.id) > 0)
        .map(m => linea(m.sprite, m.nombre, 'x' + Jugador.nivelMejora(j, m.id), m.desc)).join('');

    abrirModal(
      '<h2 class="modal-titulo">' + j.def.nombre.toUpperCase() + ' · LV. ' + j.nivel + '</h2>' +
      grupo('Estadísticas', est) + grupo('Equipo', equipo) +
      grupo('Habilidades', hechizos) + grupo('Pasivas', pasivas) +
      '<div class="modal-botones"><button class="boton-principal" id="btn-cerrar-personaje">VOLVER</button></div>',
      'modal-personaje');
    $('#btn-cerrar-personaje').addEventListener('click', () => { cerrarModal(); if (alCerrar) alCerrar(); });
  }

  function mostrarRecompensa(jefe, opciones, alElegir) {
    let html = '<h2 class="modal-titulo">' + jefe.nombre.toUpperCase() + ' HA CAÍDO</h2>' +
               '<p class="modal-sub">Elige una recompensa. Es para siempre.</p><div class="opciones">';
    opciones.forEach(p => {
      html += '<button class="opcion" data-pasiva="' + p.id + '">' +
                '<div class="opcion-icono">' + icono(p.sprite) + '</div>' +
                '<div class="opcion-nombre">' + p.nombre + '</div>' +
                '<div class="opcion-desc">' + p.desc + '</div>' +
              '</button>';
    });
    html += '</div>';
    abrirModal(html, 'modal-recompensa');
    $('#modal').querySelectorAll('[data-pasiva]').forEach(b => {
      b.addEventListener('click', () => { cerrarModal(); alElegir(b.getAttribute('data-pasiva')); });
    });
  }

  function mostrarTienda(estado, ofertas, restantes, cbs) {
    const j = estado.jugador;
    function pintar() {
      let html = '<h2 class="modal-titulo">MERCADER ERRANTE</h2>' +
                 '<p class="modal-sub">Última parada antes del piso ' + (estado.piso + 1) + '. Tienes <b class="oro">' + j.oro + '</b> de oro.</p>' +
                 '<div class="opciones tienda">';
      ofertas.forEach(o => {
        const puede = j.oro >= o.precio && !o.vendido;
        html += '<button class="opcion' + (puede ? '' : ' deshabilitada') + '" data-oferta="' + o.id + '"' + (puede ? '' : ' disabled') + '>' +
                  '<div class="opcion-icono">' + icono(o.sprite) + '</div>' +
                  '<div class="opcion-nombre"' + (o.color ? ' style="color:' + o.color + '"' : '') + '>' + o.nombre + '</div>' +
                  '<div class="opcion-desc">' + o.desc + '</div>' +
                  '<div class="opcion-precio">' + (o.vendido ? 'VENDIDO' : o.precio + ' oro') + '</div>' +
                '</button>';
      });
      html += '</div><div class="tienda-pie">' +
                '<div class="tienda-info">Dejas <b>' + restantes + '</b> casillas sin pisar → <b class="oro">+' + (restantes * Math.max(1, Math.round(Datos.unidadOro(j.nivel) / 12))) + '</b> de oro por eficiencia.</div>' +
                '<button class="boton-principal" id="btn-bajar">BAJAR AL PISO ' + (estado.piso + 1) + '</button>' +
                '<button class="boton-secundario" id="btn-quedarse">Quedarme a explorar</button>' +
              '</div>';
      abrirModal(html, 'modal-tienda');
      $('#modal').querySelectorAll('[data-oferta]').forEach(b => {
        b.addEventListener('click', () => { if (cbs.comprar(b.getAttribute('data-oferta'))) pintar(); });
      });
      $('#btn-bajar').addEventListener('click', () => { cerrarModal(); cbs.bajar(); });
      $('#btn-quedarse').addEventListener('click', () => {
        cerrarModal();
        Juego.estado.fase = 'jugando';
        registrar('Te quedas a explorar. Vuelve al portal cuando quieras bajar.', 'aviso');
        refrescar(Juego.estado);
      });
    }
    pintar();
  }

  function fila(etq, val) {
    return '<div class="resumen-fila"><span>' + etq + '</span><b>' + val + '</b></div>';
  }

  /* ==============================================================
     BESTIARIO
     ============================================================== */
  function mostrarBestiario(alCerrar) {
    const p = Bestiario.progreso();
    const fichas = Bestiario.fichas();

    let html = '<h2 class="modal-titulo">BESTIARIO</h2>' +
               '<p class="modal-sub">Has descubierto <b class="oro">' + p.hallados + '</b> de <b>' + p.total + '</b>. ' +
               'Lo que no has visto sale en sombra.</p>' +
               '<div class="bestiario">';

    fichas.forEach(f => {
      const d = f.datos;
      const visto = d && d.vistos > 0;
      const rasgos = f.def.rasgos.map(r => Datos.RASGOS[r]).filter(Boolean);

      let tip;
      if (visto) {
        tip = f.def.nombre + (f.esJefe ? '\nJEFE · ' + f.cueva : '') +
              '\nAparece desde el piso ' + f.piso +
              '\n\nVisto ' + d.vistos + ' vez(ces)' +
              '\nAbatido ' + d.matados + ' vez(ces)' +
              (d.muertes ? '\nTe ha matado ' + d.muertes + ' vez(ces)' : '') +
              '\nNivel más alto visto: ' + d.nivelMax +
              (rasgos.length ? '\n\n' + rasgos.map(r => r.nombre + ': ' + r.desc).join('\n') : '');
      } else {
        tip = 'Todavía no lo has encontrado.\nAparece a partir del piso ' + f.piso + '.';
      }

      html += '<div class="best-ficha' + (visto ? '' : ' oculta') + (f.esJefe ? ' jefe' : '') +
              '" data-tip="' + escapar(tip) + '">' +
                '<div class="best-arte">' + icono(f.def.sprite) + '</div>' +
                '<div class="best-nombre">' + (visto ? f.def.nombre : '???') + '</div>' +
                (visto
                  ? '<div class="best-datos"><span>Piso ' + f.piso + '</span>' +
                    '<span class="best-marcas">' + d.matados + ' ✕</span></div>'
                  : '<div class="best-datos"><span>Piso ' + f.piso + '</span></div>') +
                (f.esJefe ? '<div class="best-etiqueta">JEFE</div>' : '') +
              '</div>';
    });

    html += '</div><div class="modal-botones"><button class="boton-principal" id="btn-cerrar-bestiario">VOLVER</button></div>';
    abrirModal(html, 'modal-bestiario');
    $('#btn-cerrar-bestiario').addEventListener('click', () => {
      cerrarModal();
      if (alCerrar) alCerrar();
    });
  }

  function mostrarMuerte(d) {
    const j = d.jugador;
    const html = '<h2 class="modal-titulo rojo">HAS MUERTO</h2>' +
      '<p class="modal-sub">' + d.motivo + '</p>' +
      (d.nuevoRecord ? '<div class="record-nuevo">¡NUEVO RÉCORD!</div>' : '') +
      '<div class="resumen">' +
        fila('Puntuación', d.puntos) + fila('Piso alcanzado', d.piso) +
        fila('Nivel', j.nivel) + fila('Clase', j.def.nombre) +
        fila('Monstruos abatidos', j.monstruosMatados) + fila('Jefes abatidos', j.jefesMatados) +
        fila('Casillas pisadas', j.casillasExploradas) + fila('Oro acumulado', j.oro) +
        fila('Duración', d.duracion + ' s') + fila('Semilla', d.semilla) +
      '</div>' +
      '<div class="resumen-record">Mejor marca: <b>' + (d.record.puntuacion || 0) + '</b> puntos · piso <b>' + (d.record.piso || 1) + '</b></div>' +
      '<div class="modal-botones">' +
        '<button class="boton-principal" id="btn-reintentar">OTRA PARTIDA</button>' +
        '<button class="boton-secundario" id="btn-menu">Menú principal</button>' +
      '</div>';
    abrirModal(html, 'modal-muerte');
    $('#btn-reintentar').addEventListener('click', () => {
      cerrarModal();
      Juego.iniciarPartida(j.clase, Azar.semillaAleatoria());
    });
    $('#btn-menu').addEventListener('click', () => {
      cerrarModal();
      mostrarPantalla('menu');
      Menu.refrescarRecord();
    });
  }

  return {
    icono, urlSprite, mostrarPantalla, registrar, limpiarRegistro, refrescar,
    mostrarTooltipMapa, mostrarTooltipTexto, ocultarTooltip, colocarTooltip,
    esTactil, esCompacta, fijarPuntero, alternarVistaCompleta,
    mostrarFichaCombate, mostrarFichaHechizo, mostrarPersonaje,
    mostrarRecompensa, mostrarTienda, mostrarMuerte, mostrarBestiario, cerrarModal, escapar
  };
})();
