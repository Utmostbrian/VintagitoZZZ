import mongoose from 'mongoose';
import { Coleccion, PRODUCT_PAGE_SIZE, Product, SiteContent, Style } from '@vintagitozzz/database';
import {
  breadcrumbJsonLd,
  cloudinaryImageUrl,
  collectionPageJsonLd,
  organizationJsonLd,
  productJsonLd,
  SOCIAL_IMAGE_TRANSFORMS,
  socialMetaTags,
  webSiteJsonLd,
} from '@vintagitozzz/database/seo';
import config from '../config/env.js';
import { memoizeFor } from '../utils/memoizeFor.js';
import { renderSitemap } from '../utils/seoTemplates.js';
import { availableStockFilter, effectiveStockState } from '../utils/stockState.js';
import { MINUTE_MS } from '../utils/time.js';

const SITEMAP_TTL_MS = 20 * MINUTE_MS;
// Límite del protocolo sitemaps por archivo (sitemaps.org).
const SITEMAP_MAX_URLS = 50_000;
const SITEMAP_PRIORITY = { home: '1.0', style: '0.9', collection: '0.85', product: '0.8' };
const RELATED_PRODUCTS_LIMIT = 4;
const SEARCH_PARAM = 'q';
const PUBLISHED = { estado_publicacion: 'publicada' };
const NEWEST_FIRST = { _id: -1 };

// Proyecciones explícitas: costo, teléfonos, clientes y campos internos nunca salen de la base.
const PRODUCT_FIELDS = 'titulo descripcion sku precio imagenes estado_stock reservado_hasta estilo_id coleccion_id';
const TAXONOMY_FIELDS = 'nombre slug descripcion imagen portada estilo_id';
const LINK_FIELDS = 'titulo';
const BRAND_BLOCKS = { seo: 'seo', cover: 'portada' };

const siteUrl = (path) => `${config.SITE_URL}${path}`;
const productUrl = (id) => siteUrl(`/prenda/${id}`);
// Un slug ausente (catálogo sin colección) no agrega segmento.
const catalogPath = (...slugs) => ['/catalogo', ...slugs.filter(Boolean)].join('/');

