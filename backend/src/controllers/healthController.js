import mongoose from 'mongoose';

export function check(_req, res) {
  const bdEstado = mongoose.connection.readyState;
  const estados = {
    0: 'desconectado',
    1: 'conectado',
    2: 'conectando',
    3: 'desconectando',
  };

  const estadoGeneral = bdEstado === 1 ? 'ok' : 'degradado';

  res.status(bdEstado === 1 ? 200 : 503).json({
    estado: estadoGeneral,
    base_de_datos: estados[bdEstado] || 'desconocido',
    marca_de_tiempo: new Date().toISOString(),
  });
}
