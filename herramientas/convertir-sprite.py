"""Convierte imágenes de OpenArt en sprites listos para ButiDungeon.

Las imágenes que salen de OpenArt vienen con el fondo a cuadros PINTADO
dentro (aunque el fichero sea .png, el alfa está a 255 en todos los
píxeles). Además son pixel art ampliado: cada píxel del dibujo ocupa un
bloque de ~31 px reales.

Esta herramienta hace tres cosas:
  1. Reduce la imagen a su rejilla de píxeles nativa (mediana por bloque).
  2. Borra el tablero de ajedrez por inundación desde los bordes, lo que
     respeta cualquier gris que esté DENTRO del contorno del personaje
     (armaduras, huesos, piedra...).
  3. Recorta al contenido y lo centra en un lienzo cuadrado, apoyado en
     el borde inferior, sin reescalar: se conservan los píxeles originales.

Uso:
    python herramientas/convertir-sprite.py entrada.png assets/sprites/salida.png
    python herramientas/convertir-sprite.py --todos          (los del listado)
"""
import sys
import os
from collections import deque

from PIL import Image
import numpy as np

# Tamaño del bloque de pixel art. Si una imagen nueva sale rara, mírala con
# --detectar: puede venir con otra ampliación.
BLOQUE_POR_DEFECTO = 31


def detectar_bloque(imagen):
    """Busca el periodo dominante entre columnas: el tamaño de bloque."""
    a = np.asarray(imagen.convert("RGB")).astype(np.int16)
    dif = np.abs(np.diff(a, axis=1)).sum(axis=(0, 2))
    mejor, mejor_ratio = BLOQUE_POR_DEFECTO, 0
    for n in range(4, 90):
        idx = np.arange(n - 1, len(dif), n)
        if len(idx) < 5:
            continue
        fuera = np.ones(len(dif), bool)
        fuera[idx] = False
        ratio = dif[idx].mean() / (dif[fuera].mean() + 1e-6)
        if ratio > mejor_ratio:
            mejor_ratio, mejor = ratio, n
    # El tablero tiene el doble de periodo que el píxel del dibujo.
    return mejor // 2 if mejor >= 50 else mejor


def colores_del_tablero(peq):
    """Deduce los dos grises del tablero mirando el BORDE de la imagen.

    Antes esto era un rango fijo de luminancia, pero OpenArt no siempre
    usa el mismo tablero: unas imagenes lo traen claro (139/196) y otras
    bastante mas oscuro (97/148). Con el rango fijo, las oscuras no se
    detectaban y el ajedrez acababa dentro del juego. Mirando el borde
    -que es tablero puro- funciona con cualquier variante.
    """
    borde = np.concatenate([peq[0, :], peq[-1, :], peq[:, 0], peq[:, -1]])
    grises = borde[(borde.max(axis=1).astype(int) - borde.min(axis=1)) < 26]
    if len(grises) == 0:
        return []
    colores, cuenta = np.unique(grises, axis=0, return_counts=True)
    orden = np.argsort(-cuenta)
    elegidos = []
    for i in orden:
        c = colores[i].astype(int)
        # Nos quedamos con dos tonos claramente distintos: los dos del tablero
        if all(abs(int(c[0]) - int(e[0])) > 18 for e in elegidos):
            elegidos.append(c)
        if len(elegidos) == 2:
            break
    return elegidos


def hacer_es_tablero(peq):
    """Devuelve la funcion que decide si un color es fondo, para ESTA imagen."""
    tonos = colores_del_tablero(peq)
    if not tonos:
        # Sin borde gris reconocible: volvemos al criterio generico
        return lambda c: (max(c) - min(c) < 20) and 90 <= (int(c[0]) + int(c[1]) + int(c[2])) / 3 <= 235

    def es_tablero(color):
        r, g, b = int(color[0]), int(color[1]), int(color[2])
        if max(r, g, b) - min(r, g, b) > 26:
            return False           # tiene color: no es el tablero
        for t in tonos:
            if abs(r - int(t[0])) <= 24 and abs(g - int(t[1])) <= 24 and abs(b - int(t[2])) <= 24:
                return True
        return False

    return es_tablero


