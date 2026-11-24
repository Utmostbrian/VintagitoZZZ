export class AppError extends Error {
  constructor(mensaje, statusCode = 500, codigo = 'ERROR_INTERNO', detalles = null) {
    super(mensaje);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.codigo = codigo;
    this.detalles = detalles;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(mensaje = 'Error de validación de datos', detalles = null) {
    super(mensaje, 422, 'VALIDACION_FALLIDA', detalles);
  }
}

export class UnauthorizedError extends AppError {
  constructor(mensaje = 'No autorizado o credenciales inválidas') {
    super(mensaje, 401, 'NO_AUTORIZADO', null);
  }
}

export class ForbiddenError extends AppError {
  constructor(mensaje = 'No tiene permisos para realizar esta acción') {
    super(mensaje, 403, 'PROHIBIDO', null);
  }
}

export class NotFoundError extends AppError {
  constructor(mensaje = 'Recurso no encontrado') {
    super(mensaje, 404, 'NO_ENCONTRADO', null);
  }
}

export class ConflictError extends AppError {
  constructor(mensaje = 'Conflicto en la operación', detalles = null) {
    super(mensaje, 409, 'CONFLICTO', detalles);
  }
}

export class TooManyRequestsError extends AppError {
  constructor(mensaje = 'Demasiadas solicitudes. Intente más tarde') {
    super(mensaje, 429, 'LIMITE_EXCEDIDO', null);
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(mensaje = 'El archivo supera el tamaño máximo permitido') {
    super(mensaje, 413, 'ARCHIVO_DEMASIADO_GRANDE', null);
  }
}

export class UnsupportedMediaTypeError extends AppError {
  constructor(mensaje = 'Tipo de archivo no admitido') {
    super(mensaje, 415, 'TIPO_ARCHIVO_NO_ADMITIDO', null);
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(mensaje = 'Servicio no disponible temporalmente') {
    super(mensaje, 503, 'SERVICIO_NO_DISPONIBLE', null);
  }
}
