"""La carte de la Terre de l'étape 15 (tome 2, chapitre 4), dessinée à partir des contours de Natural Earth.

Natural Earth est dans le domaine public (naturalearthdata.com). Les contours viennent du paquet npm
world-atlas, qui les distribue en TopoJSON :

    npm pack world-atlas@2.0.2 && tar xzf world-atlas-2.0.2.tgz
    python scripts/earth-texture.py package/countries-50m.json

Écrit python/etapes/earth.ppm (lu par l'extrait Python) et src/engine/earth.ts (la même image, en longueurs
de plages d'une palette). tests/textures.test.ts vérifie que les deux disent la même chose.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

W, H = 1024, 512
ICE = {"Antarctica", "Greenland"}
# Les couleurs du fichier, encodées pour l'affichage : mer, terre, glace, puis les mêmes sous le quadrillage.
PALETTE = [(38, 84, 140), (92, 138, 62), (236, 240, 242), (74, 120, 172), (124, 166, 92), (206, 214, 222)]


def shapes(topology, collection):
    """Les contours d'une collection : (nom, est-ce un trou, points en degrés)."""
    scale, move = topology["transform"]["scale"], topology["transform"]["translate"]
    arcs = []
    for arc in topology["arcs"]:
        x = y = 0
        points = []
        for dx, dy in arc:
            x, y = x + dx, y + dy
            points.append((x * scale[0] + move[0], y * scale[1] + move[1]))
        arcs.append(points)
    for shape in topology["objects"][collection]["geometries"]:
        for polygon in {"Polygon": [shape.get("arcs")], "MultiPolygon": shape.get("arcs")}.get(shape["type"], []):
            for index, ring in enumerate(polygon):
                line = []
                for k in ring:
                    part = arcs[k] if k >= 0 else arcs[~k][::-1]
                    line += part[1 if line else 0:]
                yield shape.get("properties", {}).get("name"), index > 0, line


def main():
    root = Path(__file__).resolve().parent.parent
    topology = json.loads(Path(sys.argv[1]).read_text())
    image = Image.new("P", (W, H), 0)
    draw = ImageDraw.Draw(image)

    def fill(line, index):
        # Un contour qui passe la ligne de changement de date saute de 180 à -180 : on le déroule, et on le
        # dessine aussi un tour plus loin. L'Antarctique fait le tour du pôle : on le referme par le bas.
        points = [line[0]]
        for lon, lat in line[1:]:
            points.append((lon + 360 * round((points[-1][0] - lon) / 360), lat))
        if abs(points[-1][0] - points[0][0]) > 180:
            points += [(points[-1][0], -90), (points[0][0], -90)]
        for turn in (-360, 0, 360):
            draw.polygon([((lon + turn + 180) / 360 * W, (90 - lat) / 180 * H) for lon, lat in points], fill=index)

    for _, hole, line in shapes(topology, "land"):
        fill(line, 0 if hole else 1)
    for name, _, line in shapes(topology, "countries"):
        if name in ICE:
            fill(line, 2)
    # Le quadrillage des longitudes et des latitudes, tous les 30 degrés.
    pixels = image.load()
    for j in range(H):
        for i in range(W):
            if (i * 12) % W < 12 or (j * 6) % H < 6:
                pixels[i, j] += 3

    colors = bytes(channel for j in range(H) for i in range(W) for channel in PALETTE[pixels[i, j]])
    (root / "python/etapes/earth.ppm").write_bytes(b"P6\n%d %d\n255\n" % (W, H) + colors)

    flat = [pixels[i, j] for j in range(H) for i in range(W)]
    runs, start = [], 0
    for k in range(1, len(flat) + 1):
        if k == len(flat) or flat[k] != flat[start]:
            runs.append("abcdef"[flat[start]] + (format(k - start, "X") if k - start > 1 else ""))
            start = k
    (root / "src/engine/earth.ts").write_text(
        "/** La carte de l'étape 15, écrite par scripts/earth-texture.py à partir de Natural Earth (domaine public). Ne pas modifier à la main. */\n"
        f"export const EARTH_WIDTH = {W};\nexport const EARTH_HEIGHT = {H};\n"
        f"/** Les couleurs, telles qu'elles sont dans le fichier (0..255, encodées pour l'affichage). */\nexport const EARTH_PALETTE = {[list(c) for c in PALETTE]};\n"
        "/** Ligne par ligne depuis le haut : une lettre par plage (a = la première couleur), puis sa longueur en hexadécimal si elle dépasse 1. */\n"
        f"export const EARTH_RUNS =\n  '{''.join(runs)}';\n"
    )
    print(len(runs), "plages")


if __name__ == "__main__":
    main()
