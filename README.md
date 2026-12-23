# ButiDungeon

Roguelike táctico estilo "buscaminas RPG". Una mazmorra infinita cubierta de
niebla donde **explorar es lo que te cura**, los monstruos **bloquean el paso**
en lugar de perseguirte, y el combate **no tiene ni una pizca de azar**: ves el
daño exacto antes de dar el golpe.

Sin dependencias, sin compilar nada. HTML + CSS + JavaScript a pelo.

---

## Cómo jugar

Abre `index.html` en el navegador.

> Para que se guarde el récord conviene abrirlo por HTTP en lugar de con doble
> clic: Chrome bloquea `localStorage` en las páginas abiertas como fichero. Con
> Python instalado basta con:
>
> ```bash
> python servidor-local.py 8126
> ```
>
> y entrar en `http://localhost:8126`. Si lo abres con doble clic el juego
> funciona igual, pero no recordará tu marca entre partidas.

### Controles

| Acción | Tecla |
|---|---|
| Destapar / mover / atacar / lanzar | Clic izquierdo |
| Moverte en cruz | `WASD` o flechas |
| Moverte en las 8 direcciones | Teclado numérico (`1`-`9`) |
| Hechizos y habilidades | `1` … `5` |
| Poción de vida | `Q` |
| Poción de Maná/Vigor | `E` |
| Cancelar hechizo | `Esc` o clic derecho |
| Bestiario | `B` (o el botón del pergamino) |

Al hacer clic en una casilla lejana ya explorada, el personaje va solo.

#### En el móvil

| Acción | Gesto |
|---|---|
| Destapar / mover | Tocar la casilla |
| Ver el combate antes de pegar | Tocar al monstruo: abre su ficha |
| Atacar | Botón **ATACAR** de la ficha, o tocar otra vez al monstruo |
| Lanzar una habilidad | Tocar la habilidad y luego al monstruo |
| Mover el mapa | Arrastrarlo con el dedo |
| Ver el piso entero | Botón del marco, en la barra superior |
| Estadísticas, equipo y pasivas | Tocar el retrato |

---

## Las reglas que de verdad importan

1. **Solo se descubre la casilla que pisas.** No ves lo que hay al lado: el piso
   es una rejilla completamente tapada y cada paso es una apuesta. Te puedes
   mover a cualquiera de las **8 casillas contiguas**, diagonales incluidas.
2. **Pisar una casilla nueva te cura muy poco** (menos del 1% de la vida máxima;
   las fracciones se acumulan). Andar NO es un botiquín: la curación de verdad
   está en los cristales, las pociones y las subidas de nivel, y hay que ir a
   buscarla. **En un piso entero solo hay curación para unas 7 peleas de los 35
   monstruos que hay**: elegir a cuáles te enfrentas es el juego.
3. **Si al destapar sale un monstruo, no entras**: aparece ahí y te corta el
   paso. Puedes rodearlo, matarlo o dejarlo donde está toda la partida. Cada
   piso garantiza que al menos el 55% del suelo sea accesible sin pelear, para
   que nunca te quedes encerrado sin salida.
4. **Destapar despierta la mazmorra: la VIGILIA.** Pasado un margen inicial (el
   25% del piso), cada casilla que destapas multiplica la vida de todo lo que
   aún no has descubierto **y la del jefe**, cuyos números suben en vivo delante
   de ti. Explorar deja de ser gratis y aparece la decisión central de la
   partida: ¿sigo saqueando o bajo ya?
5. **Hay trampas escondidas.** Púas que te arrancan un 16% de la vida, runas que
   te vacían el recurso y alarmas que disparan la Vigilia de golpe. Andar a
   ciegas cuesta.
6. **El nivel de cada monstruo se decide al descubrirlo**, contra tu nivel de ese
   momento. No hay presas fáciles por haber subido dos niveles: lo que destapes
   siempre será una amenaza real.
7. **Un clic = un intercambio de golpes.** Tú pegas, él responde. Puedes pegar
   dos veces, largarte a explorar para curarte y volver a rematar. Ahí está todo
   el juego.
