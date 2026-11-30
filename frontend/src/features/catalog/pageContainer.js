// Marco de la grilla de prendas (y del banner de Colección): va del borde de la primera tarjeta del SVG al de la
// última. Bajo lg son los px del lienzo móvil de 892; desde lg, los del SVG de 1440, y se estira con la ventana.
export const CARD_FRAME = {
  catalog: 'ml-[56px] mr-[53px] lg:ml-[86px] lg:mr-[76px]',
  collection: 'mx-[23px] lg:ml-[88px] lg:mr-[78px]',
};

// Avisos de carga, error y vacío: bajo lg van en px del lienzo de 892, al cuerpo del título de la tarjeta móvil.
export const STATUS_TEXT = 'text-[25px] lg:text-base';
