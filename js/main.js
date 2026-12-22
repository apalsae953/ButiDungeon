/* =============================================================
   MAIN — Menú, entrada del usuario y bucle de dibujado
   ============================================================= */

const Menu = (() => {
  'use strict';

  let claseElegida = 'guerrero';

  function iniciar() {
    // Retratos de las dos clases
    document.querySelectorAll('.tarjeta-clase').forEach(t => {
      const id = t.getAttribute('data-clase');
      const def = Datos.CLASES[id];
      t.querySelector('.tc-retrato').innerHTML = UI.icono(def.sprite, 'sprite-grande');
      t.querySelector('.tc-nombre').textContent = def.nombre.toUpperCase();
      t.querySelector('.tc-lema').textContent = def.lema;
      t.querySelector('.tc-desc').textContent = def.descripcion;

      const j = Jugador.crear(id);
      t.querySelector('.tc-stats').innerHTML =
        '<span>PV <b>' + Jugador.pvMax(j) + '</b></span>' +
        '<span>' + def.recurso + ' <b>' + Jugador.recursoMax(j) + '</b></span>' +
        '<span>DAÑO <b>' + Jugador.dano(j) + '</b></span>' +
        '<span>ARM <b>' + Jugador.armadura(j) + '</b></span>';

      const hech = Datos.HECHIZOS[id].map(h => h.nombre + ' (Lv.' + h.nivel + ')').join(' · ');
      t.querySelector('.tc-hechizos').textContent = hech;

      t.addEventListener('click', () => {
        claseElegida = id;
        document.querySelectorAll('.tarjeta-clase').forEach(x => x.classList.remove('elegida'));
        t.classList.add('elegida');
      });
    });
    document.querySelector('.tarjeta-clase[data-clase="guerrero"]').classList.add('elegida');

    document.getElementById('btn-jugar').addEventListener('click', () => {
      const semilla = document.getElementById('campo-semilla').value.trim();
      Juego.iniciarPartida(claseElegida, semilla || Azar.semillaAleatoria());
    });

    document.getElementById('btn-bestiario').addEventListener('click', () => {
      UI.mostrarBestiario();
    });

    document.getElementById('btn-semilla-azar').addEventListener('click', () => {
      document.getElementById('campo-semilla').value = Azar.semillaAleatoria();
    });

    refrescarRecord();
  }

  function refrescarRecord() {
    const r = Juego.cargarRecord();
    const el = document.getElementById('menu-record');
    if (!r || !r.puntuacion) {
      el.innerHTML = '<span class="sin-record">Aún no tienes ninguna marca. A ver hasta dónde llegas.</span>';
      return;
    }
    el.innerHTML =
      '<div class="record-fila"><span>MEJOR PUNTUACIÓN</span><b>' + r.puntuacion + '</b></div>' +
      '<div class="record-fila"><span>PISO MÁS PROFUNDO</span><b>' + (r.piso || 1) + '</b></div>' +
      '<div class="record-fila"><span>NIVEL</span><b>' + (r.nivel || 1) + '</b></div>' +
      '<div class="record-fila"><span>CLASE</span><b>' + (r.clase || '—') + '</b></div>';
  }

  return { iniciar, refrescarRecord };
})();


/* ==============================================================
   ARRANQUE
   ============================================================== */
