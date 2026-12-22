/* =============================================================
   AZAR — Generador pseudoaleatorio con semilla (mulberry32)
   -------------------------------------------------------------
   El combate del juego es 100% determinista; el azar SOLO se usa
   para generar el mapa y el botín. Al ir con semilla, una misma
   semilla produce siempre la misma mazmorra: se pueden compartir
   partidas y repetir una carrera exacta.
   ============================================================= */

class Azar {
  constructor(semilla) {
    this.semillaInicial = semilla >>> 0;
    this.estado = semilla >>> 0;
  }

  // Devuelve un flotante en [0, 1)
  siguiente() {
    this.estado |= 0;
    this.estado = (this.estado + 0x6D2B79F5) | 0;
    let t = Math.imul(this.estado ^ (this.estado >>> 15), 1 | this.estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Entero en [min, max] ambos incluidos
  entero(min, max) {
    return min + Math.floor(this.siguiente() * (max - min + 1));
  }

  // Elemento aleatorio de un array
  elegir(lista) {
    return lista[Math.floor(this.siguiente() * lista.length)];
  }

  // Elemento aleatorio ponderado por la propiedad `peso`
  elegirPeso(lista) {
    let total = 0;
    for (const el of lista) total += (el.peso || 1);
    let tirada = this.siguiente() * total;
    for (const el of lista) {
      tirada -= (el.peso || 1);
      if (tirada <= 0) return el;
    }
    return lista[lista.length - 1];
  }

  // Baraja in-place (Fisher-Yates)
  barajar(lista) {
    for (let i = lista.length - 1; i > 0; i--) {
      const j = Math.floor(this.siguiente() * (i + 1));
      [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    return lista;
  }

  // true con la probabilidad indicada (0..1)
  suerte(p) {
    return this.siguiente() < p;
  }
}

// Convierte un texto en una semilla numérica estable.
Azar.semillaDesdeTexto = function (texto) {
  let h = 1779033703 ^ texto.length;
  for (let i = 0; i < texto.length; i++) {
    h = Math.imul(h ^ texto.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
};

// Semilla legible de 6 caracteres para mostrar y compartir.
Azar.semillaAleatoria = function () {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += abc[Math.floor(Math.random() * abc.length)];
  return s;
};
