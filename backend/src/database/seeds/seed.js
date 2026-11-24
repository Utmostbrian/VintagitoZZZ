import { connectDB, disconnectDB } from '../../config/database.js';
import { hashPassword } from '../../utils/password.js';
import { logger } from '../../config/logger.js';
import {
  User,
  Style,
  Collection,
  GarmentType,
  Product,
  SiteContent,
  SocialLink
} from '../../models/index.js';
import { ROLES, STOCK_STATUS, PUB_STATUS } from '../../constants/index.js';

export async function runSeed() {
  logger.info('🌱 Ejecutando seed de datos iniciales...');

  // 1. Usuarios: Admin y Curador (RF-15)
  const passwordHashAdmin = await hashPassword('Admin1234!');
  const passwordHashCurador = await hashPassword('Curador1234!');

  await User.findOneAndUpdate(
    { email: 'admin@vintagitozzz.com' },
    {
      nombre: 'Administrador Principal',
      email: 'admin@vintagitozzz.com',
      password_hash: passwordHashAdmin,
      rol: ROLES.ADMIN,
      activo: true
    },
    { upsert: true, new: true }
  );

  await User.findOneAndUpdate(
    { email: 'curador@vintagitozzz.com' },
    {
      nombre: 'Curador de Ropa',
      email: 'curador@vintagitozzz.com',
      password_hash: passwordHashCurador,
      rol: ROLES.CURADOR,
      activo: true
    },
    { upsert: true, new: true }
  );

  // 2. Estilos (Diseño Alta Fidelidad: Streetwear, Old Money, Vintage, Deportivos)
  const estiloStreetwear = await Style.findOneAndUpdate(
    { slug: 'streetwear' },
    { nombre: 'Streetwear', slug: 'streetwear', orden: 1, activo: true, descripcion: 'Moda urbana vintage, oversized y gráfica' },
    { upsert: true, new: true }
  );

  const estiloOldMoney = await Style.findOneAndUpdate(
    { slug: 'old-money' },
    { nombre: 'Old Money', slug: 'old-money', orden: 2, activo: true, descripcion: 'Elegancia clásica, lino, tejidos finos y tonos neutros' },
    { upsert: true, new: true }
  );

  const estiloVintage = await Style.findOneAndUpdate(
    { slug: 'vintage' },
    { nombre: 'Vintage', slug: 'vintage', orden: 3, activo: true, descripcion: 'Piezas clásicas retro de los 70s, 80s y 90s' },
    { upsert: true, new: true }
  );

  const estiloDeportivos = await Style.findOneAndUpdate(
    { slug: 'deportivos' },
    { nombre: 'Deportivos', slug: 'deportivos', orden: 4, activo: true, descripcion: 'Ropa deportiva retro, cortavientos, jerseys y trackpants' },
    { upsert: true, new: true }
  );

  // 3. Colecciones vinculadas
  const colStreetwear = await Collection.findOneAndUpdate(
    { slug: 'streetwear-drop-1' },
    { nombre: 'Colección Streetwear', slug: 'streetwear-drop-1', estilo_id: estiloStreetwear._id, activa: true, orden: 1 },
    { upsert: true, new: true }
  );

  const colOldMoney = await Collection.findOneAndUpdate(
    { slug: 'old-money-classic' },
    { nombre: 'Colección Old Money', slug: 'old-money-classic', estilo_id: estiloOldMoney._id, activa: true, orden: 2 },
    { upsert: true, new: true }
  );

  const colVintage = await Collection.findOneAndUpdate(
    { slug: 'vintage-icons' },
    { nombre: 'Colección Vintage', slug: 'vintage-icons', estilo_id: estiloVintage._id, activa: true, orden: 3 },
    { upsert: true, new: true }
  );

  const colDeportivos = await Collection.findOneAndUpdate(
    { slug: 'retro-sportswear' },
    { nombre: 'Colección Deportivos', slug: 'retro-sportswear', estilo_id: estiloDeportivos._id, activa: true, orden: 4 },
    { upsert: true, new: true }
  );

  // 4. Tipos de prenda
  const tipoChaqueta = await GarmentType.findOneAndUpdate(
    { slug: 'chaqueta' },
    { nombre: 'Chaqueta', slug: 'chaqueta', orden: 1, activo: true },
    { upsert: true, new: true }
  );

  const tipoPolera = await GarmentType.findOneAndUpdate(
    { slug: 'polera' },
    { nombre: 'Polera', slug: 'polera', orden: 2, activo: true },
    { upsert: true, new: true }
  );

  const tipoPantalon = await GarmentType.findOneAndUpdate(
    { slug: 'pantalon' },
    { nombre: 'Pantalón', slug: 'pantalon', orden: 3, activo: true },
    { upsert: true, new: true }
  );

  // 5. Prendas de prueba para casos de prueba CP-01, CP-02 y CP-03
  const fechaHoy = new Date();
  const fechaFinSemana = new Date(fechaHoy.getTime() + 7 * 24 * 60 * 60 * 1000);

  // Prenda A (talla M, precio 120, CP-01 - Streetwear)
  await Product.findOneAndUpdate(
    { sku: 'VTZ-0001' },
    {
      sku: 'VTZ-0001',
      titulo: 'Chaqueta Denim Vintage',
      descripcion: 'Chaqueta de mezclilla auténtica de los 90 en excelente estado.',
      coleccion_id: colStreetwear._id,
      estilo_id: estiloStreetwear._id,
      tipo_id: tipoChaqueta._id,
      talla_etiqueta: 'M',
      medidas_cm: { pecho: 54, largo: 66, cintura: 52 },
      condicion: 9,
      precio: 120,
      costo: 60,
      estado_stock: STOCK_STATUS.DISPONIBLE,
      estado_publicacion: PUB_STATUS.PUBLICADA,
      fecha_publicacion: fechaHoy,
      destacado: { desde: fechaHoy, hasta: fechaFinSemana, orden: 1 },
      imagenes: ['vintagitozzz/products/sample_chaqueta_denim']
    },
    { upsert: true, new: true }
  );

  // Prenda B (talla L, precio 80, CP-01 - Streetwear)
  await Product.findOneAndUpdate(
    { sku: 'VTZ-0002' },
    {
      sku: 'VTZ-0002',
      titulo: 'Polera Gráfica Retro',
      descripcion: 'Polera estampada de banda vintage con lavado mineral.',
      coleccion_id: colStreetwear._id,
      estilo_id: estiloStreetwear._id,
      tipo_id: tipoPolera._id,
      talla_etiqueta: 'L',
      medidas_cm: { pecho: 58, largo: 72, cintura: 56 },
      condicion: 8,
      precio: 80,
      costo: 35,
      estado_stock: STOCK_STATUS.DISPONIBLE,
      estado_publicacion: PUB_STATUS.PUBLICADA,
      fecha_publicacion: fechaHoy,
      imagenes: ['vintagitozzz/products/sample_polera_retro']
    },
    { upsert: true, new: true }
  );

  // Prenda C (Old Money)
  await Product.findOneAndUpdate(
    { sku: 'VTZ-0003' },
    {
      sku: 'VTZ-0003',
      titulo: 'Suéter Clásico Lana Merino',
      descripcion: 'Suéter de cuello en V tono beige, tejido fino.',
      coleccion_id: colOldMoney._id,
      estilo_id: estiloOldMoney._id,
      tipo_id: tipoPolera._id,
      talla_etiqueta: 'M',
      medidas_cm: { pecho: 52, largo: 68, cintura: 50 },
      condicion: 10,
      precio: 150,
      costo: 75,
      estado_stock: STOCK_STATUS.DISPONIBLE,
      estado_publicacion: PUB_STATUS.PUBLICADA,
      fecha_publicacion: fechaHoy,
      destacado: { desde: fechaHoy, hasta: fechaFinSemana, orden: 2 },
      imagenes: ['vintagitozzz/products/sample_sueter_oldmoney']
    },
    { upsert: true, new: true }
  );

  // Prenda D (Deportivos)
  await Product.findOneAndUpdate(
    { sku: 'VTZ-0004' },
    {
      sku: 'VTZ-0004',
      titulo: 'Cortavientos Retro 90s',
      descripcion: 'Cortavientos multicolor impermeable estilo retro deportivo.',
      coleccion_id: colDeportivos._id,
      estilo_id: estiloDeportivos._id,
      tipo_id: tipoChaqueta._id,
      talla_etiqueta: 'L',
      medidas_cm: { pecho: 60, largo: 70, cintura: 58 },
      condicion: 9,
      precio: 130,
      costo: 65,
      estado_stock: STOCK_STATUS.DISPONIBLE,
      estado_publicacion: PUB_STATUS.PUBLICADA,
      fecha_publicacion: fechaHoy,
      imagenes: ['vintagitozzz/products/sample_cortavientos_sport']
    },
    { upsert: true, new: true }
  );

  // 6. Contenido del sitio (RF-26)
  const bloques = [
    { bloque: 'portada', public_id: 'vintagitozzz/site/hero_bg', texto: 'Moda vintage única en Bolivia' },
    { bloque: 'estilos', public_id: 'vintagitozzz/site/styles_banner', texto: 'Explora por estilos' },
    { bloque: 'destacados', public_id: 'vintagitozzz/site/featured_banner', texto: 'Piezas exclusivas de la semana' },
    { bloque: 'redes', public_id: 'vintagitozzz/site/social_banner', texto: 'Comunidad VintagitoZZZ en Instagram y TikTok' }
  ];

  for (const b of bloques) {
    await SiteContent.findOneAndUpdate(
      { bloque: b.bloque },
      {
        bloque: b.bloque,
        cloudinary_public_id: b.public_id,
        texto_alternativo: b.texto
      },
      { upsert: true }
    );
  }

  // 7. Enlaces a redes sociales (RF-28)
  const redes = [
    { plataforma: 'Instagram', url: 'https://instagram.com/vintagitozzz', orden: 1, visible: true },
    { plataforma: 'TikTok', url: 'https://tiktok.com/@vintagitozzz', orden: 2, visible: true },
    { plataforma: 'WhatsApp', url: 'https://wa.me/59170000000', orden: 3, visible: true }
  ];

  for (const r of redes) {
    await SocialLink.findOneAndUpdate(
      { plataforma: r.plataforma },
      r,
      { upsert: true }
    );
  }

  logger.info('✅ Seed completado con éxito');
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  (async () => {
    try {
      await connectDB();
      await runSeed();
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      logger.error({ error: err.message }, 'Error al ejecutar seed');
      process.exit(1);
    }
  })();
}
