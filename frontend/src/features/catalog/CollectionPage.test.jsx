import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { env } from '@/lib/env';
import { db } from '@/mocks/db';
import { canonicalUrl, jsonLdOfType, metaContent } from '@/test/head';
import CollectionPage from './CollectionPage';
import { renderCatalogRoute } from './testing';

const renderCollection = (slug, search = '') =>
  renderCatalogRoute({ path: 'colecciones/:slug', element: <CollectionPage />, url: `/colecciones/${slug}${search}` });

describe('CollectionPage (P-02 por estilo)', () => {
  it('muestra el banner «Colección <Estilo>» y solo prendas de ese estilo (RF-01)', async () => {
    renderCollection('deportivos');
    const style = db.styles.find((item) => item.slug === 'deportivos');
    expect(await screen.findByRole('heading', { level: 1, name: `Colección ${style.nombre}` })).toBeInTheDocument();
    const expected = db.products.filter((product) => product.estilo === 'deportivos' && product.estado_stock !== 'vendida').length;
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(expected));
  });

  // Pedido del responsable (24/11/2026): la foto del banner es la del wireframe de cada colección, no la de su tarjeta de portada.
  const stylesWithBanner = db.styles.filter((style) => db.collections.some((item) => item.estilo_id === style._id && item.portada));

  it.each(stylesWithBanner)('el banner de $nombre usa la portada de su colección', async (style) => {
    renderCollection(style.slug);
    const banner = (await screen.findByRole('heading', { level: 1 })).closest('section');
    const { portada } = db.collections.find((item) => item.estilo_id === style._id && item.portada);
    await waitFor(() => expect(banner.querySelector(`img[src="${portada}"]`)).toBeInTheDocument());
  });

  it('una colección sin portada deja el banner sin foto, solo con el gato', async () => {
    const style = db.styles.find((item) => !stylesWithBanner.some((withBanner) => withBanner.slug === item.slug));
    renderCollection(style.slug);
    const banner = (await screen.findByRole('heading', { level: 1, name: `Colección ${style.nombre}` })).closest('section');
    const sources = [...banner.querySelectorAll('img')].map((image) => image.getAttribute('src'));
    expect(sources).toEqual([expect.stringMatching(/^\/assets\/mascot\//)]);
  });

  // SVG Colección: tarjetas de 259 px desde x 88 hasta 78 px del borde, con huecos de 79 px; el banner usa el mismo marco.
  it('desde lg las prendas van en cuatro columnas fluidas y el banner comparte sus márgenes', async () => {
    renderCollection('vintage');
    await waitFor(() => expect(screen.getAllByRole('article').length).toBeGreaterThan(0));
    const grid = screen.getAllByRole('article')[0].closest('ul');
    expect(grid).toHaveClass('lg:grid-cols-4', 'lg:gap-x-[79px]', 'lg:ml-[88px]', 'lg:mr-[78px]');
    const bannerFrame = screen.getByRole('heading', { level: 1 }).closest('section');
    expect(bannerFrame).toHaveClass('lg:ml-[88px]', 'lg:mr-[78px]');
    expect(bannerFrame.className).not.toMatch(/wf-cx/);
  });

  it('no tiene filtros propios: los wireframes de colección solo muestran banner y prendas', async () => {
    renderCollection('vintage');
    await waitFor(() => expect(screen.getAllByRole('article').length).toBeGreaterThan(0));
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /filtros/i })).not.toBeInTheDocument();
  });

  it('los filtros escritos en la URL no recortan la colección: la pantalla no tiene con qué mostrarlos ni quitarlos', async () => {
    renderCollection('vintage', '?q=zzzz&tipo=camisetas');
    const expected = db.products.filter((product) => product.estilo === 'vintage' && product.estado_stock !== 'vendida').length;
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(expected));
  });

  it('un estilo que no existe muestra la 404 (excepción del cambio 7)', async () => {
    const { router } = renderCollection('no-existe');
    expect(await screen.findByRole('heading', { level: 1, name: 'ERROR 404' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/colecciones/no-existe');
  });

  it('la foto del banner describe la colección, no queda con alt vacío (RNF-04)', async () => {
    const style = stylesWithBanner[0];
    const { nombre, portada } = db.collections.find((item) => item.estilo_id === style._id && item.portada);
    renderCollection(style.slug);
    const banner = (await screen.findByRole('heading', { level: 1 })).closest('section');
    await waitFor(() => expect(banner.querySelector(`img[src="${portada}"]`)).toHaveAttribute('alt', `Portada de la colección ${nombre}`));
  });

  describe('URL del catálogo (/catalogo/:estilo/:coleccion?)', () => {
    const renderCatalogPath = (path) =>
      renderCatalogRoute({ path: 'catalogo/:slug/:collectionSlug?', element: <CollectionPage />, url: `/catalogo/${path}` });

    it('/catalogo/:estilo muestra la misma colección que /colecciones/:estilo', async () => {
      const style = db.styles.find((item) => item.slug === 'vintage');
      renderCatalogPath(style.slug);
      expect(await screen.findByRole('heading', { level: 1, name: `Colección ${style.nombre}` })).toBeInTheDocument();
      const expected = db.products.filter((product) => product.estilo === 'vintage' && product.estado_stock !== 'vendida').length;
      await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(expected));
    });

    it('/catalogo/:estilo/:coleccion muestra solo las prendas de esa colección', async () => {
      const style = db.styles.find((item) => item.slug === 'vintage');
      const collection = db.collections.find((item) => item.estilo_id === style._id);
      const listed = db.products.filter((product) => product.estilo === 'vintage' && product.estado_stock !== 'vendida');
      listed[0].coleccion_id = null;
      renderCatalogPath(`${style.slug}/${collection.slug}`);
      expect(await screen.findByRole('heading', { level: 1, name: `Colección ${collection.nombre}` })).toBeInTheDocument();
      await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(listed.length - 1));
    });

    it('una colección que no pertenece al estilo muestra la 404', async () => {
      renderCatalogPath('vintage/no-existe');
      expect(await screen.findByRole('heading', { level: 1, name: 'ERROR 404' })).toBeInTheDocument();
    });
  });

  describe('cabecera para buscadores', () => {
    const crumbNames = () => jsonLdOfType('BreadcrumbList').itemListElement.map((crumb) => crumb.name);
    const vintage = () => db.styles.find((item) => item.slug === 'vintage');

    it('desde /colecciones/:estilo la canónica es /catalogo/:estilo, con las migas de la marca al estilo', async () => {
      const style = vintage();
      renderCollection(style.slug, '?orden=precio_asc');

      await waitFor(() => expect(canonicalUrl()).toBe(`${env.siteUrl}/catalogo/${style.slug}`));
      expect(document.title).toBe(`${style.nombre} | ${db.site.bloques.seo.titulo}`);
      expect(crumbNames()).toEqual([db.site.bloques.seo.titulo, style.nombre]);
    });

    it('una colección se comparte con su portada y suma su miga', async () => {
      const style = vintage();
      const collection = db.collections.find((item) => item.estilo_id === style._id && item.portada);
      renderCatalogRoute({
        path: 'catalogo/:slug/:collectionSlug?',
        element: <CollectionPage />,
        url: `/catalogo/${style.slug}/${collection.slug}`,
      });

      await waitFor(() => expect(canonicalUrl()).toBe(`${env.siteUrl}/catalogo/${style.slug}/${collection.slug}`));
      expect(document.title).toBe(`${collection.nombre} | ${db.site.bloques.seo.titulo}`);
      expect(metaContent('property="og:image"')).toBe(`${env.siteUrl}${collection.portada}`);
      expect(crumbNames()).toEqual([db.site.bloques.seo.titulo, style.nombre, collection.nombre]);
    });
  });
});
