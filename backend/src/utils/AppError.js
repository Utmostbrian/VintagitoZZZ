/** Error con el formato del contrato `{ error: { codigo, mensaje, detalles } }` (TRD §4). */
export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static badRequest(message = 'Solicitud inválida', details) {
    return new AppError(400, 'SOLICITUD_INVALIDA', message, details);
  }

  static unauthorized(message = 'La sesión venció') {
    return new AppError(401, 'SESION_VENCIDA', message);
  }

  static forbidden(message = 'No tienes permiso para esta sección') {
    return new AppError(403, 'SIN_PERMISO', message);
  }

  static notFound(message = 'El recurso no existe') {
    return new AppError(404, 'NO_ENCONTRADO', message);
  }

  static conflict(message = 'El recurso ya existe o cambió de estado', details) {
    return new AppError(409, 'CONFLICTO', message, details);
  }

  static unprocessable(message, details) {
    return new AppError(422, 'DATOS_INVALIDOS', message, details);
  }

  static tooLarge(message = 'El archivo supera el tamaño permitido') {
    return new AppError(413, 'ARCHIVO_GRANDE', message);
  }

  static unsupportedType(message = 'Tipo de archivo no admitido') {
    return new AppError(415, 'TIPO_NO_ADMITIDO', message);
  }

  static badGateway(message = 'Un servicio externo no respondió como se esperaba') {
    return new AppError(502, 'SERVICIO_EXTERNO_FALLO', message);
  }

  static serviceUnavailable(message = 'Servicio no disponible temporalmente') {
    return new AppError(503, 'SERVICIO_NO_DISPONIBLE', message);
  }
}
