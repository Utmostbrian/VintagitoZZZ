// Un estilo o colección inactivos llegan como null: el sitio no enlaza catálogos que ya no muestra (cambio 49).
export const ACTIVE_STYLE_POPULATE = { path: 'estilo_id', select: 'nombre slug', match: { activo: true } };
export const ACTIVE_COLLECTION_POPULATE = { path: 'coleccion_id', select: 'nombre slug', match: { activa: true } };