8. **El daño es exacto y se ve antes.** Pasa el ratón por encima de cualquier
   bicho (o tócalo, en el móvil): te dice lo que le haces, lo que te hace, cuántos intercambios dura la
   pelea, con cuánta vida acabas y cuánta XP suelta. Si un golpe te va a matar,
   el juego te pide un segundo clic de confirmación.
9. **Subir de nivel te cura un 35%.** No es un botón de reinicio: aguantar al
   límite y rematar justo entonces sigue siendo la jugada maestra, pero no te
   saca del apuro por sí solo.
10. **No debes explorar el mapa entero.** No te compensa: cada casilla sin pisar
    es un jefe más débil y oro extra al bajar.
11. **Cada jefe te da una pasiva** (y cuando las tengas todas, mejoras
   acumulables). El siguiente piso será más duro. Y así hasta que caigas.

### Rasgos de los monstruos

Se muestran siempre en el tooltip, y todos son deterministas:

`Rápido` golpea antes que tú · `Etéreo` ignora tu armadura · `Coraza` reduce el
daño que recibe · `Torpe` solo contraataca en intercambios impares ·
`Vampírico` se cura con lo que te hace · `Espinas` te hiere al pegarle ·
`Regenerador` se cura cuando te alejas · `Ardiente` pega más si estás por debajo
de media vida · `Frenético` pega más cuanta menos vida le queda.

### Bestiario

Se lleva la cuenta de todo lo que descubres —cuántas veces lo has visto, cuántas
lo has matado, cuántas te ha matado a él y el nivel más alto al que te lo has
cruzado— y **no se borra al morir**: es la colección de la cuenta, no de la
partida. Lo que aún no has encontrado sale en silueta con el piso en el que
empieza a aparecer.

### Semillas

Cada partida tiene una semilla de 6 caracteres. La misma semilla genera siempre
la misma mazmorra, así que se pueden compartir para competir en igualdad de
condiciones.

---

## Usar tus propias imágenes

Ya están puestas: **guerrero, mago, goblin, cofre**, y los jefes **Rey Goblin**
(piso 1) y **Dragón** (piso 2). El resto sigue siendo pixel art dibujado por
código y se sustituye igual.

### 1. Convierte la imagen

> El fondo a cuadros de OpenArt **NO es transparencia**: es un tablero pintado
> dentro de la imagen, incluso cuando el fichero es `.png`. Si no se recorta,
> el ajedrez sale en el mapa. Además vienen ampliadas (cada píxel del dibujo
> ocupa un bloque de ~31 px reales).

Hay una herramienta que se encarga de las dos cosas:

```bash
python herramientas/convertir-sprite.py assets/sprites/loQueSea.png assets/sprites/orco.png
```

Detecta sola el tamaño de bloque, borra el tablero por inundación desde los
bordes (así respeta los grises que están *dentro* del contorno: armaduras,
huesos, piedra) y deja el sprite centrado en un lienzo cuadrado, apoyado abajo
y sin reescalar.

### 2. Enchúfala

Abre `js/sprites.js`, busca la constante **`SUSTITUCIONES`** y añade su línea:

```js
const SUSTITUCIONES = {
  'guerrero':   'assets/sprites/guerrero.png',
  'rey_goblin': 'assets/sprites/rey_goblin.png',
  'orco':       'assets/sprites/orco.png',   // <- lo que vayas añadiendo
};
```

Ya está. La imagen se usa en el mapa, en el panel lateral y en los menús. Si una
imagen falla al cargar se sigue usando el dibujo por código, así que el juego
nunca se queda en blanco.

### Qué hay y qué falta

La lista completa de monstruos, jefes, objetos, armas, pasivas y trampas —con
cuáles ya tienen tu arte y cuáles siguen dibujados por código— está en
**[CONTENIDO.md](CONTENIDO.md)**.

### Los seis jefes y sus cuevas

