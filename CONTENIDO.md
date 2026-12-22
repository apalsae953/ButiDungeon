# Contenido del juego

> Todo esto se puede consultar en el propio juego: botón **VER BESTIARIO** del
> menú, el botón del pergamino en la barra superior, o la tecla **B** en plena
> partida. Ahí se ve qué has descubierto ya y qué te falta.

Lista completa de todo lo que existe, para saber qué arte falta. Cada sprite se
enchufa poniendo su línea en `SUSTITUCIONES` dentro de [js/sprites.js](js/sprites.js).

Leyenda: ✅ ya tiene tu PNG · ⬜ sigue con pixel art dibujado por código.

---

## Monstruos normales (15)

Van apareciendo por profundidad: en el piso 1 solo hay tres tipos y van entrando
los demás sin que los antiguos dejen de salir.

| Sprite | Nombre | Desde piso | Rasgos | Arte |
|---|---|---|---|---|
| `rata` | Rata Gigante | 1 | Rápido | ✅ |
| `goblin` | Goblin | 1 | — | ✅ |
| `murcielago` | Murciélago | 1 | Rápido | ✅ |
| `esqueleto` | Esqueleto | 2 | Torpe | ✅ |
| `zombi` | Zombi | 2 | Torpe | ✅ |
| `orco` | Orco | 3 | — | ✅ |
| `asesino` | Asesino | 3 | Rápido | ✅ |
| `limo` | Limo Ácido | 4 | Coraza | ✅ |
| `aprendiz_mago` | Aprendiz Oscuro | 4 | Etéreo | ✅ |
| `cria_dragon` | Cría de Dragón | 5 | Ardiente | ✅ |
| `espectro` | Espectro | 5 | Etéreo | ✅ |
| `ciclista` | Ciclista Perdido | 6 | Rápido + Torpe | ✅ |
| `ogro` | Ogro | 6 | Torpe | ✅ |
| `golem` | Gólem | 7 | Coraza + Espinas | ✅ |
| `demonio` | Demonio | 8 | Ardiente + Vampírico | ✅ |

**Ya están los 15 con tu arte.**

## Jefes (6)

Uno por piso; al llegar al 6 el ciclo vuelve a empezar, más duro cada vuelta.
Cada jefe da tema a su cueva: sus secuaces salen mucho más a menudo ahí.

| Piso | Sprite | Nombre | Cueva | Rasgos | Secuaces | Arte |
|---|---|---|---|---|---|---|
| 1, 7, 13… | `rey_goblin` | Grukk, Rey Goblin | Guarida Goblin | Espinas | Goblin, Orco | ✅ |
| 2, 8, 14… | `dragon` | Zafirath, Ala de Hielo | Nido del Dragón | Ardiente + Coraza | Cría de Dragón, Murciélago | ✅ |
| 3, 9, 15… | `guerrero_oscuro` | Vharn, Guerrero Oscuro | Cripta de Huesos | Rápido + Espinas | Esqueleto, Zombi | ✅ |
| 4, 10, 16… | `mago_oscuro` | Nerezza, Voz del Vacío | Sanctasanctórum | Etéreo + Regenerador | Aprendiz Oscuro, Espectro | ✅ |
| 5, 11, 17… | `elfo_oscuro` | Sylth, Elfo Oscuro | Bosque Sombrío | Coraza + Torpe + Frenético | Asesino, Murciélago | ✅ |
| 6, 12, 18… | `rey_demonio` | Baalgor, Rey Demonio | Foso Infernal | Ardiente + Vampírico | Demonio, Cría de Dragón | ✅ |

## Jugadores (2)

| Sprite | Clase | Recurso | Arte |
|---|---|---|---|
| `guerrero` | Guerrero | Vigor | ✅ |
| `mago` | Mago | Maná | ✅ |

---

## Objetos del suelo (7 sprites)

| Sprite | Qué es | Arte |
|---|---|---|
| `cofre` | Cofre: un objeto de equipo + oro | ✅ |
| `cristal_vida` | Cristal de vida: cura el 30% | ✅ |
| `cristal_mana` | Cristal arcano: restaura el 40% del recurso | ✅ |
| `pocion_vida` | Poción roja: va al inventario | ✅ |
| `pocion_mana` | Poción azul: va al inventario | ✅ |
| `pergamino` | Pergamino de cartografía: revela zona y desactiva trampas | ✅ |
| `portal` | Portal al piso siguiente (aparece al matar al jefe) | ✅ |

## Equipo (3 sprites, nombres procedurales)

El icono depende de la RANURA, no del nombre: hacen falta solo tres imágenes.

