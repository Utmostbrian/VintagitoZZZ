import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { env } from '@/lib/env';
import { db } from '@/mocks/db';
import { DocumentsLibrary } from './DocumentsLibrary';
import { renderWithToast, withAdminSessionAt } from './testUtils';

withAdminSessionAt('2026-11-22T12:00:00Z');

const BYTES_PER_MB = 1024 * 1024;
const documentList = () => screen.findByRole('list', { name: 'Documentos' });
const documentNames = async () =>
  within(await documentList())
    .getAllByRole('listitem')
    .map((item) => within(item).getByRole('heading').textContent);
const uploadForm = () => screen.getByRole('form', { name: 'Subir documento' });

async function fillUpload(user, file) {
  const form = uploadForm();
  await user.upload(within(form).getByLabelText('Archivo'), file);
  await user.selectOptions(within(form).getByRole('combobox', { name: 'Tipo de documento' }), 'Factura');
  return form;
}

describe('Biblioteca de documentos (RF-20)', () => {
  it('filtra por tipo y por pedido', async () => {
    const user = userEvent.setup();
    renderWithToast(<DocumentsLibrary />);
    await documentList();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tipo' }), 'Factura');
    await waitFor(async () => expect(await documentNames()).toEqual(['factura-envios-3.pdf', 'factura-envios-2.pdf', 'factura-envios-1.pdf']));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tipo' }), '');
    await user.type(screen.getByRole('textbox', { name: 'Pedido' }), 'ORD-2026-807');
    await waitFor(async () => expect(await documentNames()).toEqual(['comprobante-ord-807.png']));
  });

  it('rechaza en el navegador un archivo mayor al límite configurado', async () => {
    const user = userEvent.setup();
    renderWithToast(<DocumentsLibrary />);
    const before = db.documents.length;
    const big = new File([new Uint8Array(env.docsMaxMb * BYTES_PER_MB + 1)], 'grande.pdf', { type: 'application/pdf' });
    const form = await fillUpload(user, big);
    await user.click(within(form).getByRole('button', { name: 'Subir' }));
    expect(within(form).getByRole('alert')).toHaveTextContent(`El archivo supera ${env.docsMaxMb} MB`);
    expect(db.documents).toHaveLength(before);
  });

  it('rechaza formatos distintos de PDF, JPEG o PNG', async () => {
    const user = userEvent.setup({ applyAccept: false });
    renderWithToast(<DocumentsLibrary />);
    const form = await fillUpload(user, new File(['hola'], 'nota.txt', { type: 'text/plain' }));
    await user.click(within(form).getByRole('button', { name: 'Subir' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('Solo se admiten PDF, JPEG o PNG');
  });

  it('sube un PDF vinculado a un pedido con monto y lo muestra en la lista', async () => {
    const user = userEvent.setup();
    renderWithToast(<DocumentsLibrary />);
    await documentList();
    const form = await fillUpload(user, new File([new Uint8Array(10)], 'factura-nueva.pdf', { type: 'application/pdf' }));
    await user.type(within(form).getByRole('textbox', { name: 'Pedido vinculado' }), 'ORD-2026-808');
    await user.type(within(form).getByRole('textbox', { name: 'Monto' }), '45');
    await user.type(within(form).getByRole('textbox', { name: 'Categoría' }), 'Paquetería');
    await user.click(within(form).getByRole('button', { name: 'Subir' }));
    expect(await screen.findByText('Documento subido')).toBeInTheDocument();
    expect(db.documents.at(-1)).toMatchObject({ nombre_original: 'factura-nueva.pdf', monto: 45, categoria: 'Paquetería', tipo: 'factura' });
    expect(await documentNames()).toContain('factura-nueva.pdf');
  });

  it('abre la descarga en una pestaña sin acceso a la ventana del panel', async () => {
    const user = userEvent.setup();
    const tab = { opener: window, location: '' };
    vi.spyOn(window, 'open').mockReturnValue(tab);
    renderWithToast(<DocumentsLibrary />);
    await user.click(await screen.findByRole('button', { name: 'Descargar recibo-lote-octubre.pdf' }));
    await waitFor(() => expect(tab.location).toMatch(/^blob:/));
    expect(tab.opener).toBeNull();
  });

  it('elimina un documento tras confirmar', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderWithToast(<DocumentsLibrary />);
    await user.click(await screen.findByRole('button', { name: 'Eliminar recibo-movilidad.jpg' }));
    await waitFor(async () => expect(await documentNames()).not.toContain('recibo-movilidad.jpg'));
    expect(db.documents.some((document) => document._id === 'doc-007')).toBe(false);
  });
});
