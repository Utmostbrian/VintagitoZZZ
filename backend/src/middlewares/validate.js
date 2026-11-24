import { ZodError } from 'zod';

/**
 * Middleware de validacion con Zod.
 * @param {import('zod').ZodSchema} schema - Esquema Zod a validar.
 * @param {'body'|'query'|'params'} origen - Parte del request a validar.
 */
export function validar(schema, origen = 'body') {
  return (req, res, next) => {
    const resultado = schema.safeParse(req[origen]);

    if (!resultado.success) {
      const detalles = resultado.error.issues.map((issue) => ({
        campo: issue.path.join('.'),
        mensaje: issue.message,
      }));

      return res.status(422).json({
        error: {
          codigo: 'VALIDACION_FALLIDA',
          mensaje: 'Los datos enviados no son validos',
          detalles,
        },
      });
    }

    // Reemplazar con datos parseados (aplica coerciones y defaults de Zod)
    req[origen] = resultado.data;
    next();
  };
}

/**
 * Guardia contra inyeccion NoSQL.
 * Rechaza objetos cuyas claves comienzan con $ (defensa en profundidad).
 */
export function rechazarInyeccionNoSQL(req, res, next) {
  if (contieneOperadorDolar(req.body) || contieneOperadorDolar(req.query)) {
    return res.status(400).json({
      error: {
        codigo: 'SOLICITUD_INVALIDA',
        mensaje: 'Caracteres no permitidos en la solicitud',
      },
    });
  }
  next();
}

/**
 * Verifica recursivamente si un objeto contiene claves que inician con $.
 */
function contieneOperadorDolar(obj) {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return false;
  }

  if (Array.isArray(obj)) {
    return obj.some(contieneOperadorDolar);
  }

  for (const clave of Object.keys(obj)) {
    if (clave.startsWith('$')) return true;
    if (contieneOperadorDolar(obj[clave])) return true;
  }

  return false;
}
