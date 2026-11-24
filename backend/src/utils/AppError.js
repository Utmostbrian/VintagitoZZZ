class AppError extends Error {
  constructor(arg1, arg2, arg3, arg4) {
    let statusCode = 500;
    let codigo = 'ERROR_INTERNO';
    let mensaje = 'Ha ocurrido un error inesperado';
    let detalles = null;

    if (typeof arg1 === 'number') {
      statusCode = arg1;
      codigo = arg2 || 'ERROR';
      mensaje = arg3 || 'Error';
      detalles = arg4 || null;
    } else if (typeof arg1 === 'string') {
      mensaje = arg1;
      if (typeof arg2 === 'number') {
        statusCode = arg2;
        codigo = arg3 || 'ERROR';
        detalles = arg4 || null;
      }
    }

    super(mensaje);
    this.statusCode = statusCode;
    this.codigo = codigo;
    this.detalles = detalles;
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(mensaje = 'Solicitud invalida', detalles = null) {
    return new AppError(400, 'SOLICITUD_INVALIDA', mensaje, detalles);
  }

  static notFound(mensaje = 'Recurso no encontrado') {
    return new AppError(404, 'NO_ENCONTRADO', mensaje);
  }

  static conflict(mensaje = 'Conflicto con el estado actual del recurso', detalles = null) {
    return new AppError(409, 'CONFLICTO', mensaje, detalles);
  }

  static unauthorized(mensaje = 'No autenticado') {
    return new AppError(401, 'NO_AUTENTICADO', mensaje);
  }

  static forbidden(mensaje = 'No autorizado para esta accion') {
    return new AppError(403, 'PROHIBIDO', mensaje);
  }

  static tooLarge(mensaje = 'El archivo excede el tamano maximo permitido') {
    return new AppError(413, 'ARCHIVO_MUY_GRANDE', mensaje);
  }

  static unsupportedType(mensaje = 'Tipo de archivo no soportado') {
    return new AppError(415, 'TIPO_NO_SOPORTADO', mensaje);
  }

  static serviceUnavailable(mensaje = 'Servicio no disponible temporalmente') {
    return new AppError(503, 'SERVICIO_NO_DISPONIBLE', mensaje);
  }
}

export { AppError };
export default AppError;
