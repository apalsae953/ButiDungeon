/* =============================================================
   COMBATE — Matemática 100% determinista
   -------------------------------------------------------------
   REGLA DE ORO DEL PROYECTO: la previsualización que ve el jugador
   y la resolución real del combate se calculan con EL MISMO código.
   Para conseguirlo, todo se ejecuta sobre un "estado de simulación"
   (un objeto plano y clonable). Atacar de verdad = simular un
   intercambio y volcar el resultado. Así es imposible que el
   tooltip mienta.

   Un INTERCAMBIO = tú pegas una vez y el monstruo responde una vez.
   El jugador decide cuántos intercambios hace; puede irse cuando
   quiera. Ahí está todo el juego táctico.
   ============================================================= */

const Combate = (() => {
  'use strict';

  /* --------------------------------------------------------------
     Estado de simulación: una foto plana de jugador + monstruo.
     -------------------------------------------------------------- */
  function crearEstado(j, m) {
    return {
      // Jugador
      pvJ: j.pv,
      pvMaxJ: Jugador.pvMax(j),
      danoJ: Jugador.dano(j),
      armJ: Jugador.armadura(j),
      nivelJ: j.nivel,
      golpes: j.golpesDados,
      escudo: j.escudoArcano,
      ultimaVoluntad: j.ultimaVoluntadLista && Jugador.tienePasiva(j, 'ultima_voluntad'),
      critPasiva: Jugador.tienePasiva(j, 'filo_certero'),
      verdugo: Jugador.tienePasiva(j, 'verdugo'),
      sedSangre: Jugador.tienePasiva(j, 'sed_sangre'),
      contraataque: Jugador.tienePasiva(j, 'contraataque'),
      // Monstruo
      pvM: m.pv,
      pvMaxM: m.pvMax,
      danoM: m.dano,
      nivelM: m.nivel,
      debil: m.debilitado || 0,
      rasgos: m.rasgos,
      intercambios: m.intercambios || 0
    };
  }

  function tiene(s, rasgo) {
    return s.rasgos.indexOf(rasgo) !== -1;
  }

  function eventoVacio() {
    return {
      danoInfligido: 0, danoRecibido: 0, critico: false, bloqueado: false,
      espinas: 0, robo: 0, retorno: 0, salvado: false,
      monstruoMuerto: false, jugadorMuerto: false
    };
  }

  /* --------------------------------------------------------------
     Golpes elementales
     -------------------------------------------------------------- */

  // Daño que el jugador le mete al monstruo en un ataque normal.
  function calcularGolpeJugador(s) {
    const critico = s.critPasiva && (s.golpes % 3) === 2;
    let d = s.danoJ;
    if (critico) d *= 2;
    if (s.verdugo && s.nivelM < s.nivelJ) d *= 1.5;
    if (tiene(s, 'coraza')) d -= Datos.valorCoraza(s.nivelM);
    return { dano: Math.max(1, Math.round(d)), critico: critico };
  }

  // Daño que el monstruo te mete a ti, ya restada la armadura.
  function calcularGolpeMonstruo(s) {
    let d = s.danoM * (1 - s.debil);
    if (tiene(s, 'ardiente') && s.pvJ <= s.pvMaxJ / 2) d *= 1.5;
    if (tiene(s, 'frenetico')) d *= 1 + 0.6 * (1 - Math.max(0, s.pvM) / s.pvMaxM);
    d = Math.round(d);
    const arm = tiene(s, 'etereo') ? 0 : s.armJ;
    return Math.max(1, d - arm);
  }

  // ¿Le toca contraatacar en este intercambio? (rasgo "torpe")
  function monstruoContraataca(s) {
    if (tiene(s, 'torpe')) return (s.intercambios % 2) === 0;
    return true;
  }

  function comprobarSalvacion(s, ev) {
    if (s.pvJ <= 0 && s.ultimaVoluntad) {
      s.pvJ = 1;
      s.ultimaVoluntad = false;
      ev.salvado = true;
    }
  }

  function aplicarGolpeJugador(s, ev) {
    const g = calcularGolpeJugador(s);
    s.pvM -= g.dano;
    s.golpes++;
    ev.danoInfligido += g.dano;
    ev.critico = ev.critico || g.critico;

    // Espinas: te hiere aunque lo mates.
    if (tiene(s, 'espinas')) {
      const esp = Math.max(1, Math.round(s.danoM * 0.15));
      s.pvJ -= esp;
      ev.espinas += esp;
      comprobarSalvacion(s, ev);
    }
    // Sed de Sangre: robas vida con cada golpe cuerpo a cuerpo.
    if (s.sedSangre) {
      const c = Math.round(g.dano * 0.20);
      if (c > 0) {
        s.pvJ = Math.min(s.pvMaxJ, s.pvJ + c);
        ev.robo += c;
      }
    }
  }

  function aplicarGolpeMonstruo(s, ev) {
    if (!monstruoContraataca(s)) return;
    const d = calcularGolpeMonstruo(s);

    if (s.escudo) {           // Escudo Arcano absorbe el golpe entero
      s.escudo = false;
      ev.bloqueado = true;
      return;
    }
    s.pvJ -= d;
    ev.danoRecibido += d;

    if (tiene(s, 'vampirico')) {
      s.pvM = Math.min(s.pvMaxM, s.pvM + Math.round(d / 2));
    }
    if (s.contraataque) {
      const r = Math.max(1, Math.round(d * 0.30));
      s.pvM -= r;
      ev.retorno += r;
    }
    comprobarSalvacion(s, ev);
  }

  /* --------------------------------------------------------------
     Un intercambio completo
     -------------------------------------------------------------- */
  function ejecutarIntercambio(s) {
    const ev = eventoVacio();
    const rapido = tiene(s, 'rapido');

    // Los rápidos pegan ANTES que tú: pueden matarte sin que respondas.
    if (rapido) {
      aplicarGolpeMonstruo(s, ev);
      if (s.pvJ <= 0) { ev.jugadorMuerto = true; s.intercambios++; return ev; }
    }

    aplicarGolpeJugador(s, ev);
    if (s.pvJ <= 0) { ev.jugadorMuerto = true; s.intercambios++; return ev; }

    if (s.pvM <= 0) {
      s.pvM = 0;
      ev.monstruoMuerto = true;
      s.intercambios++;
      return ev;
    }

    if (!rapido) {
      aplicarGolpeMonstruo(s, ev);
      if (s.pvM <= 0) { s.pvM = 0; ev.monstruoMuerto = true; }   // por Contraataque
      if (s.pvJ <= 0) ev.jugadorMuerto = true;
    }

    s.intercambios++;
    return ev;
  }

  /* --------------------------------------------------------------
     PREVISUALIZACIONES (no tocan nada, solo simulan)
     -------------------------------------------------------------- */

  // Qué pasa si doy UN intercambio.
  function preverIntercambio(j, m) {
    const s = crearEstado(j, m);
    const pvAntes = s.pvJ;
    const ev = ejecutarIntercambio(s);
    return {
      danoInfligido: ev.danoInfligido,
      danoRecibido: (pvAntes - s.pvJ),
      critico: ev.critico,
      bloqueado: ev.bloqueado,
      pvRestante: Math.max(0, s.pvJ),
      pvMonstruoRestante: Math.max(0, s.pvM),
      monstruoMuerto: ev.monstruoMuerto,
      jugadorMuerto: ev.jugadorMuerto
    };
  }

  // Qué pasa si peleo hasta el final sin retirarme.
  function preverCombateCompleto(j, m) {
    const s = crearEstado(j, m);
    const pvAntes = s.pvJ;
    let vueltas = 0;
    while (s.pvM > 0 && s.pvJ > 0 && vueltas < 300) {
      ejecutarIntercambio(s);
      vueltas++;
    }
    const ganas = s.pvM <= 0 && s.pvJ > 0;
    return {
      intercambios: vueltas,
      ganas: ganas,
      // "estancado": no puedes matarlo (se cura más rápido de lo que pegas)
      estancado: !ganas && s.pvJ > 0,
      pvRestante: Math.max(0, s.pvJ),
      coste: Math.max(0, pvAntes - Math.max(0, s.pvJ)),
      xp: Datos.xpMonstruo(m.nivel, j.nivel, m.vigilia)
    };
  }

  /* --------------------------------------------------------------
     RESOLUCIÓN REAL — vuelca el resultado de la simulación
     -------------------------------------------------------------- */
  function volcar(s, j, m) {
    j.pv = Math.max(0, s.pvJ);
    j.golpesDados = s.golpes;
    j.escudoArcano = s.escudo;
    if (Jugador.tienePasiva(j, 'ultima_voluntad')) j.ultimaVoluntadLista = s.ultimaVoluntad;
    m.pv = Math.max(0, s.pvM);
    m.intercambios = s.intercambios;
  }

  // Un intercambio de verdad. Devuelve el evento para el registro.
  function atacar(j, m) {
    const s = crearEstado(j, m);
    const pvAntes = s.pvJ;
    const ev = ejecutarIntercambio(s);
    volcar(s, j, m);
    ev.danoRecibidoTotal = pvAntes - j.pv;
    return ev;
  }

  /* --------------------------------------------------------------
     ATAQUES ESPECIALES (hechizos y habilidades)
     opciones: { ignoraCoraza, ignoraArmadura, sinRespuesta, esMagia }
     -------------------------------------------------------------- */
  function golpeEspecial(j, m, danoBruto, opciones) {
    opciones = opciones || {};
    const s = crearEstado(j, m);
    const ev = eventoVacio();

    let d = danoBruto;
    if (s.verdugo && s.nivelM < s.nivelJ && !opciones.esMagia) d *= 1.5;
    if (!opciones.ignoraCoraza && tiene(s, 'coraza')) d -= Datos.valorCoraza(s.nivelM);
    d = Math.max(1, Math.round(d));

    s.pvM -= d;
    ev.danoInfligido = d;

    // Los golpes especiales cuerpo a cuerpo sí activan las espinas.
    if (!opciones.esMagia && tiene(s, 'espinas')) {
      const esp = Math.max(1, Math.round(s.danoM * 0.15));
      s.pvJ -= esp;
      ev.espinas = esp;
      comprobarSalvacion(s, ev);
    }

    if (s.pvM <= 0) {
      s.pvM = 0;
      ev.monstruoMuerto = true;
    } else if (!opciones.sinRespuesta) {
      aplicarGolpeMonstruo(s, ev);
      if (s.pvM <= 0) { s.pvM = 0; ev.monstruoMuerto = true; }
      s.intercambios++;
    }

    if (s.pvJ <= 0) ev.jugadorMuerto = true;
    volcar(s, j, m);
    return ev;
  }

  /* Previsualización de un hechizo ofensivo, para el tooltip.
     Todos los golpes especiales ignoran la coraza enemiga (así lo dicen
     sus descripciones), por eso aquí no se resta. */
  function preverHechizo(j, m, hechizo) {
    let d = danoBrutoHechizo(j, hechizo);
    const esMagia = (hechizo.tipo === 'magia' || hechizo.tipo === 'drenar' || hechizo.tipo === 'area');
    if (!esMagia && Jugador.tienePasiva(j, 'verdugo') && m.nivel < j.nivel) d *= 1.5;
    d = Math.max(1, Math.round(d));
    return {
      dano: d,
      mata: d >= m.pv,
      sinRespuesta: hechizo.tipo === 'ataque_sin_respuesta' || esMagia
    };
  }

  // Daño bruto que produce un hechizo antes de mitigaciones.
  function danoBrutoHechizo(j, hechizo) {
    switch (hechizo.tipo) {
      case 'ataque_mult':
      case 'ataque_sin_respuesta':
        return Jugador.dano(j) * hechizo.valor;
      case 'magia':
      case 'drenar':
      case 'area':
        return j.nivel * hechizo.valor + Jugador.bonoEquipo(j, 'dano');
      default:
        return 0;
    }
  }

  /* --------------------------------------------------------------
     Textos de apoyo para la interfaz
     -------------------------------------------------------------- */
  function textoRasgos(m) {
    return m.rasgos.map(r => Datos.RASGOS[r]).filter(Boolean);
  }

  return {
    crearEstado, ejecutarIntercambio,
    preverIntercambio, preverCombateCompleto, preverHechizo,
    atacar, golpeEspecial, danoBrutoHechizo, textoRasgos,
    calcularGolpeJugador, calcularGolpeMonstruo
  };
})();
