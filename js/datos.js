/* =============================================================
   DATOS — Catálogo del juego y fórmulas de balance
   -------------------------------------------------------------
   Todo el juego es DETERMINISTA: el azar solo interviene en la
   generación del mapa (con semilla), nunca en el combate.
   Si aquí cambias un número, cambia el equilibrio de la partida.
   ============================================================= */

const Datos = (() => {
  'use strict';

  /* ---------------------------------------------------------------
     RASGOS DE MONSTRUO
     Modifican el combate de forma predecible. Se muestran siempre
     en el tooltip para que el jugador pueda calcular antes de pegar.
     --------------------------------------------------------------- */
  const RASGOS = {
    rapido:      { nombre: 'Rápido',      desc: 'Golpea ANTES que tú en cada intercambio.' },
    etereo:      { nombre: 'Etéreo',      desc: 'Su daño ignora por completo tu armadura.' },
    coraza:      { nombre: 'Coraza',      desc: 'Reduce el daño físico que recibe.' },
    torpe:       { nombre: 'Torpe',       desc: 'Solo contraataca en los intercambios impares.' },
    vampirico:   { nombre: 'Vampírico',   desc: 'Se cura la mitad del daño que te hace.' },
    espinas:     { nombre: 'Espinas',     desc: 'Te hiere cada vez que le golpeas cuerpo a cuerpo.' },
    regenerador: { nombre: 'Regenerador', desc: 'Recupera vida cada vez que te alejas de él.' },
    ardiente:    { nombre: 'Ardiente',    desc: 'Hace +50% de daño si estás por debajo de media vida.' },
    frenetico:   { nombre: 'Frenético',   desc: 'Cuanta menos vida le queda, más daño hace.' }
  };

  /* ---------------------------------------------------------------
     MONSTRUOS — mulPV / mulDano multiplican la curva base.
     ---------------------------------------------------------------
     `pisoMin` escalona la aparición: en el piso 1 solo hay tres tipos y
     van entrando los demás conforme bajas, sin que dejen de salir los
     antiguos. Así cada cueva trae alguna cara nueva. */
  const MONSTRUOS = [
    { id: 'rata',         nombre: 'Rata Gigante',    sprite: 'rata',         mulPV: 0.55, mulDano: 0.70, rasgos: ['rapido'],                pisoMin: 1, peso: 11 },
    { id: 'goblin',       nombre: 'Goblin',          sprite: 'goblin',       mulPV: 0.80, mulDano: 0.90, rasgos: [],                        pisoMin: 1, peso: 13 },
    { id: 'murcielago',   nombre: 'Murciélago',      sprite: 'murcielago',   mulPV: 0.60, mulDano: 0.85, rasgos: ['rapido'],                pisoMin: 1, peso: 10 },
    { id: 'esqueleto',    nombre: 'Esqueleto',       sprite: 'esqueleto',    mulPV: 0.90, mulDano: 1.00, rasgos: ['torpe'],                 pisoMin: 2, peso: 12 },
    { id: 'zombi',        nombre: 'Zombi',           sprite: 'zombi',        mulPV: 1.35, mulDano: 0.80, rasgos: ['torpe'],                 pisoMin: 2, peso: 10 },
    { id: 'orco',         nombre: 'Orco',            sprite: 'orco',         mulPV: 1.15, mulDano: 1.10, rasgos: [],                        pisoMin: 3, peso: 12 },
    { id: 'asesino',      nombre: 'Asesino',         sprite: 'asesino',      mulPV: 0.70, mulDano: 1.30, rasgos: ['rapido'],                pisoMin: 3, peso: 9 },
    { id: 'limo',         nombre: 'Limo Ácido',      sprite: 'limo',         mulPV: 1.45, mulDano: 0.65, rasgos: ['coraza'],                pisoMin: 4, peso: 9 },
    { id: 'aprendiz_mago',nombre: 'Aprendiz Oscuro', sprite: 'aprendiz_mago',mulPV: 0.75, mulDano: 1.15, rasgos: ['etereo'],                pisoMin: 4, peso: 10 },
    { id: 'cria_dragon',  nombre: 'Cría de Dragón',  sprite: 'cria_dragon',  mulPV: 1.10, mulDano: 1.20, rasgos: ['ardiente'],              pisoMin: 5, peso: 9 },
    { id: 'espectro',     nombre: 'Espectro',        sprite: 'espectro',     mulPV: 0.75, mulDano: 1.15, rasgos: ['etereo'],                pisoMin: 5, peso: 8 },
    { id: 'ciclista',     nombre: 'Ciclista Perdido',sprite: 'ciclista',     mulPV: 0.85, mulDano: 0.95, rasgos: ['rapido', 'torpe'],       pisoMin: 6, peso: 5 },
    { id: 'ogro',         nombre: 'Ogro',            sprite: 'ogro',         mulPV: 1.60, mulDano: 1.35, rasgos: ['torpe'],                 pisoMin: 6, peso: 9 },
    { id: 'golem',        nombre: 'Gólem',           sprite: 'golem',        mulPV: 1.70, mulDano: 1.00, rasgos: ['coraza', 'espinas'],     pisoMin: 7, peso: 8 },
    { id: 'demonio',      nombre: 'Demonio',         sprite: 'demonio',      mulPV: 1.10, mulDano: 1.30, rasgos: ['ardiente', 'vampirico'], pisoMin: 8, peso: 8 }
  ];

  /* ---------------------------------------------------------------
     JEFES
     ---------------------------------------------------------------
     El orden marca los pisos 1, 2, 3... y luego el ciclo vuelve a
     empezar, cada vuelta más duro. El primero es el más llevadero a
     propósito, para no espantar al jugador en la primera cueva.

     `secuaces` da tema a la cueva: multiplica cuánto salen esos
     monstruos en su piso, y los deja entrar aunque aún no tocaran por
     `pisoMin`. Los demás siguen apareciendo, solo que menos.
     El multiplicador va por bicho: el orco es bastante más duro que el
     goblin, así que en la Guarida Goblin manda el goblin y el orco solo
     asoma. */
  const JEFES = [
    { id: 'rey_goblin',      nombre: 'Grukk, Rey Goblin',       sprite: 'rey_goblin',      mulPV: 1.85, mulDano: 1.00,
      rasgos: ['espinas'],                        cueva: 'Guarida Goblin',   secuaces: { goblin: 3.5, orco: 1.6 } },
    { id: 'dragon',          nombre: 'Zafirath, Ala de Hielo',  sprite: 'dragon',          mulPV: 2.10, mulDano: 1.10,
      rasgos: ['ardiente', 'coraza'],             cueva: 'Nido del Dragón',  secuaces: { cria_dragon: 3.4, murcielago: 2.2 } },
    { id: 'guerrero_oscuro', nombre: 'Vharn, Guerrero Oscuro',  sprite: 'guerrero_oscuro', mulPV: 2.25, mulDano: 1.05,
      rasgos: ['rapido', 'espinas'],              cueva: 'Cripta de Huesos', secuaces: { esqueleto: 3.2, zombi: 2.8 } },
    { id: 'mago_oscuro',     nombre: 'Nerezza, Voz del Vacío',  sprite: 'mago_oscuro',     mulPV: 2.05, mulDano: 1.15,
      rasgos: ['etereo', 'regenerador'],          cueva: 'Sanctasanctórum',  secuaces: { aprendiz_mago: 3.2, espectro: 3.0 } },
    { id: 'elfo_oscuro',     nombre: 'Sylth, Elfo Oscuro',      sprite: 'elfo_oscuro',     mulPV: 2.40, mulDano: 1.25,
      rasgos: ['coraza', 'torpe', 'frenetico'],   cueva: 'Bosque Sombrío',   secuaces: { asesino: 3.2, murcielago: 2.0 } },
    { id: 'rey_demonio',     nombre: 'Baalgor, Rey Demonio',    sprite: 'rey_demonio',     mulPV: 2.55, mulDano: 1.20,
      rasgos: ['ardiente', 'vampirico'],          cueva: 'Foso Infernal',    secuaces: { demonio: 3.4, cria_dragon: 2.4 } }
  ];

  /* Catálogo de monstruos de un piso: los que ya tocan por profundidad,
     más los secuaces del jefe (que entran aunque no tocaran) con el
     triple de peso para que la cueva se note del tema del jefe. */
  function catalogoPiso(piso, defJefe) {
    const secuaces = (defJefe && defJefe.secuaces) || {};
    const lista = MONSTRUOS.filter(d => d.pisoMin <= piso || secuaces[d.id]);
    return lista.map(d => Object.assign({}, d, {
      peso: Math.max(1, Math.round(d.peso * (secuaces[d.id] || 1)))
    }));
  }

  /* ---------------------------------------------------------------
     VIGILIA — el coste de explorar
     ---------------------------------------------------------------
     Sin esto el juego no tiene decisiones: destapar es curación,
     botín y experiencia gratis, así que limpiar el 100% del piso es
     siempre lo óptimo y no hay nada que pensar.

     Con la Vigilia, cada casilla que destapas por encima de un
     umbral fortalece a TODO lo que aún no has descubierto y, sobre
     todo, al jefe. Cuanto más saqueas, peor te espera el final.
     Ahí está la decisión central de la partida.
     --------------------------------------------------------------- */
  const VIGILIA_UMBRAL = 0.25;   // % del piso que puedes destapar gratis
  const VIGILIA_PASO   = 0.007;  // cuánto se fortalecen por casilla extra
  const VIGILIA_TOPE   = 2.6;    // techo, para que nunca sea imposible

  /* Calibrado sobre un piso de ~163 casillas:
       explorar el 55%  -> x1,34   (coste notable, asumible)
       explorar el 75%  -> x1,57   (te lo estás jugando)
       explorar el 100% -> x1,85   (el jefe casi el doble de fuerte)
     Con un paso más alto el jefe se vuelve imposible en cuanto saqueas
     un poco, y entonces la decisión desaparece por el otro lado. */
  function multVigilia(reveladas, totalSuelo) {
    const gratis = Math.round(totalSuelo * VIGILIA_UMBRAL);
    return Math.min(VIGILIA_TOPE, 1 + VIGILIA_PASO * Math.max(0, reveladas - gratis));
  }

  /* ---------------------------------------------------------------
     TRAMPAS
     ---------------------------------------------------------------
     Destapar a ciegas tiene que doler de vez en cuando: si no, andar
     por el mapa es curación garantizada. El daño es exacto y se ve
     en el registro; lo desconocido es DÓNDE están, no cuánto hacen.
     --------------------------------------------------------------- */
  const TRAMPAS = [
    { id: 'puas',   nombre: 'Trampa de Púas',    sprite: 'espada',       peso: 40,
      desc: 'Pierdes vida de golpe.' },
    { id: 'drenaje',nombre: 'Runa Agotadora',    sprite: 'pergamino',    peso: 28,
      desc: 'Te vacía buena parte del recurso.' },
    { id: 'alarma', nombre: 'Alarma de la Cripta',sprite: 'calavera',    peso: 20,
      desc: 'Despierta la mazmorra de golpe: la Vigilia sube mucho.' }
  ];

  // Daño de una trampa de púas, en % de tu vida máxima.
  function danoTrampa(piso) {
    return 0.16 + 0.004 * (piso - 1);
  }

  /* ---------------------------------------------------------------
     CURVAS DE MONSTRUO
     Crecen algo más rápido que las del jugador, así que subir de
     nivel siempre importa. La escala por piso mantiene la tensión
     en pisos altos aunque el jugador vaya sobrado de nivel.
     --------------------------------------------------------------- */
  /* IMPORTANTE: estas curvas son LINEALES a propósito, porque las del
     jugador también lo son (danoBase + danoNivel*(nivel-1)). Si aquí se
     usa una curva cuadrática, a partir del nivel 7-8 los monstruos se
     vuelven materialmente inmatables por mucho que subas de nivel.

     Calibrado sobre un jugador SIN equipo de su mismo nivel:
       · matar a un monstruo normal cuesta 3-4 golpes
       · aguantas 7-9 golpes suyos
     Es decir, una pelea a cara descubierta te cuesta media barra. */
  /* REGLA CLAVE: los multiplicadores de profundidad y de Vigilia suben la
     VIDA de los monstruos, nunca su daño.

     Si multiplican las dos cosas a la vez, con un multiplicador M hacen
     falta 3,45·M golpes para matar y aguantas 5,9/M, así que en cuanto
     M pasa de ~1,31 NINGUNA pelea a tu nivel es ganable y la partida se
     rompe de golpe. Subiendo solo la vida, la profundidad se convierte
     en desgaste (peleas largas que te vacían) en vez de en muerte
     instantánea: sigues pudiendo pegar y retirarte. */
  function pvMonstruo(nivel, mulPV, piso, vigilia) {
    const base = 16 + 12 * (nivel - 1);
    return Math.max(1, Math.round(base * mulPV * escalaPiso(piso) * (vigilia || 1)));
  }

  // El daño depende SOLO del nivel: es lo que mantiene el combate legible.
  function danoMonstruo(nivel, mulDano) {
    const base = 5 + 2.0 * (nivel - 1);
    return Math.max(1, Math.round(base * mulDano));
  }

  /* ESTE es el mando de dificultad del juego. Los monstruos escalan con
     el nivel del jugador, así que subir de nivel por sí solo no te hace
     más fuerte en términos relativos: lo único que empuja la dificultad
     hacia arriba es este multiplicador. Tiene que ser EXPONENCIAL, o el
     jugador acaba siendo inmortal y la partida no termina nunca.
     Con 1,10 la cosa se pone realmente fea sobre el piso 10-14. */
  function escalaPiso(piso) {
    return Math.pow(1.075, piso - 1);
  }

  // Valor de la reducción de daño del rasgo "coraza".
  function valorCoraza(nivel) {
    return 2 + Math.floor(nivel / 2);
  }

  // XP que suelta un monstruo. Matar por encima de tu nivel renta mucho más.
  function xpMonstruo(nivelMonstruo, nivelJugador, vigilia) {
    // El suelo de 0,45 es importante: con 0,2 los monstruos por debajo de
    // tu nivel no daban nada, limpiar el piso no te subía y el jefe (que
    // sale a tu nivel + 5) quedaba matemáticamente fuera de alcance.
    const mult = Math.max(0.45, Math.min(2.5, 1 + 0.4 * (nivelMonstruo - nivelJugador)));
    return Math.max(1, Math.round(10 * nivelMonstruo * mult * (vigilia || 1)));
  }

  /* Crece más que lineal a propósito. Como los monstruos se ajustan a tu
     nivel, la XP por muerte también sube contigo: con un coste lineal
     cada 1,6 muertes darían un nivel y acabas en el 110 en el piso 5,
     con cifras de cuatro dígitos imposibles de leer de un vistazo. */
  function xpNecesaria(nivel) {
    return Math.round(24 * nivel * (1 + nivel / 25));
  }

  // Oro que suelta un monstruo.
  function oroMonstruo(nivel, esJefe) {
    return Math.round((3 + nivel * 2) * (esJefe ? 8 : 1));
  }

  /* UNIDAD DE ORO — la referencia para todos los precios.
     El oro que ganas escala con tu nivel (los monstruos salen a tu
     nivel), así que con precios FIJOS al llegar al piso 2 ya te lo
     compras todo y la tienda deja de ser una decisión. Todo lo que
     cueste o dé oro se expresa en múltiplos de esta unidad, que vale
     más o menos lo que sueltan tres monstruos de tu nivel. */
  function unidadOro(nivelJugador) {
    return Math.max(12, Math.round((3 + nivelJugador * 2) * 3));
  }

  /* ---------------------------------------------------------------
     CLASES
     --------------------------------------------------------------- */
  const CLASES = {
    guerrero: {
      id: 'guerrero',
      nombre: 'Guerrero',
      sprite: 'guerrero',
      recurso: 'Vigor',
      lema: 'Aguanta más, pega fuerte y se cura peleando.',
      descripcion: 'Mucha vida y armadura. Sus artes marciales cuestan poco Vigor y están pensadas para ganar intercambios sueltos.',
      pvBase: 42, pvNivel: 14,
      enBase: 12, enNivel: 3,
      danoBase: 6, danoNivel: 4,
      armaduraBase: 2, armaduraNivel: 0.24,  // +1 de armadura cada 4 niveles
      regenPV: 0.008, regenEn: 0.016
    },
    mago: {
      id: 'mago',
      nombre: 'Mago',
      sprite: 'mago',
      recurso: 'Maná',
      lema: 'Frágil, pero su magia atraviesa cualquier coraza.',
      descripcion: 'Poca vida y nada de armadura. A cambio aprende más hechizos y su daño mágico ignora la armadura enemiga.',
      pvBase: 34, pvNivel: 11,
      enBase: 26, enNivel: 9,
      danoBase: 4, danoNivel: 2.6,
      armaduraBase: 1, armaduraNivel: 0.24,
      regenPV: 0.007, regenEn: 0.026
    }
  };

  /* ---------------------------------------------------------------
     HECHIZOS Y HABILIDADES
     tipo: cómo lo resuelve combate.js
     objetivo: 'enemigo' exige clicar un monstruo adyacente.
     --------------------------------------------------------------- */
  /* OJO con `coste`: es una FRACCIÓN del recurso máximo, no un número
     fijo. Con costes fijos el recurso máximo crece con el nivel pero el
     precio no, así que a nivel 100 tienes ~50 usos de Embestida y matas
     todo sin recibir un golpe. En porcentaje, el número de usos por
     barra es constante y las habilidades siguen siendo un recurso. */
  const HECHIZOS = {
    guerrero: [
      { id: 'golpe_brutal',  nombre: 'Golpe Brutal',   sprite: 'espada',       coste: 0.15, nivel: 1, objetivo: 'enemigo', tipo: 'ataque_mult', valor: 2.0,
        desc: 'Un ataque que hace el DOBLE de daño e ignora la coraza enemiga. El enemigo sí contraataca. Cuesta el 15% de tu Vigor.' },
      { id: 'embestida',     nombre: 'Embestida',      sprite: 'armadura',     coste: 0.34, nivel: 3, objetivo: 'enemigo', tipo: 'ataque_sin_respuesta', valor: 1.4,
        desc: 'Golpe del 140% de daño SIN contraataque. Tu mejor herramienta, y por eso la más cara: 34% del Vigor.' },
      { id: 'grito_guerra',  nombre: 'Grito de Guerra',sprite: 'calavera',     coste: 0.20, nivel: 5, objetivo: 'enemigo', tipo: 'debilitar', valor: 0.4,
        desc: 'El objetivo hace un 40% menos de daño durante el resto del piso. Cuesta el 20% del Vigor.' },
      { id: 'segundo_aliento',nombre: 'Segundo Aliento',sprite: 'pocion_vida', coste: 0.38, nivel: 7, objetivo: 'yo',      tipo: 'curar', valor: 0.30,
        desc: 'Recuperas el 30% de tu vida máxima al instante. Cuesta el 38% del Vigor.' }
    ],
    mago: [
      { id: 'bola_fuego',    nombre: 'Bola de Fuego',  sprite: 'demonio',      coste: 0.17, nivel: 1, objetivo: 'enemigo', tipo: 'magia', valor: 14,
        desc: 'Daño mágico = 14 × tu nivel. Ignora armadura y coraza, y no te contraatacan. Cuesta el 17% del Maná.' },
      { id: 'escudo_arcano', nombre: 'Escudo Arcano',  sprite: 'armadura',     coste: 0.14, nivel: 3, objetivo: 'yo',      tipo: 'escudo', valor: 1,
        desc: 'Anula por completo el siguiente golpe que recibas. Cuesta el 14% del Maná.' },
      { id: 'drenar_vida',   nombre: 'Drenar Vida',    sprite: 'espectro',     coste: 0.24, nivel: 5, objetivo: 'enemigo', tipo: 'drenar', valor: 9,
        desc: 'Daño mágico = 9 × tu nivel y te curas exactamente lo mismo. Cuesta el 24% del Maná.' },
      { id: 'ventisca',      nombre: 'Ventisca',       sprite: 'cristal_mana', coste: 0.30, nivel: 7, objetivo: 'area',    tipo: 'area', valor: 9,
        desc: 'Daño mágico = 9 × tu nivel a TODOS los monstruos adyacentes. Cuesta el 30% del Maná.' },
      { id: 'parpadeo',      nombre: 'Parpadeo',       sprite: 'portal',       coste: 0.22, nivel: 9, objetivo: 'casilla', tipo: 'teleporte', valor: 0,
        desc: 'Te teletransportas a cualquier casilla ya descubierta. Salta bloqueos sin pelear. Cuesta el 22% del Maná.' }
    ]
  };

  /* ---------------------------------------------------------------
     PASIVAS — recompensa por matar a un jefe (eliges 1 de 3)
     Todas deterministas: nada de "probabilidad de".
     --------------------------------------------------------------- */
  const PASIVAS = [
    { id: 'filo_certero',  nombre: 'Filo Certero',   sprite: 'espada',       desc: 'Cada 3.er ataque tuyo hace daño DOBLE. El contador se muestra siempre.' },
    { id: 'piel_piedra',   nombre: 'Piel de Piedra', sprite: 'golem',        desc: '+4 de armadura permanente.' },
    { id: 'vitalidad',     nombre: 'Vitalidad',      sprite: 'pocion_vida',  desc: '+20% de vida máxima.' },
    { id: 'sed_sangre',    nombre: 'Sed de Sangre',  sprite: 'demonio',      desc: 'Recuperas el 20% del daño que infliges cuerpo a cuerpo.' },
    { id: 'erudito',       nombre: 'Erudito',        sprite: 'pergamino',    desc: '+30% de recurso máximo y las casillas nuevas te dan el doble de Maná/Vigor.' },
    { id: 'cazador',       nombre: 'Cazador',        sprite: 'amuleto',      desc: '+35% de experiencia por cada muerte.' },
    { id: 'explorador',    nombre: 'Explorador',     sprite: 'portal',       desc: 'Las casillas nuevas te curan un 60% más.' },
    { id: 'verdugo',       nombre: 'Verdugo',        sprite: 'minotauro',    desc: '+50% de daño contra enemigos de nivel INFERIOR al tuyo.' },
    { id: 'contraataque',  nombre: 'Contraataque',   sprite: 'armadura',     desc: 'Devuelves el 30% del daño que recibes.' },
    { id: 'alquimista',    nombre: 'Alquimista',     sprite: 'pocion_mana',  desc: 'Empiezas cada piso con +1 poción de vida y +1 de recurso.' },
    { id: 'ultima_voluntad',nombre:'Última Voluntad',sprite: 'calavera',     desc: 'Una vez por piso, sobrevives con 1 PV a un golpe que te mataría.' },
    { id: 'saqueador',     nombre: 'Saqueador',      sprite: 'cofre',        desc: 'Los cofres dan un objeto extra y todo el oro se duplica.' },
    { id: 'coloso',        nombre: 'Coloso',         sprite: 'titan',        desc: '+15% de daño y +10% de vida máxima.' },
    { id: 'sanguijuela',   nombre: 'Sanguijuela',    sprite: 'espectro',     desc: 'Al matar a un monstruo recuperas el 8% de tu vida máxima.' }
  ];

  /* ---------------------------------------------------------------
     MEJORAS — recompensa de jefe cuando ya tienes todas las pasivas.
     Al contrario que las pasivas, estas SÍ se acumulan, así que la
     progresión nunca se queda sin recompensa por muy hondo que bajes.
     --------------------------------------------------------------- */
  const MEJORAS = [
    { id: 'm_dano',  nombre: 'Filo Eterno',      sprite: 'espada',       desc: '+12% de daño. Se acumula cada vez que lo eliges.' },
    { id: 'm_pv',    nombre: 'Corazón de Titán', sprite: 'pocion_vida',  desc: '+12% de vida máxima. Se acumula.' },
    { id: 'm_arm',   nombre: 'Placa Rúnica',     sprite: 'armadura',     desc: '+3 de armadura. Se acumula.' },
    { id: 'm_regen', nombre: 'Vínculo Profundo', sprite: 'cristal_vida', desc: '+15% de curación por casilla nueva. Se acumula.' }
  ];

  /* ---------------------------------------------------------------
     OBJETOS
     Se generan proceduralmente escalados al piso.
     --------------------------------------------------------------- */
  const CALIDADES = [
    { id: 'comun',      nombre: 'Común',      mult: 1.00, color: '#b9b3a5', peso: 46 },
    { id: 'raro',       nombre: 'Raro',       mult: 1.35, color: '#5b9bd5', peso: 30 },
    { id: 'epico',      nombre: 'Épico',      mult: 1.80, color: '#a56bd8', peso: 17 },
    { id: 'legendario', nombre: 'Legendario', mult: 2.45, color: '#e8a33d', peso: 7 }
  ];

  const NOMBRES_ARMA = {
    guerrero: ['Daga Mellada', 'Espada Corta', 'Hacha de Guerra', 'Mandoble', 'Alabarda', 'Martillo de Asedio', 'Filo del Vacío'],
    mago:     ['Vara de Roble', 'Bastón Rúnico', 'Cetro de Hueso', 'Báculo de Zafiro', 'Vara del Eclipse', 'Cayado Umbrío', 'Cetro del Cosmos']
  };
  const NOMBRES_ARMADURA = ['Túnica Raída', 'Coraza de Cuero', 'Cota de Malla', 'Peto de Placas', 'Armadura Rúnica', 'Égida de Obsidiana', 'Coraza del Titán'];
  const NOMBRES_AMULETO  = ['Colgante de Hueso', 'Anillo de Ámbar', 'Talismán Rúnico', 'Sello del Arconte', 'Ojo del Abismo'];

  const EFECTOS_AMULETO = [
    { id: 'pv',      nombre: 'de Vitalidad',   desc: pv => '+' + pv + ' PV máx.' },
    { id: 'dano',    nombre: 'de Furia',       desc: v => '+' + v + ' de daño' },
    { id: 'armadura',nombre: 'del Baluarte',   desc: v => '+' + v + ' de armadura' },
    { id: 'recurso', nombre: 'del Sabio',      desc: v => '+' + v + ' de recurso máx.' }
  ];

  return {
    RASGOS, MONSTRUOS, JEFES, CLASES, HECHIZOS, PASIVAS, MEJORAS, TRAMPAS,
    VIGILIA_UMBRAL, VIGILIA_PASO, VIGILIA_TOPE, multVigilia, danoTrampa,
    CALIDADES, NOMBRES_ARMA, NOMBRES_ARMADURA, NOMBRES_AMULETO, EFECTOS_AMULETO,
    pvMonstruo, danoMonstruo, escalaPiso, valorCoraza,
    xpMonstruo, xpNecesaria, oroMonstruo, unidadOro, catalogoPiso
  };
})();
