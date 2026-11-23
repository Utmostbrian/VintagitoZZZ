import { http, HttpResponse } from 'msw';
import { apiPath } from '@/mocks/http';
import { server } from '@/mocks/server';

export const photo = (name = 'foto.jpg') => new File([name], name, { type: 'image/jpeg' });

/** Sube una foto al formulario de prenda y espera a que quede como portada. */
export async function addPhoto(user, form) {
  // El mock lee el multipart con el FormData de undici, que rechaza el File de jsdom (ver inventory.test.js).
  server.use(http.post(apiPath('/api/admin/productos/imagenes'), () => HttpResponse.json({ public_id: 'products/sintetica' }, { status: 201 })));
  await user.upload(form.getByLabelText('Subir imágenes'), photo());
  await form.findByRole('button', { name: 'Quitar foto 1' });
}