def limpiar_islas(alfa, minimo=8):
    """Deja solo los grupos de pixeles grandes: el sprite de verdad."""
    h, w = alfa.shape
    visto = np.zeros((h, w), bool)
    limpio = np.zeros((h, w), np.uint8)
    for y0 in range(h):
        for x0 in range(w):
            if alfa[y0, x0] == 0 or visto[y0, x0]:
                continue
            grupo = []
            cola = deque([(y0, x0)])
            visto[y0, x0] = True
            while cola:
                y, x = cola.popleft()
                grupo.append((y, x))
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = y + dy, x + dx
                        if 0 <= ny < h and 0 <= nx < w and alfa[ny, nx] and not visto[ny, nx]:
                            visto[ny, nx] = True
                            cola.append((ny, nx))
            if len(grupo) >= minimo:
                for y, x in grupo:
                    limpio[y, x] = 255
    return limpio if limpio.any() else alfa


def convertir(ruta_entrada, ruta_salida, bloque=None):
    im = Image.open(ruta_entrada).convert("RGB")
    if bloque is None:
        bloque = detectar_bloque(im)

    a = np.asarray(im)
    alto, ancho = a.shape[:2]
    fh, fw = alto // bloque, ancho // bloque

    # 1) A la rejilla nativa, con la mediana de cada bloque
    peq = np.zeros((fh, fw, 3), np.uint8)
    for y in range(fh):
        for x in range(fw):
            trozo = a[y * bloque:(y + 1) * bloque, x * bloque:(x + 1) * bloque]
            peq[y, x] = np.median(trozo.reshape(-1, 3), axis=0)

    # 2) Fuera el tablero, por inundación desde los bordes
    es_tablero = hacer_es_tablero(peq)
    alfa = np.full((fh, fw), 255, np.uint8)
    visto = np.zeros((fh, fw), bool)
    cola = deque()

    def encolar(y, x):
        if not visto[y, x] and es_tablero(peq[y, x]):
            visto[y, x] = True
            cola.append((y, x))

    for x in range(fw):
        encolar(0, x)
        encolar(fh - 1, x)
    for y in range(fh):
        encolar(y, 0)
        encolar(y, fw - 1)

    while cola:
        y, x = cola.popleft()
        alfa[y, x] = 0
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < fh and 0 <= nx < fw:
                encolar(ny, nx)

    if not alfa.any():
        raise SystemExit("La imagen ha quedado vacía: revisa el tamaño de bloque.")

    # 2b) Fuera las islas sueltas: ruido del JPEG y la estrellita de marca
    # de agua que mete OpenArt en una esquina. Sin esto el recorte sale
    # enorme porque intenta abarcar esos pixeles perdidos.
    alfa = limpiar_islas(alfa)

    # 3) Recorte al contenido y lienzo cuadrado apoyado abajo
    filas = np.where(alfa.any(axis=1))[0]
    cols = np.where(alfa.any(axis=0))[0]
    y0, y1 = filas[0], filas[-1] + 1
    x0, x1 = cols[0], cols[-1] + 1
    recorte = peq[y0:y1, x0:x1]
    recorte_alfa = alfa[y0:y1, x0:x1]
    h, w = recorte.shape[:2]

    lado = max(w, h) + 2
    lienzo = Image.new("RGBA", (lado, lado), (0, 0, 0, 0))
    capa = Image.fromarray(np.dstack([recorte, recorte_alfa]))
    lienzo.paste(capa, ((lado - w) // 2, lado - h - 1), capa)

    os.makedirs(os.path.dirname(ruta_salida) or ".", exist_ok=True)
    lienzo.save(ruta_salida)
    print("%-22s bloque %2d  ->  %s  (%dx%d, %d px opacos)"
          % (os.path.basename(ruta_entrada), bloque, ruta_salida, lado, lado,
             int((np.asarray(lienzo)[:, :, 3] > 0).sum())))


# Imágenes que el proyecto espera, para poder relanzar la conversión entera.
LISTADO = [
    ("assets/sprites/goblin.png",     "assets/sprites/goblin.png"),
    ("assets/sprites/esqueleto.png",  "assets/sprites/esqueleto.png"),
    ("assets/sprites/dragonazul.png", "assets/sprites/dragon.png"),
    ("assets/sprites/reyGoblin.png",  "assets/sprites/rey_goblin.png"),
    ("assets/sprites/cofre_orig.png", "assets/sprites/cofre.png"),
]


def main():
    args = sys.argv[1:]
    if args and args[0] == "--todos":
        for entrada, salida in LISTADO:
            if os.path.exists(entrada):
                convertir(entrada, salida)
            else:
                print("(falta %s, me lo salto)" % entrada)
        return
    if len(args) < 2:
        raise SystemExit(__doc__)
    convertir(args[0], args[1], int(args[2]) if len(args) > 2 else None)


if __name__ == "__main__":
    main()
