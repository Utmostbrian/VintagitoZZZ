"""Importa los logos de marca con la caja, el recorte y el giro que les da el wireframe Home.

Cada logo sale al doble de su caja del SVG, con el recorte de su pattern y girado lo que se aparta
del giro de la franja (la franja ya gira entera). Así el frontend lo dibuja a la mitad (srcset 2x) y
no necesita medidas por marca en el código ni en site.marcas.

Uso: python3 scripts/assets/brand-logos.py <Assets> <carpeta de salida>
"""
import base64
import hashlib
import math
import re
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path

# Orden de las mesas de trabajo del archivo LOGOS MARCAS.af (Mesa de trabajo1 = carhartt).
ARTBOARD_SLUGS = ['carhartt', 'nike', 'polo-ralph-lauren', 'adidas', 'puma', 'the-north-face', 'zara',
                  'marlboro', 'tommy-hilfiger', 'columbia', 'nfl', 'starter']
# El Home usa una versión de Dickies que solo existe incrustada en el SVG.
EMBEDDED_SLUGS = {'aebe687ce806594f51103f044b4f25ea': 'dickies'}
HOME_SCREEN = 'Home_VINTAGITOZZZ'
PNG_SCALE = 2

LOGO_RECT = re.compile(r'<rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)" '
                       r'transform="rotate\(([-\d.]+) [-\d.]+ [-\d.]+\)" fill="url\(#(\w+)\)"/>')
PATTERN = re.compile(r'<pattern id="(\w+)"[^>]*>\s*<use xlink:href="#(\w+)" transform="(\w+)\(([^)]*)\)"/>')
IMAGE = re.compile(r'<image id="(\w+)" width="(\d+)" height="(\d+)"[^>]*xlink:href="data:image/\w+;base64,([^"]+)"')
STRIP = re.compile(r'<path d="M([-\d.]+) ([-\d.]+)L([-\d.]+) ([-\d.]+)L[^"]*Z" fill="white" stroke-width="4"')


def home_svg(assets_dir):
    for path in (assets_dir / 'WIREFRAMES').rglob('*.svg'):
        if HOME_SCREEN in unicodedata.normalize('NFC', path.name) and not path.name.startswith('._'):
            return path.read_text()
    sys.exit(f'No se encontró el wireframe {HOME_SCREEN}')


def slugs_by_digest(assets_dir):
    slugs = dict(EMBEDDED_SLUGS)
    for index, slug in enumerate(ARTBOARD_SLUGS, start=1):
        artboard = assets_dir / 'LOGOS MARCAS' / f'Mesa de trabajo{index}.png'
        slugs[hashlib.md5(artboard.read_bytes()).hexdigest()] = slug
    return slugs


def strip_angle(svg):
    x1, y1, x2, y2 = map(float, STRIP.search(svg).groups())
    return math.degrees(math.atan2(y2 - y1, x2 - x1))


def crop_box(transform, values):
    """Recorte en píxeles de la imagen que el pattern muestra dentro de la caja del rect."""
    numbers = [float(value) for value in values.split()]
    scale_x, scale_y, shift_x, shift_y = (numbers[0], numbers[-1], 0, 0) if transform == 'scale' else (
        numbers[0], numbers[3], numbers[4], numbers[5])
    return -shift_x / scale_x, -shift_y / scale_y, 1 / scale_x, 1 / scale_y


def viewport(width, height, left, top):
    return f'distort:viewport={round(width)}x{round(height)}{round(left):+d}{round(top):+d}'


def rotated_viewport(width, height, rotation):
    """Caja exacta del logo girado, centrada como el giro SRT (sin el borde de 1 px de +distort)."""
    radians = math.radians(rotation)
    rotated_width = width * abs(math.cos(radians)) + height * abs(math.sin(radians))
    rotated_height = width * abs(math.sin(radians)) + height * abs(math.cos(radians))
    return viewport(rotated_width, rotated_height, (width - rotated_width) / 2, (height - rotated_height) / 2)


def export_logo(image_data, crop, size, rotation, target):
    width, height = round(size[0] * PNG_SCALE), round(size[1] * PNG_SCALE)
    with tempfile.NamedTemporaryFile(suffix='.png') as source:
        source.write(image_data)
        source.flush()
        subprocess.run([
            'magick', source.name, '-background', 'none', '-virtual-pixel', 'transparent',
            '-define', viewport(*crop[2:], *crop[:2]), '-distort', 'SRT', '0', '+repage',
            '+define', 'distort:viewport', '-resize', f'{width}x{height}!',
            '-define', rotated_viewport(width, height, rotation), '-distort', 'SRT', f'{rotation:.4f}', '+repage',
            '-quality', '90', str(target),
        ], check=True)


def main(assets_dir, output_dir):
    svg = home_svg(assets_dir)
    slugs = slugs_by_digest(assets_dir)
    patterns = {pattern_id: (image_id, transform, values) for pattern_id, image_id, transform, values in PATTERN.findall(svg)}
    images = {image_id: base64.b64decode(data) for image_id, _, _, data in IMAGE.findall(svg)}
    angle = strip_angle(svg)
    exported = set()
    for _, _, width, height, rotation, pattern_id in LOGO_RECT.findall(svg):
        image_id, transform, values = patterns[pattern_id]
        slug = slugs.get(hashlib.md5(images[image_id]).hexdigest())
        if slug:
            size = (float(width), float(height))
            export_logo(images[image_id], crop_box(transform, values), size, float(rotation) - angle,
                        output_dir / f'{slug}.webp')
            exported.add(slug)
    missing = set(slugs.values()) - exported
    if missing:
        sys.exit(f'Logos sin caja en {HOME_SCREEN}: {sorted(missing)}')


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))
