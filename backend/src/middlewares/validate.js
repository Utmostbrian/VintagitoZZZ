import { ValidationError } from '../errors/index.js';

export function validate(schemas) {
  return async (req, res, next) => {
    try {
      if (schemas.body) {
        req.body = await schemas.body.parseAsync(req.body);
      }
      if (schemas.query) {
        req.query = await schemas.query.parseAsync(req.query);
      }
      if (schemas.params) {
        req.params = await schemas.params.parseAsync(req.params);
      }
      next();
    } catch (error) {
      if (error.errors) {
        const detalles = error.errors.map(err => ({
          campo: err.path.join('.'),
          mensaje: err.message
        }));
        return next(new ValidationError('Los datos enviados no son válidos', detalles));
      }
      next(error);
    }
  };
}
