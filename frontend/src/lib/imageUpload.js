import { env } from '@/lib/env';

/** Límites de foto del TRD §5, compartidos por el navegador y el mock del servidor. */
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const maxImageBytes = env.uploadMaxMb * 1024 * 1024;