Uno por piso; al llegar al 7 el ciclo vuelve a empezar, más duro cada vuelta.
Cada jefe vive en una hornacina de 2×3 casillas excavada en la pared derecha,
visible desde el primer segundo y con su sprite a tamaño grande. El arco le tapa
tres lados, así que **solo se entra por delante**: las tres casillas desde las
que se le puede atacar salen marcadas con un umbral dorado, flechas y el rótulo
**ENTRADA**, y se ven desde el principio aunque sigan cubiertas por la niebla.
Te dicen POR DÓNDE se entra, no QUÉ hay debajo: lo que escondan esas casillas se
descubre al pisarlas, como cualquier otra.
Los secuaces de cada jefe salen mucho más a menudo en su piso, así que cada
cueva se nota del tema, sin que los demás monstruos dejen de aparecer.

| Piso | Jefe | Cueva | Secuaces |
|---|---|---|---|
| 1, 7… | Grukk, Rey Goblin | Guarida Goblin | Goblin, Orco |
| 2, 8… | Zafirath, Ala de Hielo | Nido del Dragón | Cría de Dragón, Murciélago |
| 3, 9… | Vharn, Guerrero Oscuro | Cripta de Huesos | Esqueleto, Zombi |
| 4, 10… | Nerezza, Voz del Vacío | Sanctasanctórum | Aprendiz Oscuro, Espectro |
| 5, 11… | Sylth, Elfo Oscuro | Bosque Sombrío | Asesino, Murciélago |
| 6, 12… | Baalgor, Rey Demonio | Foso Infernal | Demonio, Cría de Dragón |

**Recomendaciones**: PNG cuadrado con fondo transparente, de 16×16, 32×32 o
64×64 px (potencias de 2 para que el escalado salga nítido), con el personaje
centrado y apoyado en el borde inferior.

**Nombres válidos**: los de la columna "Sprite" de [CONTENIDO.md](CONTENIDO.md).

---

## Estructura del proyecto

```
index.html            Estructura de las dos pantallas (menú y partida)
css/estilo.css        Toda la estética: marcos dorados, panel, tooltips, modales
servidor-local.py     Servidor estático para desarrollo (opcional)
herramientas/         Conversor de PNG de OpenArt a sprite del juego
assets/sprites/       Las imágenes (ver LEEME.txt de esa carpeta)

js/sprites.js         Pixel art por código + sustitución por PNG
js/azar.js            Generador aleatorio con semilla (solo para el mapa)
js/bestiario.js       Registro de lo descubierto (se guarda entre partidas)
js/datos.js           Catálogo y FÓRMULAS DE BALANCE  ← el mando de dificultad
js/objetos.js         Generación procedural de botín
js/jugador.js         Estado y estadísticas derivadas del personaje
js/combate.js         Matemática determinista del combate
js/mazmorra.js        Generación procedural del piso
js/render.js          Dibujado del mapa en canvas
js/ui.js              Panel lateral, tooltips, registro y modales
js/juego.js           Máquina de estados y bucle de partida
js/main.js            Menú, entrada del usuario y bucle de dibujado
```

---

## Si quieres tocar el equilibrio

Todo está en `js/datos.js`:

- **`unidadOro(nivel)`** fija TODOS los precios de la tienda y las recompensas.
  El oro que ganas escala con tu nivel, así que con precios fijos al llegar al
  piso 2 te lo compras todo y la tienda deja de decidir nada. Todo se expresa
  en múltiplos de esta unidad, que vale lo que sueltan tres monstruos.
- **`escalaPiso(piso)`** es el mando principal de dificultad. Es exponencial
  (`1,10^(piso-1)`) a propósito: los monstruos escalan con tu nivel, así que
  subir de nivel no te hace más fuerte en términos relativos y esto es lo único
  que empuja la dificultad hacia arriba. Si fuese lineal, el jugador se vuelve
  inmortal y la partida no termina nunca. Súbelo para morir antes, bájalo para
  llegar más hondo.
