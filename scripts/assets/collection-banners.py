"""Importa la foto del banner de cada wireframe «Colección …» con el recorte que le da su pattern.

El archivo ya es la parte de la foto que muestra el wireframe, con la proporción de la caja (como brand-logos.py,
el pattern puede estirar la foto): el banner la dibuja centrada (object-cover) y la portada de la colección en
seed/catalog.json solo guarda su ruta. Sale sin metadatos y con el ancho del recorte, sin agrandar.

Uso: python3 scripts/assets/collection-banners.py <Assets> <carpeta de salida>
"""
import base64
import importlib.util
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

BRAND_LOGOS = Path(__file__).resolve().parent / 'brand-logos.py'
SCREEN_PREFIX = 'Colección '
# La foto del banner es el único rect desenfocado y en multiply de la pantalla.
BANNER_RECT = re.compile(r'<g filter="url\(#\w+\)">\s*<rect [^>]*width="([\d.]+)" height="([\d.]+)" '
                         r'fill="url\(#(\w+)\)" style="mix-blend-mode:multiply"/>')


def load_brand_logos():
    spec = importlib.util.spec_from_file_location('brand_logos', BRAND_LOGOS)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def collection_screens(assets_dir):
    for path in sorted((assets_dir / 'WIREFRAMES').rglob('*.svg')):
        name = unicodedata.normalize('NFC', path.stem)
        if name.startswith(SCREEN_PREFIX) and not path.name.startswith('._'):
            yield name.removeprefix(SCREEN_PREFIX), path.read_text()


def to_slug(name):
    ascii_name = unicodedata.normalize('NFKD', name).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', ascii_name.lower()).strip('-')


def export_banner(svg, target, logos):
    box_width, box_height, pattern_id = BANNER_RECT.search(svg).groups()
    patterns = {pattern: (image, transform, values) for pattern, image, transform, values in logos.PATTERN.findall(svg)}
    image_id, transform, values = patterns[pattern_id]
    image_data = next(base64.b64decode(data) for image, _, _, data in logos.IMAGE.findall(svg) if image == image_id)
    left, top, width, height = (round(value) for value in logos.crop_box(transform, values))
    box_ratio_height = round(width * float(box_height) / float(box_width))
    subprocess.run(
        ['magick', '-', '-crop', f'{width}x{height}{max(left, 0):+d}{max(top, 0):+d}', '+repage',
         '-resize', f'{width}x{box_ratio_height}!', '-strip', '-quality', '90', str(target)],
        input=image_data,
        check=True,
    )


def main(assets_dir, output_dir):
    logos = load_brand_logos()
    output_dir.mkdir(parents=True, exist_ok=True)
    exported = 0
    for name, svg in collection_screens(assets_dir):
        export_banner(svg, output_dir / f'{to_slug(name)}.webp', logos)
        exported += 1
    if not exported:
        sys.exit(f'No se encontraron wireframes «{SCREEN_PREFIX}…»')


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))
