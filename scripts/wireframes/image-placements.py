"""Tabla de imágenes por pantalla (origen, caja, rotación y recorte) a partir de los SVG de strip-svg.py.

Uso: python3 scripts/wireframes/image-placements.py <carpeta de strip-svg.py> <tabla .md>
"""
import importlib.util
import re
import sys
import unicodedata
from pathlib import Path

EXTRACTOR = Path(__file__).resolve().parent.parent / 'assets' / 'extract-wireframe-images.py'
IMAGE = re.compile(r'<image id="([^"]+)" width="([^"]+)" height="([^"]+)"[^>]*xlink:href="([^"]+)"')
BOX_ATTRIBUTES = ('x', 'y', 'width', 'height', 'rx')
HEADER = [
    '# Imágenes por pantalla (extraído de los SVG de los wireframes)',
    '',
    'Coordenadas en el lienzo de 1440 px. `Recorte` es la matriz del pattern (objectBoundingBox) que indica qué',
    'parte de la imagen se ve, calculada sobre el tamaño original y no sobre el WebP importado.',
    '',
]


def extracted_names():
    spec = importlib.util.spec_from_file_location('extractor', EXTRACTOR)
    extractor = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(extractor)
    return {digest: target.replace('.png', '.webp') for digest, (_, target) in extractor.WIREFRAME_IMAGES.items()}


def source_label(reference, names):
    kind, _, value = reference.partition(':')
    if kind == 'asset':
        return value
    digest = value.split('.')[0]
    return f'extraída: /{names[digest]}' if digest in names else f'foto o captura sin asset ({digest[:8]})'


def placements(svg, names):
    for image_id, width, height, reference in IMAGE.findall(svg):
        pattern = re.compile(r'<pattern id="([^"]+)"[^>]*>\s*<use xlink:href="#' + image_id + r'"(?: transform="([^"]*)")?')
        for pattern_id, crop in pattern.findall(svg):
            for element in re.findall(r'<(?:rect|path)[^>]*fill="url\(#' + pattern_id + r'\)"[^>]*>', svg):
                attributes = dict(re.findall(r'([\w-]+)="([^"]*)"', element))
                box = ' '.join(f'{name}={attributes[name]}' for name in BOX_ATTRIBUTES if name in attributes) or f"path {attributes['d'][:40]}"
                yield f"| {source_label(reference, names)} | {width}×{height} | {box} | {attributes.get('transform', '')} | {crop} |"


def main(stripped_dir, table_path):
    names = extracted_names()
    lines = list(HEADER)
    for svg_path in sorted(stripped_dir.glob('*/*.svg')):
        title = unicodedata.normalize('NFC', f'{svg_path.parent.name}/{svg_path.name}')
        lines += [f'## {title}', '', '| Imagen | Tamaño original | Caja | Transformación | Recorte |', '|---|---|---|---|---|']
        lines += placements(svg_path.read_text(), names)
        lines.append('')
    table_path.write_text('\n'.join(lines))


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))
