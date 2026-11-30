import { createHash } from 'node:crypto';
import { serializeJsonLd } from '@vintagitozzz/database/seo';

const MARKUP_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' };
const SITEMAP_NAMESPACE = 'http://www.sitemaps.org/schemas/sitemap/0.9';
const SITEMAP_IMAGE_NAMESPACE = 'http://www.google.com/schemas/sitemap-image/1.1';
const MERCHANT_NAMESPACE = 'http://base.google.com/ns/1.0';

/** Escapa texto para HTML y XML: ningún dato de la base puede abrir etiquetas ni cerrar atributos. */
export const escapeMarkup = (text) => String(text ?? '').replace(/[&<>"']/g, (char) => MARKUP_ESCAPES[char]);

const metaTag = ({ property, name, content }) =>
  `<meta ${property ? `property="${escapeMarkup(property)}"` : `name="${escapeMarkup(name)}"`} content="${escapeMarkup(content)}">`;

const jsonLdTag = (data) => `<script type="application/ld+json">${serializeJsonLd(data)}</script>`;

// Un bot ya está en la URL pública y no se mueve; quien llega al dominio del API pasa a la tienda.
const redirectScript = (canonical) =>
  `if(location.origin!==${serializeJsonLd(new URL(canonical).origin)})location.replace(${serializeJsonLd(canonical)});`;

const sha256Base64 = (text) => createHash('sha256').update(text).digest('base64');

function linkList({ label, items }) {
  if (!items.length) return '';
  const links = items.map(({ name, url }) => `<li><a href="${escapeMarkup(url)}">${escapeMarkup(name)}</a></li>`);
  return `<nav aria-label="${escapeMarkup(label)}"><ul>${links.join('')}</ul></nav>`;
}

function pageBody({ heading, image, paragraphs = [], links }) {
  return [
    `<h1>${escapeMarkup(heading)}</h1>`,
    image?.url ? `<img src="${escapeMarkup(image.url)}" alt="${escapeMarkup(image.alt)}">` : '',
    ...paragraphs.filter(Boolean).map((text) => `<p>${escapeMarkup(text)}</p>`),
    links ? linkList(links) : '',
  ].join('');
}

function htmlDocument({ head, body }) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${head}</head><body>${body}</body></html>`;
}

/**
 * HTML semántico para bots: metadatos, JSON-LD y contenido. Devuelve también el hash del script de
 * redirección para permitirlo en la CSP sin abrir 'unsafe-inline'.
 */
export function renderSeoPage(page) {
  const script = redirectScript(page.canonical);
  const head = [
    `<title>${escapeMarkup(page.title)}</title>`,
    metaTag({ name: 'description', content: page.description }),
    `<link rel="canonical" href="${escapeMarkup(page.canonical)}">`,
    ...page.social.map(metaTag),
    ...page.jsonLd.map(jsonLdTag),
    `<script>${script}</script>`,
  ].join('');
  const fallbackLink = `<noscript><a href="${escapeMarkup(page.canonical)}">${escapeMarkup(page.heading)}</a></noscript>`;
  return { html: htmlDocument({ head, body: `<main>${pageBody(page)}</main>${fallbackLink}` }), scriptHash: sha256Base64(script) };
}

export function renderNotFoundPage({ heading }) {
  const head = `<title>${escapeMarkup(heading)}</title><meta name="robots" content="noindex">`;
  return htmlDocument({ head, body: `<main><h1>${escapeMarkup(heading)}</h1></main>` });
}

const xmlTag = (name, value) => `<${name}>${escapeMarkup(value)}</${name}>`;

function sitemapEntry({ loc, lastmod, changefreq, priority, images = [] }) {
  const tags = [
    xmlTag('loc', loc),
    lastmod && xmlTag('lastmod', lastmod),
    changefreq && xmlTag('changefreq', changefreq),
    xmlTag('priority', priority),
    ...images.map((image) => `<image:image>${xmlTag('image:loc', image)}</image:image>`),
  ];
  return `<url>${tags.filter(Boolean).join('')}</url>`;
}

export function renderSitemap(entries) {
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="${SITEMAP_NAMESPACE}" xmlns:image="${SITEMAP_IMAGE_NAMESPACE}">${entries.map(sitemapEntry).join('')}</urlset>`;
}

// Atributo g:<name> del feed: un arreglo repite la etiqueta, un objeto anida sub-atributos y lo vacío se omite.
function merchantField(name, value) {
  if (value == null || value === '') return '';
  if (Array.isArray(value)) return value.map((entry) => merchantField(name, entry)).join('');
  if (typeof value === 'object') return `<g:${name}>${merchantFields(value)}</g:${name}>`;
  return xmlTag(`g:${name}`, value);
}

const merchantFields = (attributes) => Object.entries(attributes).map(([name, value]) => merchantField(name, value)).join('');

/** Feed RSS 2.0 de Merchant Center (support.google.com/merchants/answer/160589), en fragmentos para transmitirlo. */
export const renderMerchantFeedStart = ({ title, link, description }) =>
  `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="${MERCHANT_NAMESPACE}"><channel>${xmlTag('title', title)}${xmlTag('link', link)}${xmlTag('description', description)}`;

export const renderMerchantFeedItem = (attributes) => `<item>${merchantFields(attributes)}</item>`;

export const MERCHANT_FEED_END = '</channel></rss>';
