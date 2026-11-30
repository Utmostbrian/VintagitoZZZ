"""Importa la captura de cada perfil de «¡Nuestras Redes!» del wireframe «01 · Home — MÓVIL».

El wireframe pinta cada captura en uno o más rects apilados con el recorte de su pattern (el de Instagram salta la
franja de seguidores). El archivo une esos tramos en orden, sin agrandar y sin metadatos, así que la tarjeta lo
muestra entero y el código no guarda recortes. Se sube a Cloudinary como site/<nombre> (perfiles de seed/site.json).

Uso: python3 scripts/assets/social-captures.py <Assets> <carpeta de salida>
"""
import base64
import hashlib
import importlib.util
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

BRAND_LOGOS = Path(__file__).resolve().parent / 'brand-logos.py'
SCREEN = '01 · Home — MÓVIL'
CAPTURES = {
    'ae1b12417b46732eb185d6e6322ff739': 'social-instagram-profile',
    '6de3ede347401f841200dfcc0c6be950': 'social-tiktok-profile',
}
PATTERN_RECT = re.compile(r'<rect x="[-\d.]+" y="([-\d.]+)" width="[\d.]+" height="[\d.]+" fill="url\(#(\w+)\)"/>')


def load_brand_logos():
    spec = importlib.util.spec_from_file_location('brand_logos', BRAND_LOGOS)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def screen_svg(assets_dir):
    for path in (assets_dir / 'WIREFRAMES').rglob('*.svg'):
        if unicodedata.normalize('NFC', path.stem) == SCREEN and not path.name.startswith('._'):
            return path.read_text()
    sys.exit(f'No se encontró el wireframe «{SCREEN}»')


def export_capture(image_data, crops, target):
    command = ['magick', '-']
    for left, top, width, height in crops:
        command += ['(', '-clone', '0', '-crop', f'{width}x{height}{left:+d}{top:+d}', '+repage', ')']
    subprocess.run([*command, '-delete', '0', '-append', '-strip', str(target)], input=image_data, check=True)


def main(assets_dir, output_dir):
    logos = load_brand_logos()
    # El primer tramo de Instagram usa scale(x y) no uniforme: el recorte debe tomar cada escala por separado.
    assert logos.crop_box('scale', '0.5 0.25') == (0, 0, 2, 4), 'crop_box no respeta scale(x y)'
    svg = screen_svg(assets_dir)
    patterns = {pattern: (image, transform, values) for pattern, image, transform, values in logos.PATTERN.findall(svg)}
    rects = sorted((float(top), pattern) for top, pattern in PATTERN_RECT.findall(svg) if pattern in patterns)
    output_dir.mkdir(parents=True, exist_ok=True)
    pending = dict(CAPTURES)
    for image_id, _, _, data in logos.IMAGE.findall(svg):
        image_data = base64.b64decode(data)
        name = pending.pop(hashlib.md5(image_data).hexdigest(), None)
        if not name:
            continue
        crops = [
            tuple(round(value) for value in logos.crop_box(*patterns[pattern][1:]))
            for _, pattern in rects
            if patterns[pattern][0] == image_id
        ]
        export_capture(image_data, crops, output_dir / f'{name}.png')
    if pending:
        sys.exit(f'No se encontraron en «{SCREEN}»: {sorted(pending.values())}')


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))
