/**
 * Las ventanas del editor se centran en el área de contenido, a la derecha de la barra lateral de 224 px.
 * Cada wireframe (1440 × 1017) dibuja su ventana algo desplazada de ese centro; cada una corrige ese
 * desplazamiento con un translate en su `frame`, así sigue centrada en otros tamaños de pantalla.
 */
export const EDITOR_BACKDROP = 'lg:pl-[288px]';

/** Caja de la ventana con el radio que dibuja su wireframe; conserva el alto máximo del Modal. */
export const dialogBox = (radius) => `sm:max-h-[calc(var(--viewport-height)-128px)] ${radius}`;
