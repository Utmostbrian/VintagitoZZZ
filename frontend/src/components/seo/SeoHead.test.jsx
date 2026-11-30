import { render, waitFor } from '@testing-library/react';
import { SOCIAL_IMAGE_TRANSFORMS } from '@vintagitozzz/database/seo';
import { describe, expect, it } from 'vitest';
import { renderCatalogRoute } from '@/features/catalog/testing';
import { env } from '@/lib/env';
import { db } from '@/mocks/db';
import { canonicalUrl, jsonLdBlocks, metaContent } from '@/test/head';
import { NoIndex, SeoHead } from './SeoHead';

const brand = () => db.site.bloques.seo;

function renderSeoHead(props, url = '/vista') {
  renderCatalogRoute({ path: 'vista', element: <SeoHead path="/vista" {...props} />, url });
  return waitFor(() => expect(canonicalUrl()).toBeDefined());
}

describe('SeoHead', () => {
  it('titula la vista con la marca de SiteContent y la canónica no lleva la query', async () => {
    await renderSeoHead({ title: 'Vintage', description: 'Prendas de los 90' }, '/vista?q=chaqueta&orden=precio_asc');

    expect(document.title).toBe(`Vintage | ${brand().titulo}`);
    expect(metaContent('name="description"')).toBe('Prendas de los 90');
    expect(canonicalUrl()).toBe(`${env.siteUrl}/vista`);
    expect(metaContent('property="og:url"')).toBe(`${env.siteUrl}/vista`);
    expect(metaContent('property="og:site_name"')).toBe(brand().titulo);
    expect(metaContent('name="twitter:card"')).toBe('summary_large_image');
  });

  it('sin título ni descripción propios usa el nombre y el texto de la marca', async () => {
    await renderSeoHead({});

    expect(document.title).toBe(brand().titulo);
    expect(metaContent('name="description"')).toBe(brand().texto);
  });

  it('sin imagen propia comparte la portada del sitio en el tamaño de redes sociales', async () => {
    await renderSeoHead({});
    const cover = db.site.bloques.portada;

    expect(metaContent('property="og:image"')).toBe(
      `https://res.cloudinary.com/${env.cloudinaryCloudName}/image/upload/${SOCIAL_IMAGE_TRANSFORMS}/${env.cloudinaryFolder}/${cover.cloudinary_public_id}`,
    );
    expect(metaContent('property="og:image:alt"')).toBe(cover.texto_alternativo);
  });

  it('una imagen local de la tienda se comparte con la URL absoluta del sitio', async () => {
    await renderSeoHead({ image: { source: '/assets/collections/vintage.webp', alt: 'Colección vintage' } });

    expect(metaContent('property="og:image"')).toBe(`${env.siteUrl}/assets/collections/vintage.webp`);
    expect(metaContent('name="twitter:image:alt"')).toBe('Colección vintage');
  });

  it('las migas empiezan en la portada de la marca y van junto al JSON-LD propio de la vista', async () => {
    const page = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Vintage' };
    await renderSeoHead({ jsonLd: [page], breadcrumbs: [{ name: 'Vintage', path: '/catalogo/vintage' }] });

    expect(jsonLdBlocks()).toEqual([
      page,
      expect.objectContaining({
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: brand().titulo, item: `${env.siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Vintage', item: `${env.siteUrl}/catalogo/vintage` },
        ],
      }),
    ]);
  });

  it('un texto del JSON-LD no puede cerrar la etiqueta script', async () => {
    await renderSeoHead({ jsonLd: [{ '@type': 'Thing', name: '</script><script>alert(1)</script>' }] });

    const [script] = document.querySelectorAll('script[type="application/ld+json"]');
    expect(script.innerHTML).not.toContain('</script>');
    expect(jsonLdBlocks()[0].name).toBe('</script><script>alert(1)</script>');
  });

  it('sin el bloque seo del sitio la marca es el dominio de la tienda', async () => {
    delete db.site.bloques.seo;
    renderCatalogRoute({ path: 'vista', element: <SeoHead path="/vista" title="Vintage" />, url: '/vista' });

    await waitFor(() => expect(document.title).toBe(`Vintage | ${new URL(env.siteUrl).hostname}`));
  });

  it.each([
    ['/vista', '/vista', 'Vintage'],
    ['/vista?prenda=p1', '/prenda/p1', 'Chaqueta'],
  ])('en %s solo una cabecera queda puesta: la de la vista o la de la ficha abierta', async (url, path, title) => {
    const heads = (
      <>
        <SeoHead path="/vista" title="Vintage" />
        <SeoHead path="/prenda/p1" title="Chaqueta" type="product" />
      </>
    );
    renderCatalogRoute({ path: 'vista', element: heads, url });

    await waitFor(() => expect(canonicalUrl()).toBe(`${env.siteUrl}${path}`));
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(document.head.querySelectorAll('title')).toHaveLength(1);
    expect(document.title).toBe(`${title} | ${brand().titulo}`);
  });
});

describe('NoIndex', () => {
  it('pide a los buscadores no indexar la vista ni seguir sus enlaces', () => {
    render(<NoIndex />);

    expect(metaContent('name="robots"')).toBe('noindex, nofollow');
  });
});