| Sprite | Ranura | Arte |
|---|---|---|
| `espada` | Arma | ✅ |
| `armadura` | Armadura | ✅ |
| `amuleto` | Amuleto | ✅ |

Los nombres salen de estas listas, según lo hondo que estés (y se les añade una
**calidad**: Común ×1 · Raro ×1,35 · Épico ×1,8 · Legendario ×2,45):

- **Armas de Guerrero**: Daga Mellada · Espada Corta · Hacha de Guerra · Mandoble ·
  Alabarda · Martillo de Asedio · Filo del Vacío
- **Armas de Mago**: Vara de Roble · Bastón Rúnico · Cetro de Hueso ·
  Báculo de Zafiro · Vara del Eclipse · Cayado Umbrío · Cetro del Cosmos
- **Armaduras**: Túnica Raída · Coraza de Cuero · Cota de Malla · Peto de Placas ·
  Armadura Rúnica · Égida de Obsidiana · Coraza del Titán
- **Amuletos**: Colgante de Hueso · Anillo de Ámbar · Talismán Rúnico ·
  Sello del Arconte · Ojo del Abismo — con efecto *de Vitalidad / de Furia /
  del Baluarte / del Sabio*

## Trampas (3)

Ahora mismo reutilizan otros iconos; si les haces arte propio, quedarían mejor.

| Sprite actual | Nombre | Qué hace |
|---|---|---|
| `espada` | Trampa de Púas | Te quita el 16% de la vida |
| `pergamino` | Runa Agotadora | Te vacía el 60% del recurso |
| `calavera` | Alarma de la Cripta | Dispara la Vigilia de golpe |

---

## Habilidades

Cada una usa un icono ya existente. Si quieres iconos propios habría que crear
sprites nuevos para ellas.

**Guerrero** (gastan Vigor): Golpe Brutal · Embestida · Grito de Guerra · Segundo Aliento
**Mago** (gastan Maná): Bola de Fuego · Escudo Arcano · Drenar Vida · Ventisca · Parpadeo

## Pasivas de jefe (14) — los "muñecos" del panel

Eliges una de tres cada vez que matas a un jefe.

| Pasiva | Qué hace | Icono actual |
|---|---|---|
| Filo Certero | Cada 3.er golpe hace daño doble | `espada` |
| Piel de Piedra | +4 de armadura | `golem` |
| Vitalidad | +20% de vida máxima | `pocion_vida` |
| Sed de Sangre | Recuperas el 20% del daño que haces | `demonio` |
| Erudito | +30% de recurso y el doble por casilla | `pergamino` |
| Cazador | +35% de experiencia | `amuleto` |
| Explorador | Las casillas nuevas curan un 60% más | `portal` |
| Verdugo | +50% de daño a enemigos de nivel inferior | `minotauro` |
| Contraataque | Devuelves el 30% del daño recibido | `armadura` |
| Alquimista | +1 poción de cada tipo por piso | `pocion_mana` |
| Última Voluntad | Una vez por piso sobrevives con 1 HP | `calavera` |
| Saqueador | Cofres con objeto extra y oro doble | `cofre` |
| Coloso | +15% de daño y +10% de vida | `titan` |
| Sanguijuela | Recuperas 8% de vida por muerte | `espectro` |

## Mejoras acumulables (4)

Sustituyen a las pasivas cuando ya las tienes todas; estas sí se apilan.

| Mejora | Qué hace | Icono actual |
|---|---|---|
| Filo Eterno | +12% de daño | `espada` |
| Corazón de Titán | +12% de vida máxima | `pocion_vida` |
| Placa Rúnica | +3 de armadura | `armadura` |
| Vínculo Profundo | +15% de curación por casilla | `cristal_vida` |

---

## Resumen de lo que falta

**Prácticamente nada.** Solo quedan dos sprites dibujados por código, y ninguno
de los dos se ve como monstruo:

| Sprite | Dónde se ve |
|---|---|
| `minotauro` | Solo como icono de la pasiva **Verdugo** |
| `titan` | Solo como icono de la pasiva **Coloso** |

Todo lo demás —los 15 monstruos, los 6 jefes, los 2 jugadores, el equipo, las
pociones, los cristales, el cofre, el portal, el pergamino y la calavera— usa ya
tus imágenes.

## Cómo añadir una imagen

```bash
python herramientas/convertir-sprite.py assets/sprites/loQueSea.png assets/sprites/limo.png
```

Y luego su línea en `SUSTITUCIONES` de `js/sprites.js`:

```js
'limo': 'assets/sprites/limo.png',
```