- **`pvMonstruo` / `danoMonstruo`** son lineales *a propósito*, porque las curvas
  del jugador también lo son. Si las conviertes en cuadráticas, a partir del
  nivel 7-8 los monstruos se vuelven materialmente inmatables.
- **`VIGILIA_UMBRAL` / `VIGILIA_PASO`** son el coste de explorar. Calibrado sobre
  un piso de ~163 casillas: explorar el 55% deja la Vigilia en ×1,34; el 100%,
  en ×1,85. Súbelo y saquear se castiga más; bájalo y vuelve a compensar
  limpiarlo todo.
- **`CLASES`** define vida, daño, armadura y, sobre todo, `regenPV` y `regenEn`:
  cuánto te cura cada casilla nueva. Es **la estadística más sensible del juego**:
  está en 0,008 (0,8% de la vida máxima) y con solo subirla a 0,024 el jugador ya
  va siempre a tope y la partida se queda sin decisiones.
  · Ojo con el redondeo: se acumulan las fracciones en `Jugador.regenerarPorCasilla()`.
    Redondear cada casilla por separado (y encima hacia arriba) triplicaba la
    curación real a nivel bajo sin que se notara en ningún número del código.
- **`MONSTRUOS`** / **`JEFES`**: multiplicadores y rasgos de cada bicho.
- **`PASIVAS`** y **`MEJORAS`**: recompensas de jefe.

En `js/mazmorra.js` están el tamaño del piso, la densidad de contenido
(`poblar`) y el nivel del jefe. `garantizarEspacioLibre()` retira los monstruos
que dejarían al jugador encerrado en un bolsillo sin casillas que pisar.

### Calibrado de referencia

Contra un monstruo normal **de tu mismo nivel**, con equipo corriente:

- la pelea dura unos **5 intercambios**
- te cuesta alrededor del **60% de la vida**

Y el presupuesto de curación de un piso entero (andar + cristales + pociones +
subidas de nivel) son **~4,4 barras de vida para 35 monstruos**: da para unas 7
peleas. Si esa cifra se te va por encima de 6 barras, el juego se vuelve un
paseo.

O sea, no da para dos peleas seguidas sin recuperarse. Si al tocar algo esta
cifra se va por debajo del 25%, el juego se convierte en un paseo: el jugador va
siempre a tope y no hay nada que decidir.

### Tres trampas de diseño que cuestan caras

Pisé las tres ajustando el equilibrio. Si vuelves a tocarlo, vigila:

1. **Multiplicar vida Y daño a la vez.** Con un multiplicador M hacen falta
   `3,45·M` golpes para matar y aguantas `5,9/M`: en cuanto M pasa de **1,31**
   ninguna pelea a tu nivel es ganable y el juego se rompe de golpe. Por eso la
   profundidad y la Vigilia suben **solo la vida** de los monstruos: hacen daño
   por desgaste, no por muerte instantánea.
2. **Costes de habilidad fijos.** El recurso máximo crece con el nivel; si el
   coste no, a nivel 100 tienes ~50 Embestidas y matas todo sin recibir un
   golpe. Por eso `coste` en `HECHIZOS` es una **fracción** del recurso máximo.
3. **Fijar el nivel de los monstruos al generar el piso.** En cuanto subes dos
   niveles el resto del piso son muertes gratis, vas siempre a vida llena y
   limpiar el 100% vuelve a ser lo óptimo. Por eso el nivel se decide al
   descubrirlos, en `Mazmorra.despertar()`.

### Comprobación de la promesa

La regla de oro del proyecto es que **la previsualización del tooltip y la
resolución real del combate salen del mismo código** (`js/combate.js` trabaja
siempre sobre un "estado de simulación" clonable). Si tocas el combate, merece la
pena volver a comprobarlo: se verificó con 1.120 casos (todos los tipos de
monstruo y jefe × ambas clases × 5 combinaciones de pasivas × 4 niveles × 2
niveles de vida) sin un solo desajuste, ni en un intercambio suelto ni en la
pelea completa.
