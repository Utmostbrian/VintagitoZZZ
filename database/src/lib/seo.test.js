import { describe, expect, it } from 'vitest';
import {
  breadcrumbJsonLd,
  cloudinaryImageUrl,
  collectionPageJsonLd,
  organizationJsonLd,
  productJsonLd,
  RETURN_POLICY_CATEGORIES,
  serializeJsonLd,
  SOCIAL_IMAGE_TRANSFORMS,
  socialMetaTags,
  webSiteJsonLd,
} from './seo';

const SITE = 'https://tienda.example.test';

describe('cloudinaryImageUrl', () => {
  it('arma la URL de entrega con transformación, carpeta sin barras sobrantes y public_id relativo', () => {
    expect(cloudinaryImageUrl({ cloudName: 'nube', folder: '/raiz/', publicId: 'products/a1', transforms: SOCIAL_IMAGE_TRANSFORMS }))
      .toBe('https://res.cloudinary.com/nube/image/upload/w_1200,h_630,c_fill,f_auto,q_auto/raiz/products/a1');
  });

  it('sin transformación entrega el original', () => {
    expect(cloudinaryImageUrl({ cloudName: 'nube', folder: 'raiz', publicId: 'site/p' }))
      .toBe('https://res.cloudinary.com/nube/image/upload/raiz/site/p');
  });
});

describe('serializeJsonLd', () => {
  it('escapa «<» para que un texto con </script> no cierre la etiqueta', () => {
    const json = serializeJsonLd({ name: '</script><script>alert(1)</script>' });
    expect(json).not.toContain('<');
    expect(JSON.parse(json).name).toBe('</script><script>alert(1)</script>');
  });
});

describe('JSON-LD de schema.org', () => {
  it('Organization y WebSite con SearchAction sobre el parámetro de búsqueda', () => {
    expect(organizationJsonLd({ name: 'Marca', url: SITE })).toEqual({
      '@context': 'https://schema.org', '@type': 'Organization', name: 'Marca', url: SITE,
    });
    expect(webSiteJsonLd({ name: 'Marca', url: SITE, searchUrl: `${SITE}/catalogo`, searchParam: 'q' })).toEqual({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Marca',
      url: SITE,
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${SITE}/catalogo?q={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    });
  });

  it('CollectionPage con ItemList numerado desde 1', () => {
    const page = collectionPageJsonLd({
      name: 'Denim', description: 'Prendas de denim', url: `${SITE}/catalogo/denim`,
      items: [{ name: 'Chaqueta', url: `${SITE}/prenda/1` }, { name: 'Jean', url: `${SITE}/prenda/2` }],
    });
    expect(page['@type']).toBe('CollectionPage');
    expect(page.mainEntity.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Chaqueta', url: `${SITE}/prenda/1` },
      { '@type': 'ListItem', position: 2, name: 'Jean', url: `${SITE}/prenda/2` },
    ]);
  });

  it('Product con Offer usada, precio numérico, moneda, sku y disponibilidad', () => {
    const base = { name: 'Chaqueta', description: 'Azul', sku: 'VTZ-1', url: `${SITE}/prenda/1`, images: ['img'], price: 120.5, currency: 'XTS' };
    expect(productJsonLd({ ...base, inStock: true })).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: 'Chaqueta',
      description: 'Azul',
      sku: 'VTZ-1',
      image: ['img'],
      url: `${SITE}/prenda/1`,
      offers: {
        '@type': 'Offer',
        url: `${SITE}/prenda/1`,
        price: 120.5,
        priceCurrency: 'XTS',
        availability: 'https://schema.org/InStock',
        itemCondition: 'https://schema.org/UsedCondition',
      },
    });
    expect(productJsonLd({ ...base, inStock: false }).offers.availability).toBe('https://schema.org/OutOfStock');
  });

  it('Product con envío y devoluciones de la tienda para las fichas de comerciante', () => {
    const base = { name: 'Chaqueta', sku: 'VTZ-1', url: `${SITE}/prenda/1`, images: ['img'], price: 120.5, currency: 'XTS', inStock: true };
    const shipping = { pais: 'BO', costo: 15, dias_preparacion: { min: 0, max: 1 }, dias_transito: { min: 1, max: 3 } };
    const returnPolicy = { pais: 'BO', categoria: 'plazo_limitado', dias: 7, metodo: 'tienda', cargo: 'cliente' };
    const days = (min, max) => ({ '@type': 'QuantitativeValue', minValue: min, maxValue: max, unitCode: 'DAY' });

    const { offers } = productJsonLd({ ...base, shipping, returnPolicy });

    expect(offers.shippingDetails).toEqual({
      '@type': 'OfferShippingDetails',
      shippingRate: { '@type': 'MonetaryAmount', value: 15, currency: 'XTS' },
      shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'BO' },
      deliveryTime: { '@type': 'ShippingDeliveryTime', handlingTime: days(0, 1), transitTime: days(1, 3) },
    });
    expect(offers.hasMerchantReturnPolicy).toEqual({
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'BO',
      returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
      merchantReturnDays: 7,
      returnMethod: 'https://schema.org/ReturnInStore',
      returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
    });
  });

  it('una tienda sin devoluciones solo declara país y categoría, y sin políticas no inventa ninguna', () => {
    const base = { name: 'Chaqueta', sku: 'VTZ-1', url: `${SITE}/prenda/1`, images: ['img'], price: 120.5, currency: 'XTS', inStock: true };
    const returnPolicy = { pais: 'BO', categoria: 'no_permitidas', dias: null, metodo: null, cargo: null };

    expect(productJsonLd({ ...base, returnPolicy }).offers.hasMerchantReturnPolicy).toEqual({
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'BO',
      returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
    });
    const { offers } = productJsonLd({ ...base, shipping: null, returnPolicy: undefined });
    expect(offers).not.toHaveProperty('shippingDetails');
    expect(offers).not.toHaveProperty('hasMerchantReturnPolicy');
    expect(Object.keys(RETURN_POLICY_CATEGORIES)).toEqual(['plazo_limitado', 'sin_plazo', 'no_permitidas']);
  });

  it('BreadcrumbList con posiciones en orden', () => {
    expect(breadcrumbJsonLd([{ name: 'Inicio', url: SITE }, { name: 'Denim', url: `${SITE}/catalogo/denim` }]).itemListElement)
      .toEqual([
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITE },
        { '@type': 'ListItem', position: 2, name: 'Denim', item: `${SITE}/catalogo/denim` },
      ]);
  });
});

