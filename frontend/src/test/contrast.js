import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Contraste WCAG entre el color de texto y el fondo que dan las clases de tokens de theme.css.
 * Sube por los ancestros hasta hallar cada clase, como hace la cascada con un fondo transparente.
 */
const theme = readFileSync(path.resolve(import.meta.dirname, '../styles/theme.css'), 'utf8');
const colors = Object.fromEntries([...theme.matchAll(/--color-([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map(([, name, hex]) => [name, hex]));

function tokenColor(element, prefix) {
  const pattern = new RegExp(`(?:^|\\s)${prefix}-([\\w-]+)(?=\\s|$)`, 'g');
  for (let node = element; node; node = node.parentElement) {
    const match = [...(node.getAttribute?.('class') ?? '').matchAll(pattern)].find(([, name]) => colors[name]);
    if (match) return colors[match[1]];
  }
  throw new Error(`Sin clase ${prefix}-<token> en ${element.outerHTML.slice(0, 80)}`);
}

function luminance(hex) {
  const channels = hex.slice(1).match(/../g).map((pair) => {
    const value = parseInt(pair, 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/** `textPrefix` admite variantes como `placeholder:text`. */
export function contrastRatio(element, { textPrefix = 'text' } = {}) {
  const [lighter, darker] = [tokenColor(element, textPrefix), tokenColor(element, 'bg')].map(luminance).sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}