window.addEventListener('DOMContentLoaded', async () => {
  const lienzo = document.getElementById('lienzo');
  Render.iniciar(lienzo);
  // Si hay PNG propios configurados en Sprites.SUSTITUCIONES, se cargan
  // antes de dibujar nada para que no se vea primero el pixel art viejo.
  await Sprites.precargar();
  Menu.iniciar();
  document.getElementById('campo-semilla').value = Azar.semillaAleatoria();

  /* --- Ratón sobre el mapa --- */
  lienzo.addEventListener('mousemove', ev => {
    if (Juego.estado.fase !== 'jugando') { UI.ocultarTooltip(); return; }
    const p = Render.casillaDesdeEvento(ev);
    Juego.actualizarHover(p.x, p.y);
    UI.mostrarTooltipMapa(Juego.estado, p.x, p.y, ev);
  });

  lienzo.addEventListener('mouseleave', () => {
    Juego.estado.hover = null;
    Juego.estado.hoverAccion = null;
    Juego.estado.ruta = [];
    UI.ocultarTooltip();
  });

  lienzo.addEventListener('click', ev => {
    const p = Render.casillaDesdeEvento(ev);
    Juego.clicEnCasilla(p.x, p.y);
    // Refrescamos el tooltip: tras el golpe los números han cambiado.
    Juego.actualizarHover(p.x, p.y);
    UI.mostrarTooltipMapa(Juego.estado, p.x, p.y, ev);
  });

  // Clic derecho cancela el hechizo en curso
  lienzo.addEventListener('contextmenu', ev => {
    ev.preventDefault();
    Juego.cancelarHechizo();
  });

  /* --- Botones de la barra superior --- */
  document.getElementById('barra-superior').addEventListener('click', ev => {
    if (ev.target.closest('#boton-bestiario')) {
      // Consultarlo no gasta turno: se pausa y se vuelve donde estabas.
      UI.ocultarTooltip();
      Juego.estado.fase = 'modal';
      UI.mostrarBestiario(() => { Juego.estado.fase = 'jugando'; UI.refrescar(Juego.estado); });
      return;
    }
    if (!ev.target.closest('#boton-abandonar')) return;
    if (!confirm('¿Abandonar la partida y volver al menú? Se perderá el progreso de esta carrera.')) return;
    Juego.estado.fase = 'menu';
    UI.ocultarTooltip();
    UI.mostrarPantalla('menu');
    Menu.refrescarRecord();
  });

  /* --- Panel lateral: hechizos, pociones y tooltips genéricos --- */
  const panel = document.getElementById('panel');

  panel.addEventListener('click', ev => {
    const hech = ev.target.closest('[data-hechizo]');
    if (hech) { Juego.seleccionarHechizo(hech.getAttribute('data-hechizo')); return; }
    const acc = ev.target.closest('[data-accion]');
    if (acc) {
      const a = acc.getAttribute('data-accion');
      if (a === 'pocion-vida') Juego.usarPocion('vida');
      if (a === 'pocion-recurso') Juego.usarPocion('recurso');
    }
  });

  // Tooltip genérico para cualquier elemento con data-tip
  document.addEventListener('mouseover', ev => {
    const el = ev.target.closest('[data-tip]');
    if (!el) return;
    UI.mostrarTooltipTexto(el.getAttribute('data-tip'), ev);
  });
  document.addEventListener('mousemove', ev => {
    const el = ev.target.closest('[data-tip]');
    if (el) UI.colocarTooltip(ev);
  });
  document.addEventListener('mouseout', ev => {
    const el = ev.target.closest('[data-tip]');
    if (el && !ev.relatedTarget?.closest?.('[data-tip]')) UI.ocultarTooltip();
  });

  /* --- Teclado --- */
  const DIRECCIONES = {
    ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
    W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0]
  };

  /* El movimiento es en 8 direcciones, así que las diagonales van en el
     teclado numérico (como en los roguelikes de toda la vida). Usamos
     ev.code para no pisar las teclas 1-5 de los hechizos. */
  const NUMPAD = {
    Numpad1: [-1, 1],  Numpad2: [0, 1],  Numpad3: [1, 1],
    Numpad4: [-1, 0],                    Numpad6: [1, 0],
    Numpad7: [-1, -1], Numpad8: [0, -1], Numpad9: [1, -1]
  };

  window.addEventListener('keydown', ev => {
    if (Juego.estado.fase !== 'jugando') return;
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;

    const dir = NUMPAD[ev.code] || DIRECCIONES[ev.key];
    if (dir) {
      ev.preventDefault();
      Juego.clicEnCasilla(Juego.estado.pos.x + dir[0], Juego.estado.pos.y + dir[1]);
      return;
    }
    if (ev.key === 'Escape') { Juego.cancelarHechizo(); return; }
    if (ev.key === 'b' || ev.key === 'B') {
      // El bestiario se puede consultar en plena partida sin perder el turno.
      Juego.estado.fase = 'modal';
      UI.mostrarBestiario(() => { Juego.estado.fase = 'jugando'; UI.refrescar(Juego.estado); });
      return;
    }
    if (ev.key === 'q' || ev.key === 'Q') { Juego.usarPocion('vida'); return; }
    if (ev.key === 'e' || ev.key === 'E') { Juego.usarPocion('recurso'); return; }

    const n = parseInt(ev.key, 10);
    if (n >= 1 && n <= 9) {
      const lista = Jugador.hechizos(Juego.estado.jugador);
      if (lista[n - 1]) Juego.seleccionarHechizo(lista[n - 1].id);
    }
  });

  /* --- Bucle de dibujado --- */
  let anterior = performance.now();
  function bucle(ahora) {
    const dt = Math.min(60, ahora - anterior);
    anterior = ahora;
    if (Juego.estado.mazmorra && Juego.estado.jugador) {
      Render.dibujar(Juego.estado, ahora, dt);
    }
    requestAnimationFrame(bucle);
  }
  requestAnimationFrame(bucle);
});