describe('socialMetaTags', () => {
  const SOCIAL_IMAGE_URL = cloudinaryImageUrl({ cloudName: 'nube', folder: 'raiz', publicId: 'products/a1', transforms: SOCIAL_IMAGE_TRANSFORMS });

  it('genera Open Graph completo y la tarjeta summary_large_image de Twitter', () => {
    const tags = socialMetaTags({
      type: 'product', siteName: 'Marca', title: 'Chaqueta', description: 'Azul', url: `${SITE}/prenda/1`,
      image: { url: SOCIAL_IMAGE_URL, alt: 'Chaqueta azul' },
    });
    expect(tags).toEqual([
      { property: 'og:type', content: 'product' },
      { property: 'og:site_name', content: 'Marca' },
      { property: 'og:title', content: 'Chaqueta' },
      { property: 'og:description', content: 'Azul' },
      { property: 'og:url', content: `${SITE}/prenda/1` },
      { property: 'og:image', content: SOCIAL_IMAGE_URL },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: 'Chaqueta azul' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: 'Chaqueta' },
      { name: 'twitter:description', content: 'Azul' },
      { name: 'twitter:image', content: SOCIAL_IMAGE_URL },
      { name: 'twitter:image:alt', content: 'Chaqueta azul' },
    ]);
  });

  it('una imagen sin la transformación social no declara un tamaño que no tiene', () => {
    const tags = socialMetaTags({
      type: 'website', siteName: 'Marca', title: 'T', description: 'D', url: SITE,
      image: { url: `${SITE}/assets/collections/local.webp`, alt: 'Portada local' },
    });
    const properties = tags.map((tag) => tag.property ?? tag.name);
    expect(properties).toEqual(expect.arrayContaining(['og:image', 'og:image:alt', 'twitter:image']));
    expect(properties).not.toContain('og:image:width');
    expect(properties).not.toContain('og:image:height');
  });

  it('sin imagen omite las etiquetas de imagen en vez de dejarlas vacías', () => {
    const tags = socialMetaTags({ type: 'website', siteName: 'Marca', title: 'T', description: '', url: SITE });
    expect(tags.some(({ content }) => !content)).toBe(false);
    expect(tags.some((tag) => (tag.property ?? tag.name).includes('image'))).toBe(false);
  });
});
