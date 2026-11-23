"""Extrae de los SVG de los wireframes las imágenes del equipo UI que no vienen sueltas en Assets/.

Uso: python3 scripts/assets/extract-wireframe-images.py <Assets> <carpeta de salida>
"""
import base64
import hashlib
import re
import sys
import unicodedata
from pathlib import Path

WIREFRAME_IMAGES = {
    '621b059a96eaaa1e2681066e11d2c641': ('Inicio de sesión', 'assets/mascot/huellas.png'),
    '4f5b22fbdbd5b7c1b7458b15d3949092': ('Home_VINTAGITOZZZ', 'assets/mascot/gato-acostado.png'),
    '8ce346290d2ad0968d32959c0ee8cad3': ('Colección Vintage', 'assets/mascot/gato-brazos-arriba.png'),
    'f1fe53f01a67b4cb16f99a18135e1d6a': ('Home_VINTAGITOZZZ', 'assets/social/instagram.png'),
    '89f41063587201bf76e4def3e58cdd18': ('Home_VINTAGITOZZZ', 'assets/social/tiktok.png'),
    '725060f07fb176d067664034ca5b2c4d': ('carrito', 'assets/icons/basura.png'),
    'aebe687ce806594f51103f044b4f25ea': ('Home_VINTAGITOZZZ', 'assets/brands/dickies.png'),
}
EMBEDDED_IMAGE = re.compile(r'xlink:href="data:image/\w+;base64,([^"]+)"')


def embedded_images(svg_path):
    for match in EMBEDDED_IMAGE.finditer(svg_path.read_text()):
        data = base64.b64decode(match.group(1))
        yield hashlib.md5(data).hexdigest(), data


def screens_named(wireframes, screen):
    return [path for path in wireframes if screen in unicodedata.normalize('NFC', path.name) and not path.name.startswith('._')]


def main(assets_dir, output_dir):
    wireframes = list((assets_dir / 'WIREFRAMES').rglob('*.svg'))
    pending = dict(WIREFRAME_IMAGES)
    for digest, (screen, _) in WIREFRAME_IMAGES.items():
        for svg_path in screens_named(wireframes, screen):
            if digest not in pending:
                break
            for found, data in embedded_images(svg_path):
                if found in pending:
                    output = output_dir / pending.pop(found)[1]
                    output.parent.mkdir(parents=True, exist_ok=True)
                    output.write_bytes(data)
    if pending:
        sys.exit(f'No se encontraron en los wireframes: {sorted(target for _, target in pending.values())}')

if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))
