/* =============================================================
   SPRITES — Pixel art 16x16 dibujado por código
   -------------------------------------------------------------
   Cada sprite es un array de 16 cadenas de 16 caracteres.
   Cada carácter es un índice de la paleta PALETA (abajo).
   El punto '.' significa píxel transparente.

   Los sprites se rasterizan una sola vez a un canvas fuera de
   pantalla y luego se pintan escalados con suavizado desactivado,
   que es lo que da el aspecto retro nítido.

   >>> ¿QUIERES USAR TUS PROPIOS PNG (OpenArt y similares)?
   Busca la constante SUSTITUCIONES más abajo en este mismo fichero.
   Es lo único que hay que tocar: el resto del juego no se entera.
   ============================================================= */

const Sprites = (() => {
  'use strict';

  // --- Paleta compartida ------------------------------------------------
  const PALETA = {
    '0': '#14100f', // contorno negro
    '1': '#221e1a', // gris casi negro
    '2': '#41403c', // gris oscuro
    '3': '#6a675f', // gris medio
    '4': '#9d978a', // gris claro (acero)
    '5': '#eae3d2', // blanco hueso
    '6': '#3d2b1c', // marrón oscuro
    '7': '#6b4a2b', // marrón
    '8': '#a8763f', // marrón claro (madera)
    '9': '#e8b07a', // piel
    'a': '#b5703f', // piel en sombra
    'b': '#5a1f1f', // rojo oscuro
    'c': '#a83232', // rojo
    'd': '#e0653a', // naranja
    'e': '#f2c14e', // amarillo / oro
    'f': '#1f2f52', // azul oscuro
    'g': '#35589e', // azul
    'h': '#74b4e8', // azul claro
    'i': '#2a1a3d', // morado oscuro
    'j': '#5c3a8f', // morado
    'k': '#9a6fd6', // morado claro
    'l': '#1e3d22', // verde oscuro
    'm': '#3f7a33', // verde
    'n': '#6fb04a', // verde claro
    'o': '#d8cba0', // hueso
    'p': '#a1936c', // hueso en sombra
    'q': '#2aa9a0', // cian (limo)
    'r': '#ffffff'  // blanco puro
  };

  // --- Definiciones -----------------------------------------------------
  const DEFS = {};

  DEFS.guerrero = [
    '................',
    '.....666666.....',
    '....66666666....',
    '....69999996....',
    '....69099096....',
    '....69999996....',
    '.....9aaaa9.....',
    '...4444444444...',
    '...4333333334...',
    '..c4333cc3334c..',
    '..c4333cc3334c..',
    '...4333333334...',
    '....22....22....',
    '....22....22....',
    '...666....666...',
    '................'
  ];

  DEFS.mago = [
    '................',
    '.......j........',
    '......jjj.......',
    '.....jjjjj......',
    '....jjjjjjj.....',
    '...jjjeeejjj....',
    '....09999990....',
    '....09099090....',
    '.....999999.....',
    '.....055550.....',
    '...f05555550f...',
    '..fhf555555fhf..',
    '..fhf055550fhf..',
    '...ff055550ff...',
    '....ffffffff....',
    '.....ffffff.....'
  ];

  DEFS.goblin = [
    '................',
    '................',
    '..m0........0m..',
    '..mm0......0mm..',
    '...mm0mmmm0mm...',
    '....0mnnnnm0....',
    '....0n5nn5n0....',
    '....0n0nn0n0....',
    '....0nnnnnn0....',
    '.....0mmmm0.....',
    '....0nmmmmn0....',
    '...0nmmmmmmn0...',
    '...0mm0mm0mm0...',
    '....0m0..0m0....',
    '....00....00....',
    '................'
  ];

  DEFS.esqueleto = [
    '................',
    '................',
    '.....000000.....',
    '....0oooooo0....',
    '....o00oo00o....',
    '....oooooooo....',
    '....o0o00o0o....',
    '.....oooooo.....',
    '......0oo0......',
    '...oooooooooo...',
    '...o0o0oo0o0o...',
    '...o0o0oo0o0o...',
    '....oooooooo....',
    '....0oo..oo0....',
    '....0oo..oo0....',
    '...ooo....ooo...'
  ];

  DEFS.orco = [
    '................',
    '.....llllll.....',
    '....llmmmmll....',
    '....lm5mm5ml....',
    '....lm0mm0ml....',
    '....lmmmmmml....',
    '....l5mmmm5l....',
    '.....lmmmml.....',
    '...7mmmmmmmm7...',
    '..77mmmmmmmm77..',
    '..7mmm7777mmm7..',
    '..7mmmmmmmmmm7..',
    '...mmmmmmmmmm...',
    '...mmm0..0mmm...',
    '...666....666...',
    '................'
  ];

  DEFS.limo = [
    '................',
    '................',
    '................',
    '......qqqq......',
    '.....qqqqqq.....',
    '....qqqqqqqq....',
    '....q5qqqq5q....',
    '....q0qqqq0q....',
    '...qqqqqqqqqq...',
    '...qqqqqqqqqq...',
    '..qqqqqqqqqqqq..',
    '..qqqq5555qqqq..',
    '..qqqqqqqqqqqq..',
    '..0qqqqqqqqqq0..',
    '..000000000000..',
    '................'
  ];

  DEFS.murcielago = [
    '................',
    '................',
    '................',
    '.ii..........ii.',
    'iiii........iiii',
    'iiiii..ii..iiiii',
    '..iiiiiiiiiiii..',
    '..iii0iiii0iii..',
    '.....ic00ci.....',
    '.....i0ii0i.....',
    '......iiii......',
    '.......ii.......',
    '................',
    '................',
    '................',
    '................'
  ];

  DEFS.espectro = [
    '................',
    '.....jjjjjj.....',
    '....jjjjjjjj....',
    '...jjkkkkkkjj...',
    '...jk0kkkk0kj...',
    '...jkkkkkkkkj...',
    '...jjkkkkkkjj...',
    '....jjkkkkjj....',
    '...jjjkkkkjjj...',
    '..jjjjkkkkjjjj..',
    '..jjjjjjjjjjjj..',
    '...jjjjjjjjjj...',
    '...j..j..j..j...',
    '................',
    '................',
    '................'
  ];

  DEFS.demonio = [
    '................',
    '..b..........b..',
    '..bb........bb..',
    '...bbccccccbb...',
    '....cccccccc....',
    '....ceccccec....',
    '....c0cccc0c....',
    '....cccccccc....',
    '.....c5555c.....',
    '.....cccccc.....',
    '...bccccccccb...',
    '..bbccccccccbb..',
    '..bccccccccccb..',
    '...cccccccccc...',
    '...bb0....0bb...',
    '................'
  ];

  DEFS.golem = [
    '................',
    '................',
    '...2222222222...',
    '..233333333332..',
    '..23h333333h32..',
    '..233333333332..',
    '..223333333322..',
    '...2333333332...',
    '.22333333333322.',
    '.22h33333333h22.',
    '.22333333333322.',
    '..223333333322..',
    '...2222222222...',
    '...222....222...',
    '...222....222...',
    '................'
  ];

  // --- Jefes ------------------------------------------------------------
  DEFS.dragon = [
    '................',
    '..b..........b..',
    '..bb...cc...bb..',
    '..bbb.cccc.bbb..',
    '..bbbcceeccbbb..',
    '..bbbc0cc0cbbb..',
    '..bbbcc55ccbbb..',
    '..bbb.cccc.bbb..',
    '...bb.cccc.bb...',
    '......cccc......',
    '.....cccccc.....',
    '....ccddddcc....',
    '....ccddddcc....',
    '.....cccccc.....',
    '....cc....cc....',
    '...bbb....bbb...'
  ];

  DEFS.liche = [
    '................',
    '....e.e..e.e....',
    '....eeeeeeee....',
    '.....oooooo.....',
    '....o00oo00o....',
    '....oooooooo....',
    '....o0o00o0o....',
    '.....oooooo.....',
    '...jjjjoojjjj...',
    '..jjkjjoojjkjj..',
    '..jjjjjjjjjjjj..',
    '..jjjkkkkkkjjj..',
    '...jjjjjjjjjj...',
    '...jjjjjjjjjj...',
    '....jjjjjjjj....',
    '................'
  ];

  DEFS.minotauro = [
    '................',
    '..5..........5..',
    '..55........55..',
    '...5577777755...',
    '....77888877....',
    '....78c88c87....',
    '....78800887....',
    '.....888888.....',
    '...7788888877...',
    '..777888888777..',
    '..777788887777..',
    '..777777777777..',
    '...7777777777...',
    '...777....777...',
    '...666....666...',
    '................'
  ];

  DEFS.titan = [
    '................',
    '...dddddddddd...',
    '..dccccccccccd..',
    '..dcceeeeeeccd..',
    '..dce000000ecd..',
    '..dcee0dd0eecd..',
    '..dcceeddeeccd..',
    '...dcceeeeccd...',
    '..dddccccccddd..',
    '.dceeecccceeecd.',
    '.dcceeecceeeccd.',
    '.dccceeeeeecccd.',
    '..dcccccccccd...',
    '..ddd......ddd..',
    '..ccc......ccc..',
    '................'
  ];

  // --- Objetos y decorados ---------------------------------------------
  DEFS.espada = [
    '................',
    '.............44.',
    '............454.',
    '...........4544.',
    '..........4544..',
    '.........4544...',
    '........4544....',
    '.......4544.....',
    '......4544......',
    '.....e544.......',
    '....ee44........',
    '...eee..........',
    '..e6ee..........',
    '..6666..........',
    '...66...........',
    '................'
  ];

  DEFS.armadura = [
    '................',
    '................',
    '...44......44...',
    '..4444....4444..',
    '..443344443344..',
    '..443333333344..',
    '..443333333344..',
    '..4433cccc3344..',
    '..443333333344..',
    '...4333333334...',
    '...4333333334...',
    '....43333334....',
    '....44444444....',
    '................',
    '................',
    '................'
  ];

  DEFS.amuleto = [
    '................',
    '................',
    '....4......4....',
    '.....4....4.....',
    '......4..4......',
    '.......44.......',
    '......eeee......',
    '.....ee00ee.....',
    '....ee0cc0ee....',
    '....e0cccc0e....',
    '....e0cccc0e....',
    '....ee0cc0ee....',
    '.....ee00ee.....',
    '......eeee......',
    '................',
    '................'
  ];

  DEFS.pocion_vida = [
    '................',
    '................',
    '......6666......',
    '......6..6......',
    '......6..6......',
    '.....66..66.....',
    '.....6cccc6.....',
    '....6cccccc6....',
    '...6cccccccc6...',
    '...6c5cccccc6...',
    '...6cccccccc6...',
    '...6cccccccc6...',
    '....66666666....',
    '................',
    '................',
    '................'
  ];

  DEFS.cofre = [
    '................',
    '................',
    '...8888888888...',
    '..877777777778..',
    '..8777eeee7778..',
    '..877777777778..',
    '.88888888888888.',
    '.86666666666668.',
    '.86777777777768.',
    '.867777ee777768.',
    '.86777777777768.',
    '.86666666666668.',
    '.88888888888888.',
    '................',
    '................',
    '................'
  ];

  DEFS.pergamino = [
    '................',
    '................',
    '...oooooooooo...',
    '..oooooooooooo..',
    '..o5555555555o..',
    '..o5666666665o..',
    '..o5555555555o..',
    '..o5666666665o..',
    '..o5555555555o..',
    '..o5666666665o..',
    '..o5555555555o..',
    '..oooooooooooo..',
    '...oooooooooo...',
    '................',
    '................',
    '................'
  ];

  DEFS.cristal_vida = [
    '................',
    '................',
    '.......nn.......',
    '......nnnn......',
    '.....nnnnnn.....',
    '....nnmmmmnn....',
    '....nmmmmmmn....',
    '....nmmmmmmn....',
    '....nmmmmmmn....',
    '.....mmmmmm.....',
    '.....lmmmml.....',
    '......lmml......',
    '.......ll.......',
    '................',
    '................',
    '................'
  ];

  DEFS.portal = [
    '................',
    '................',
    '.....hhhhhh.....',
    '...hhhffffhhh...',
    '..hhffggggffhh..',
    '.hhffgghhggffhh.',
    '.hffgghhhhggffh.',
    '.hffghhrrhhgffh.',
    '.hffghhrrhhgffh.',
    '.hffgghhhhggffh.',
    '.hhffgghhggffhh.',
    '..hhffggggffhh..',
    '...hhhffffhhh...',
    '.....hhhhhh.....',
    '................',
    '................'
  ];

  DEFS.calavera = [
    '................',
    '................',
    '................',
    '.....000000.....',
    '....0oooooo0....',
    '...ooo0oo0ooo...',
    '...oo0cccc0oo...',
    '...oooooooooo...',
    '....oo0oo0oo....',
    '....o0o00o0o....',
    '.....oooooo.....',
    '......0000......',
    '................',
    '................',
    '................',
    '................'
  ];

  // --- Recoloreado ------------------------------------------------------
  // Genera variantes sin tener que redibujar el sprite entero.
  function recolorear(def, mapa) {
    return def.map(fila =>
      fila.split('').map(ch => (mapa[ch] !== undefined ? mapa[ch] : ch)).join('')
    );
  }

  DEFS.pocion_mana  = recolorear(DEFS.pocion_vida,  { c: 'h', '5': 'r' });
  DEFS.cristal_mana = recolorear(DEFS.cristal_vida, { n: 'h', m: 'g', l: 'f' });
  DEFS.ogro         = recolorear(DEFS.orco,         { m: '8', l: '7', '5': 'o' });
  DEFS.rata         = recolorear(DEFS.murcielago,   { i: '7', c: 'c' });
  // Respaldo del Rey Goblin: si su PNG no carga, al menos se ve un orco
  // coronado en vez de un hueco.
  DEFS.rey_goblin   = recolorear(DEFS.orco,         { '7': 'e', '5': 'e' });

  /* Respaldos dibujados por código para los sprites que ahora usan PNG.
     Si un fichero falla al cargar se ve esto en vez de un hueco. */
  DEFS.zombi           = recolorear(DEFS.esqueleto, { o: 'm', '0': 'l' });
  DEFS.asesino         = recolorear(DEFS.espectro,  { j: '1', k: '2' });
  DEFS.aprendiz_mago   = recolorear(DEFS.mago,      { f: 'i', h: 'j', j: 'i' });
  DEFS.cria_dragon     = recolorear(DEFS.dragon,    { c: 'g', b: 'f', d: 'h' });
  DEFS.ciclista        = recolorear(DEFS.guerrero,  { '4': 'g', '3': 'f' });
  DEFS.guerrero_oscuro = recolorear(DEFS.guerrero,  { '4': '2', '3': '1', c: 'b' });
  DEFS.mago_oscuro     = recolorear(DEFS.mago,      { f: '1', h: 'j', j: '0', '5': '3' });
  DEFS.elfo_oscuro     = recolorear(DEFS.espectro,  { j: 'i', k: 'j' });
  DEFS.rey_demonio     = recolorear(DEFS.demonio,   { c: 'b', b: '0', e: 'c' });

  // --- Rasterización ----------------------------------------------------
  const cache = {};

  function rasterizar(def) {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const g = c.getContext('2d');
    for (let y = 0; y < 16; y++) {
      const fila = def[y] || '';
      for (let x = 0; x < 16; x++) {
        const ch = fila[x];
        if (!ch || ch === '.') continue;
        const color = PALETA[ch];
        if (!color) continue;
        g.fillStyle = color;
        g.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }

  function obtener(nombre) {
    if (cache[nombre]) return cache[nombre];
    const def = DEFS[nombre];
    if (!def) return null;
    cache[nombre] = rasterizar(def);
    return cache[nombre];
  }

  /* Dibuja un sprite escalado y sin suavizar.
     ctx debe tener imageSmoothingEnabled = false. */
  function dibujar(ctx, nombre, x, y, tam, alfa) {
    const img = obtener(nombre);
    if (!img) return;
    if (alfa !== undefined && alfa < 1) {
      ctx.save();
      ctx.globalAlpha = alfa;
      ctx.drawImage(img, Math.round(x), Math.round(y), tam, tam);
      ctx.restore();
    } else {
      ctx.drawImage(img, Math.round(x), Math.round(y), tam, tam);
    }
  }

  /* Silueta monocroma: se usa para las sombras proyectadas. */
  function dibujarSilueta(ctx, nombre, x, y, tam, color, alfa) {
    const img = obtener(nombre);
    if (!img) return;
    const temp = document.createElement('canvas');
    temp.width = 16;
    temp.height = 16;
    const g = temp.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, 16, 16);
    ctx.save();
    ctx.globalAlpha = alfa === undefined ? 1 : alfa;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(temp, Math.round(x), Math.round(y), tam, tam);
    ctx.restore();
  }

  /* ==============================================================
     SUSTITUCIÓN POR IMÁGENES REALES
     --------------------------------------------------------------
     Para usar tus propios PNG (los que generes en OpenArt u otra
     herramienta) solo tienes que añadirlos aquí:

       'goblin': 'assets/sprites/goblin.png',

     Recomendaciones para que encajen con el resto:
       · PNG cuadrado con FONDO TRANSPARENTE
       · 16x16, 32x32 o 64x64 px (potencias de 2 = escalado nítido)
       · el bicho centrado y "de pie" sobre el borde inferior

     Los nombres válidos son las claves de DEFS: guerrero, mago,
     rata, goblin, esqueleto, murcielago, limo, orco, espectro, ogro,
     golem, demonio, minotauro, liche, dragon, titan, rey_goblin, espada,
     armadura, amuleto, pocion_vida, pocion_mana, cofre, pergamino,
     cristal_vida, cristal_mana, portal, calavera.

     No hace falta tocar nada más: el juego los usa tanto en el mapa
     como en el panel lateral y en los menús.
     ============================================================== */
  const SUSTITUCIONES = {
    // --- Jugadores ---
    'guerrero':      'assets/sprites/guerrero.png',
    'mago':          'assets/sprites/mago.png',
    // --- Monstruos ---
    'rata':          'assets/sprites/rata.png',
    'goblin':        'assets/sprites/goblin.png',
    'murcielago':    'assets/sprites/murcielago.png',
    'esqueleto':     'assets/sprites/esqueleto.png',
    'zombi':         'assets/sprites/zombi.png',
    'orco':          'assets/sprites/orco.png',
    'asesino':       'assets/sprites/asesino.png',
    'limo':          'assets/sprites/limo.png',
    'aprendiz_mago': 'assets/sprites/aprendiz_mago.png',
    'cria_dragon':   'assets/sprites/cria_dragon.png',
    'espectro':      'assets/sprites/espectro.png',
    'ciclista':      'assets/sprites/ciclista.png',
    'ogro':          'assets/sprites/ogro.png',
    'golem':         'assets/sprites/golem.png',
    'demonio':       'assets/sprites/demonio.png',
    // --- Jefes (uno por piso, en este orden) ---
    'rey_goblin':      'assets/sprites/rey_goblin.png',
    'dragon':          'assets/sprites/dragon.png',
    'guerrero_oscuro': 'assets/sprites/guerrero_oscuro.png',
    'mago_oscuro':     'assets/sprites/mago_oscuro.png',
    'elfo_oscuro':     'assets/sprites/elfo_oscuro.png',
    'rey_demonio':     'assets/sprites/rey_demonio.png',
    // --- Objetos ---
    'espada':        'assets/sprites/espada.png',
    'armadura':      'assets/sprites/armadura.png',
    'amuleto':       'assets/sprites/amuleto.png',
    'pocion_vida':   'assets/sprites/pocion_vida.png',
    'pocion_mana':   'assets/sprites/pocion_mana.png',
    'cristal_vida':  'assets/sprites/cristal_vida.png',
    'cristal_mana':  'assets/sprites/cristal_mana.png',
    'cofre':         'assets/sprites/cofre.png',
    'portal':        'assets/sprites/portal.png',
    'pergamino':     'assets/sprites/pergamino.png',
    'calavera':      'assets/sprites/calavera.png',
    // Sin imagen todavía (siguen dibujados por código, y solo se usan
    // como icono de dos pasivas): 'minotauro', 'titan'
  };

  /* Sustituye un sprite suelto por un PNG externo. */
  function cargarImagen(nombre, ruta) {
    return new Promise(resolver => {
      const img = new Image();
      img.onload = () => { cache[nombre] = img; resolver(true); };
      img.onerror = () => {
        console.warn('[Sprites] No se pudo cargar "' + ruta + '"; se usa el pixel art de código.');
        resolver(false);
      };
      img.src = ruta;
    });
  }

  /* Carga todas las SUSTITUCIONES antes de que se dibuje nada.
     Si una imagen falla, se sigue usando el sprite dibujado por
     código, así que el juego nunca se queda en blanco. */
  function precargar() {
    const nombres = Object.keys(SUSTITUCIONES);
    if (!nombres.length) return Promise.resolve(0);
    return Promise.all(nombres.map(n => cargarImagen(n, SUSTITUCIONES[n])))
      .then(res => res.filter(Boolean).length);
  }

  /* Pinta un sprite dentro de un <canvas> del DOM (retratos del panel). */
  function pintarEnCanvas(canvas, nombre, escala) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const tam = 16 * escala;
    const x = Math.round((canvas.width - tam) / 2);
    const y = Math.round((canvas.height - tam) / 2);
    dibujar(ctx, nombre, x, y, tam);
  }

  return { PALETA, DEFS, SUSTITUCIONES, obtener, dibujar, dibujarSilueta,
           cargarImagen, precargar, pintarEnCanvas, recolorear };
})();
