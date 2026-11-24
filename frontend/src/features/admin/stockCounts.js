// El wireframe solo distingue en stock y agotadas: una reserva sigue en stock hasta que vence o se confirma la venta.
export const withReservedInStock = ({ reservadas, ...counts }) => ({ ...counts, disponibles: counts.disponibles + reservadas });
