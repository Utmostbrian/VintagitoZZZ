"""Copia los SVG de los wireframes sin las imágenes incrustadas y anota de qué archivo de Assets/ sale cada una.

Las imágenes que no coinciden con ningún archivo se guardan aparte con su hash como nombre.
Uso: python3 scripts/wireframes/strip-svg.py <Assets> <carpeta de salida>
"""
import base64
import hashlib
import re
import sys
from pathlib import Path

EMBEDDED_IMAGE = re.compile(r'xlink:href="data:image/(\w+);base64,([^"]+)"')
UNMATCHED_DIR = '_imagenes-sin-asset'


def asset_index(assets_dir):
    return {
        hashlib.md5(path.read_bytes()).hexdigest(): path.relative_to(assets_dir).as_posix()
        for path in assets_dir.rglob('*')
        if path.is_file() and not path.name.startswith('._') and 'WIREFRAMES' not in path.parts
    }


def strip_svg(svg, index, unmatched_dir):
    def reference(match):
        extension, data = match.group(1), base64.b64decode(match.group(2))
        digest = hashlib.md5(data).hexdigest()
        if digest in index:
            return f'xlink:href="asset:{index[digest]}"'
        (unmatched_dir / f'{digest}.{extension}').write_bytes(data)
        return f'xlink:href="sin-asset:{digest}.{extension}"'

    return EMBEDDED_IMAGE.sub(reference, svg)


def main(assets_dir, output_dir):
    index = asset_index(assets_dir)
    unmatched_dir = output_dir / UNMATCHED_DIR
    unmatched_dir.mkdir(parents=True, exist_ok=True)
    for svg_path in (assets_dir / 'WIREFRAMES').rglob('*.svg'):
        if svg_path.name.startswith('._'):
            continue
        target = output_dir / svg_path.parent.name / svg_path.name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(strip_svg(svg_path.read_text(), index, unmatched_dir))


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))