/** Rutas «/…» son recursos estáticos de la tienda; el resto, public_id relativo a la carpeta de Cloudinary. */
function publicImageUrl(source, transforms) {
  if (!source) return undefined;
  if (source.startsWith('/')) return siteUrl(source);
  if (/^https?:\/\//.test(source)) return source;
  return cloudinaryImageUrl({
    cloudName: config.CLOUDINARY_CLOUD_NAME,
    folder: config.CLOUDINARY_FOLDER,
    publicId: source,
    transforms,
  });
}

const socialImage = (source, alt) => ({ url: publicImageUrl(source, SOCIAL_IMAGE_TRANSFORMS), alt });
const productLinks = (products) => products.map(({ _id, titulo }) => ({ name: titulo, url: productUrl(_id) }));

// La marca sale de los bloques «seo» y «portada» de SiteContent; sin ellos, del dominio configurado.
async function loadBrand() {
  const blocks = await SiteContent.find(
    { bloque: { $in: Object.values(BRAND_BLOCKS) } },
    'bloque titulo texto cloudinary_public_id texto_alternativo',
  ).lean();
  const byName = Object.fromEntries(blocks.map((block) => [block.bloque, block]));
  const seo = byName[BRAND_BLOCKS.seo];
  const cover = byName[BRAND_BLOCKS.cover];
  return {
    name: seo?.titulo || new URL(config.SITE_URL).hostname,
    description: seo?.texto ?? '',
    image: socialImage(cover?.cloudinary_public_id, cover?.texto_alternativo),
  };
}

const homeCrumb = (brand) => ({ name: brand.name, url: siteUrl('/') });

// El slug vigente gana sobre uno histórico de otro documento que lo haya reutilizado.
async function findBySlug(Model, filter, slug) {
  return (await Model.findOne({ ...filter, slug }, TAXONOMY_FIELDS).lean())
    ?? Model.findOne({ ...filter, slugs_previos: slug }, TAXONOMY_FIELDS).lean();
}

const findAvailableProducts = (filter, limit) =>
  Product.find({ ...PUBLISHED, ...availableStockFilter(), ...filter }, LINK_FIELDS)
    .sort(NEWEST_FIRST)
    .limit(limit)
    .lean();

// Primero la misma colección; si no alcanza, se completa con el mismo estilo.
async function findRelatedProducts(product) {
  const sameCollection = await findAvailableProducts(
    { _id: { $ne: product._id }, coleccion_id: product.coleccion_id._id },
    RELATED_PRODUCTS_LIMIT,
  );
  if (sameCollection.length === RELATED_PRODUCTS_LIMIT) return sameCollection;
  const excluded = [product._id, ...sameCollection.map(({ _id }) => _id)];
  const sameStyle = await findAvailableProducts(
    { _id: { $nin: excluded }, estilo_id: product.estilo_id._id },
    RELATED_PRODUCTS_LIMIT - sameCollection.length,
  );
  return [...sameCollection, ...sameStyle];
}

function landingPage(brand, styles) {
  const url = siteUrl('/');
  return {
    title: brand.name,
    description: brand.description,
    canonical: url,
    social: socialMetaTags({ type: 'website', siteName: brand.name, title: brand.name, description: brand.description, url, image: brand.image }),
    jsonLd: [
      organizationJsonLd({ name: brand.name, url }),
      webSiteJsonLd({ name: brand.name, url, searchUrl: siteUrl(catalogPath()), searchParam: SEARCH_PARAM }),
    ],
    heading: brand.name,
    image: brand.image,
    paragraphs: [brand.description],
    links: { label: 'Estilos', items: styles.map(({ nombre, slug }) => ({ name: nombre, url: siteUrl(catalogPath(slug)) })) },
  };
}

function catalogPage({ brand, style, collection, products }) {
  const taxonomy = collection ?? style;
  const url = siteUrl(catalogPath(style.slug, collection?.slug));
  const title = `${taxonomy.nombre} | ${brand.name}`;
  const description = taxonomy.descripcion || brand.description;
  const coverSource = taxonomy.portada || taxonomy.imagen;
  const image = coverSource ? socialImage(coverSource, taxonomy.nombre) : brand.image;
  const items = productLinks(products);
  const crumbs = [homeCrumb(brand), { name: style.nombre, url: siteUrl(catalogPath(style.slug)) }];
  if (collection) crumbs.push({ name: collection.nombre, url });
  return {
    title,
    description,
    canonical: url,
    social: socialMetaTags({ type: 'website', siteName: brand.name, title, description, url, image }),
    jsonLd: [collectionPageJsonLd({ name: taxonomy.nombre, description, url, items }), breadcrumbJsonLd(crumbs)],
    heading: taxonomy.nombre,
    image,
    paragraphs: [description],
    links: { label: 'Prendas disponibles', items },
  };
}

function productPage({ brand, product, related }) {
  const { estilo_id: style, coleccion_id: collection } = product;
  const url = productUrl(product._id);
  const title = `${product.titulo} | ${brand.name}`;
  const description = product.descripcion || brand.description;
  const image = socialImage(product.imagenes[0], product.titulo);
  const crumbs = [
    homeCrumb(brand),
    { name: style.nombre, url: siteUrl(catalogPath(style.slug)) },
    { name: collection.nombre, url: siteUrl(catalogPath(style.slug, collection.slug)) },
    { name: product.titulo, url },
  ];
  const inStock = effectiveStockState(product) === 'disponible';
  return {
    title,
    description,
    canonical: url,
    social: socialMetaTags({ type: 'product', siteName: brand.name, title, description, url, image }),
    jsonLd: [
      productJsonLd({
        name: product.titulo,
        description,
        sku: product.sku,
        url,
        images: product.imagenes.map((source) => publicImageUrl(source)),
        price: product.precio,
        currency: config.CURRENCY_CODE,
        inStock,
      }),
      breadcrumbJsonLd(crumbs),
    ],
    heading: product.titulo,
    image,
    paragraphs: [description, `${product.precio} ${config.CURRENCY_CODE}`],
    links: { label: 'Prendas disponibles del mismo estilo', items: productLinks(related) },
  };
}

async function sitemapEntries() {
  const styles = await Style.find({ activo: true }, 'slug').lean();
  const styleSlugs = new Map(styles.map(({ _id, slug }) => [String(_id), slug]));
  const collections = await Coleccion.find({ activa: true, estilo_id: { $in: [...styleSlugs.keys()] } }, 'slug estilo_id').lean();
  const taxonomyEntries = [
    { loc: siteUrl('/'), changefreq: 'daily', priority: SITEMAP_PRIORITY.home },
    ...styles.map(({ slug }) => ({ loc: siteUrl(catalogPath(slug)), priority: SITEMAP_PRIORITY.style })),
    ...collections.map(({ slug, estilo_id: styleId }) => ({
      loc: siteUrl(catalogPath(styleSlugs.get(String(styleId)), slug)),
      priority: SITEMAP_PRIORITY.collection,
    })),
  ];
  const products = await Product.find({ ...PUBLISHED, ...availableStockFilter() }, 'imagenes updatedAt')
    .sort(NEWEST_FIRST)
    .limit(Math.max(SITEMAP_MAX_URLS - taxonomyEntries.length, 0))
    .lean();
  return [
    ...taxonomyEntries,
    ...products.map(({ _id, updatedAt, imagenes }) => ({
      loc: productUrl(_id),
      lastmod: updatedAt.toISOString(),
      priority: SITEMAP_PRIORITY.product,
      images: imagenes.map((source) => publicImageUrl(source)),
    })),
  ];
}

/** Páginas pre-renderizadas para bots y sitemap: solo contenido público y publicado. */
class SeoService {
  constructor() {
    this.sitemapXml = memoizeFor(SITEMAP_TTL_MS, async () => renderSitemap(await sitemapEntries()));
  }

  async renderLanding() {
    const [brand, styles] = await Promise.all([
      loadBrand(),
      Style.find({ activo: true }, 'nombre slug').sort({ orden: 1 }).lean(),
    ]);
    return { page: landingPage(brand, styles) };
  }

  /** Un slug histórico de estilo o colección devuelve redirectTo con la URL pública vigente. */
  async renderCatalog(styleSlug, collectionSlug) {
    const urlStyle = await findBySlug(Style, { activo: true }, styleSlug);
    if (!urlStyle) return null;
    // El slug de colección es único global: una colección movida a otro estilo (D-04) redirige a su estilo actual.
    const collection = collectionSlug ? await findBySlug(Coleccion, { activa: true }, collectionSlug) : null;
    if (collectionSlug && !collection) return null;
    const style = collection && !collection.estilo_id.equals(urlStyle._id)
      ? await Style.findOne({ _id: collection.estilo_id, activo: true }, TAXONOMY_FIELDS).lean()
      : urlStyle;
    if (!style) return null;
    const canonicalPath = catalogPath(style.slug, collection?.slug);
    if (canonicalPath !== catalogPath(styleSlug, collectionSlug)) return { redirectTo: siteUrl(canonicalPath) };
    const filter = collection ? { coleccion_id: collection._id } : { estilo_id: style._id };
    const [brand, products] = await Promise.all([loadBrand(), findAvailableProducts(filter, PRODUCT_PAGE_SIZE.max)]);
    return { page: catalogPage({ brand, style, collection, products }) };
  }

  /** Borradores, programadas e ids inválidos no existen para los bots. */
  async renderProduct(id) {
    if (!mongoose.isValidObjectId(id)) return null;
    const product = await Product.findOne({ _id: id, ...PUBLISHED }, PRODUCT_FIELDS)
      .populate('estilo_id', 'nombre slug')
      .populate('coleccion_id', 'nombre slug')
      .lean();
    if (!product) return null;
    const isSold = effectiveStockState(product) === 'vendida';
    const [brand, related] = await Promise.all([loadBrand(), isSold ? findRelatedProducts(product) : []]);
    return { page: productPage({ brand, product, related }) };
  }
}

export default new SeoService();
