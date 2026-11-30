// Sin dependencias: el Core API y la tienda la importan por @vintagitozzz/database/seo.
const SCHEMA_ORG = 'https://schema.org';
const SEARCH_TERM = 'search_term_string';

/** Tamaño que Open Graph y Twitter recomiendan para summary_large_image. */
export const SOCIAL_IMAGE_SIZE = { width: 1200, height: 630 };
export const SOCIAL_IMAGE_TRANSFORMS = `w_${SOCIAL_IMAGE_SIZE.width},h_${SOCIAL_IMAGE_SIZE.height},c_fill,f_auto,q_auto`;

/** URL de entrega de Cloudinary para un public_id relativo a la carpeta del ambiente (TRD v1.4 4.7). */
export function cloudinaryImageUrl({ cloudName, folder, publicId, transforms }) {
  const path = [transforms, folder.replace(/^\/+|\/+$/g, ''), publicId].filter(Boolean).join('/');
  return `https://res.cloudinary.com/${cloudName}/image/upload/${path}`;
}

/** JSON para un <script type="application/ld+json">: sin «<», un texto no puede cerrar la etiqueta. */
export const serializeJsonLd = (data) => JSON.stringify(data).replace(/</g, '\\u003c');

const listItems = (items, urlKey) =>
  items.map(({ name, url }, index) => ({ '@type': 'ListItem', position: index + 1, name, [urlKey]: url }));

export const organizationJsonLd = ({ name, url }) => ({ '@context': SCHEMA_ORG, '@type': 'Organization', name, url });

export const webSiteJsonLd = ({ name, url, searchUrl, searchParam }) => ({
  '@context': SCHEMA_ORG,
  '@type': 'WebSite',
  name,
  url,
  potentialAction: {
    '@type': 'SearchAction',
    target: { '@type': 'EntryPoint', urlTemplate: `${searchUrl}?${searchParam}={${SEARCH_TERM}}` },
    'query-input': `required name=${SEARCH_TERM}`,
  },
});

export const collectionPageJsonLd = ({ name, description, url, items }) => ({
  '@context': SCHEMA_ORG,
  '@type': 'CollectionPage',
  name,
  description,
  url,
  mainEntity: { '@type': 'ItemList', itemListElement: listItems(items, 'url') },
});

/** Valores del panel (bloque politicas_comerciales de SiteContent) → enumeraciones de schema.org. */
export const RETURN_POLICY_CATEGORIES = {
  plazo_limitado: 'MerchantReturnFiniteReturnWindow',
  sin_plazo: 'MerchantReturnUnlimitedWindow',
  no_permitidas: 'MerchantReturnNotPermitted',
};
export const RETURN_METHODS = { correo: 'ReturnByMail', tienda: 'ReturnInStore', kiosco: 'ReturnAtKiosk' };
export const RETURN_FEES = { gratis: 'FreeReturn', cliente: 'ReturnFeesCustomerResponsibility' };

const schemaOrgValue = (catalog, key) => key && `${SCHEMA_ORG}/${catalog[key]}`;
const dayRange = ({ min, max }) => ({ '@type': 'QuantitativeValue', minValue: min, maxValue: max, unitCode: 'DAY' });

const shippingDetailsJsonLd = (shipping, currency) => ({
  '@type': 'OfferShippingDetails',
  shippingRate: { '@type': 'MonetaryAmount', value: shipping.costo, currency },
  shippingDestination: { '@type': 'DefinedRegion', addressCountry: shipping.pais },
  deliveryTime: {
    '@type': 'ShippingDeliveryTime',
    handlingTime: dayRange(shipping.dias_preparacion),
    transitTime: dayRange(shipping.dias_transito),
  },
});

// Google rechaza días, método o costo en una política que no admite devoluciones.
function returnPolicyJsonLd({ pais, categoria, dias, metodo, cargo }) {
  const policy = {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: pais,
    returnPolicyCategory: schemaOrgValue(RETURN_POLICY_CATEGORIES, categoria),
  };
  if (categoria === 'no_permitidas') return policy;
  return Object.fromEntries(Object.entries({
    ...policy,
    merchantReturnDays: categoria === 'plazo_limitado' ? dias : undefined,
    returnMethod: schemaOrgValue(RETURN_METHODS, metodo),
    returnFees: schemaOrgValue(RETURN_FEES, cargo),
  }).filter(([, value]) => value != null));
}

/**
 * Prenda única de segunda mano: una sola unidad, en stock o agotada. Envío y devoluciones son los del
 * bloque politicas_comerciales; sin ellos se omiten en vez de inventarlos.
 */
export const productJsonLd = ({ name, description, sku, url, images, price, currency, inStock, shipping, returnPolicy }) => ({
  '@context': SCHEMA_ORG,
  '@type': 'Product',
  name,
  description,
  sku,
  image: images,
  url,
  offers: {
    '@type': 'Offer',
    url,
    price,
    priceCurrency: currency,
    availability: `${SCHEMA_ORG}/${inStock ? 'InStock' : 'OutOfStock'}`,
    itemCondition: `${SCHEMA_ORG}/UsedCondition`,
    ...(shipping && { shippingDetails: shippingDetailsJsonLd(shipping, currency) }),
    ...(returnPolicy && { hasMerchantReturnPolicy: returnPolicyJsonLd(returnPolicy) }),
  },
});

export const breadcrumbJsonLd = (items) => ({
  '@context': SCHEMA_ORG,
  '@type': 'BreadcrumbList',
  itemListElement: listItems(items, 'item'),
});

/** Etiquetas Open Graph y Twitter como { property | name, content }; omite las que no tienen valor. */
export function socialMetaTags({ type, siteName, title, description, url, image }) {
  const og = (property, content) => ({ property: `og:${property}`, content });
  const twitter = (name, content) => ({ name: `twitter:${name}`, content });
  const tags = [og('type', type), og('site_name', siteName), og('title', title), og('description', description), og('url', url)];
  if (image?.url) {
    tags.push(og('image', image.url));
    // El tamaño solo es cierto si la URL lleva la transformación social; un /assets o una URL externa van sin él.
    if (image.url.includes(`/${SOCIAL_IMAGE_TRANSFORMS}/`)) {
      tags.push(og('image:width', String(SOCIAL_IMAGE_SIZE.width)), og('image:height', String(SOCIAL_IMAGE_SIZE.height)));
    }
    tags.push(og('image:alt', image.alt));
  }
  tags.push(twitter('card', 'summary_large_image'), twitter('title', title), twitter('description', description));
  if (image?.url) tags.push(twitter('image', image.url), twitter('image:alt', image.alt));
  return tags.filter(({ content }) => content);
}
