import { ReservaService } from '../services/ReservaService.js';
import { PublicacionService } from '../services/PublicacionService.js';
import { logger } from '../config/logger.js';

export async function executeMinuteJob() {
  try {
    // 1. Liberar reservas vencidas y cancelar pedidos pendientes asociados (TRD 4.2)
    await ReservaService.liberarVencidas();

    // 2. Publicar prendas programadas cuya fecha ya llegó (TRD 4.2)
    await PublicacionService.publicarProgramadas();
  } catch (error) {
    logger.error({ error: error.message }, '❌ Error en la ejecución del job por minuto');
  }
}
