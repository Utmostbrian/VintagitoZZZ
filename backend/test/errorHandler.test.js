import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import { errorHandler } from '../src/middlewares/errorHandler.js';
import { AppError } from '../src/utils/AppError.js';

function appThrowing(error) {
  const app = express();
  app.get('/', () => {
    throw error;
  });
  app.use(errorHandler);
  return app;
}

const responseFor = (error) => request(appThrowing(error)).get('/');

describe('errorHandler', () => {
  it('usa el estado, el código y los detalles de AppError', async () => {
    const response = await responseFor(new AppError(409, 'NO_DISPONIBLE', 'Ya no está', { ids: ['a'] }));
    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: { codigo: 'NO_DISPONIBLE', mensaje: 'Ya no está', detalles: { ids: ['a'] } } });
  });

  it('convierte un ZodError en 422 DATOS_INVALIDOS con el primer mensaje', async () => {
    const { error } = z.object({ nombre: z.string({ error: 'El nombre es obligatorio' }) }).safeParse({});
    const response = await responseFor(error);
    expect(response.status).toBe(422);
    expect(response.body.error).toEqual({
      codigo: 'DATOS_INVALIDOS',
      mensaje: 'El nombre es obligatorio',
      detalles: [{ campo: 'nombre', mensaje: 'El nombre es obligatorio' }],
    });
  });

  it('convierte una validación de Mongoose en 422', async () => {
    const error = new mongoose.Error.ValidationError();
    error.addError('precio', new mongoose.Error.ValidatorError({ path: 'precio', message: 'Precio inválido' }));
    const response = await responseFor(error);
    expect(response.status).toBe(422);
    expect(response.body.error.detalles).toEqual([{ campo: 'precio', mensaje: 'Precio inválido' }]);
  });

  it('convierte un id mal formado en 400', async () => {
    const response = await responseFor(new mongoose.Error.CastError('ObjectId', 'abc', '_id'));
    expect(response.status).toBe(400);
    expect(response.body.error.codigo).toBe('SOLICITUD_INVALIDA');
  });

  it('convierte una clave duplicada en 409', async () => {
    const response = await responseFor(Object.assign(new Error('E11000'), { code: 11000, keyPattern: { email: 1 } }));
    expect(response.status).toBe(409);
    expect(response.body.error.codigo).toBe('CONFLICTO');
  });

  it('convierte el límite de tamaño de multer en 413 ARCHIVO_GRANDE', async () => {
    const response = await responseFor(Object.assign(new Error('File too large'), { code: 'LIMIT_FILE_SIZE' }));
    expect(response.status).toBe(413);
    expect(response.body.error.codigo).toBe('ARCHIVO_GRANDE');
  });

  it('oculta el detalle de un error inesperado', async () => {
    const response = await responseFor(new Error('detalle interno'));
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: { codigo: 'ERROR_INTERNO', mensaje: 'Error interno del servidor' } });
  });
});
