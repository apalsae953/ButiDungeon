/* =============================================================
   OBJETOS — Generación procedural de botín
   -------------------------------------------------------------
   Los objetos escalan con el piso, así que bajar es la única
   manera de mejorar el equipo. La calidad (común → legendario)
   multiplica todos los valores.
   ============================================================= */

const Objetos = (() => {
  'use strict';

  // Elige el nombre base según lo hondo que estés.
  function nombreBase(lista, piso) {
    const idx = Math.min(lista.length - 1, Math.floor((piso - 1) / 2));
    return lista[idx];
  }

  function generarArma(piso, clase, azar) {
    const cal = azar.elegirPeso(Datos.CALIDADES);
    const dano = Math.max(1, Math.round((4 + piso * 3) * cal.mult));
    return {
      tipo: 'arma',
      sprite: 'espada',
      nombre: nombreBase(Datos.NOMBRES_ARMA[clase], piso),
      calidad: cal,
      dano: dano,
      armadura: 0,
      pvMax: 0,
      recursoMax: 0
    };
  }

  function generarArmadura(piso, azar) {
    const cal = azar.elegirPeso(Datos.CALIDADES);
    return {
      tipo: 'armadura',
      sprite: 'armadura',
      nombre: nombreBase(Datos.NOMBRES_ARMADURA, piso),
      calidad: cal,
      dano: 0,
      armadura: Math.max(1, Math.round((1 + piso * 0.9) * cal.mult)),
      pvMax: Math.round((6 + piso * 5) * cal.mult),
      recursoMax: 0
    };
  }

  function generarAmuleto(piso, azar) {
    const cal = azar.elegirPeso(Datos.CALIDADES);
    const efecto = azar.elegir(Datos.EFECTOS_AMULETO);
    const obj = {
      tipo: 'amuleto',
      sprite: 'amuleto',
      nombre: nombreBase(Datos.NOMBRES_AMULETO, piso) + ' ' + efecto.nombre,
      calidad: cal,
      dano: 0, armadura: 0, pvMax: 0, recursoMax: 0
    };
    switch (efecto.id) {
      case 'pv':       obj.pvMax      = Math.round((10 + piso * 7) * cal.mult);   break;
      case 'dano':     obj.dano       = Math.max(1, Math.round((2 + piso * 1.6) * cal.mult)); break;
      case 'armadura': obj.armadura   = Math.max(1, Math.round((1 + piso * 0.6) * cal.mult)); break;
      case 'recurso':  obj.recursoMax = Math.round((4 + piso * 3) * cal.mult);    break;
    }
    return obj;
  }

  // Genera un objeto de equipo al azar (arma / armadura / amuleto).
  function generarEquipo(piso, clase, azar) {
    const r = azar.siguiente();
    if (r < 0.40) return generarArma(piso, clase, azar);
    if (r < 0.78) return generarArmadura(piso, azar);
    return generarAmuleto(piso, azar);
  }

  /* Puntuación bruta de un objeto: sirve para decidir si el nuevo
     hallazgo mejora al que llevas puesto. Ponderamos el daño por
     encima del resto porque es lo que más acorta los combates. */
  function poder(obj) {
    if (!obj) return -1;
    return obj.dano * 3 + obj.armadura * 4 + obj.pvMax * 0.5 + obj.recursoMax * 0.4;
  }

  // Texto resumido de los bonos, para el panel y el registro.
  function resumen(obj) {
    if (!obj) return '—';
    const partes = [];
    if (obj.dano)       partes.push('+' + obj.dano + ' DAÑO');
    if (obj.armadura)   partes.push('+' + obj.armadura + ' ARM');
    if (obj.pvMax)      partes.push('+' + obj.pvMax + ' PV');
    if (obj.recursoMax) partes.push('+' + obj.recursoMax + ' REC');
    return partes.join('  ') || '—';
  }

  return { generarArma, generarArmadura, generarAmuleto, generarEquipo, poder, resumen };
})();
