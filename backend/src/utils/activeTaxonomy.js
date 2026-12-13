// Un estilo o colección inactivos no existen para el sitio público: no filtran el listado y llegan como null en la
// ficha, para no enlazar catálogos que el sitio ya no muestra (cambio 50).
export const ACTIVE_STYLE = { activo: true };
export const ACTIVE_COLLECTION = { activa: true };
export const ACTIVE_STYLE_POPULATE = { path: 'estilo_id', select: 'nombre slug', match: ACTIVE_STYLE };
export const ACTIVE_COLLECTION_POPULATE = { path: 'coleccion_id', select: 'nombre slug', match: ACTIVE_COLLECTION };
