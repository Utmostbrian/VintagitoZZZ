import argon2 from 'argon2';
import mongoose from 'mongoose';
import {
  User,
  Style,
  Collection,
  GarmentType,
  Product,
  Customer,
  Order,
  SiteContent,
  SocialLink,
  Counter,
} from '../models/index.js';
import { conectarDB, desconectarDB } from '../config/database.js';
import logger from '../config/logger.js';

async function ejecutarSeed() {
  await conectarDB();
  logger.info('Iniciando poblado de datos de prueba locales...');

  try {
    // 1. Limpieza de colecciones de prueba
    await Promise.all([
      User.deleteMany({}),
      Style.deleteMany({}),
      Collection.deleteMany({}),
      GarmentType.deleteMany({}),
      Product.deleteMany({}),
      Customer.deleteMany({}),
      Order.deleteMany({}),
      SiteContent.deleteMany({}),
      SocialLink.deleteMany({}),
      Counter.deleteMany({}),
    ]);

    // 2. Usuarios del panel
    const passwordAdminHash = await argon2.hash('Admin2026!');
    const passwordCuradorHash = await argon2.hash('Curador2026!');

    const [adminUser, curadorUser] = await User.create([
      {
        nombre: 'Administrador Vintagito',
        email: 'admin@vintagitozzz.dev',
        password_hash: passwordAdminHash,
        rol: 'admin',
        activo: true,
      },
      {
        nombre: 'Curador Catalogo',
        email: 'curador@vintagitozzz.dev',
        password_hash: passwordCuradorHash,
        rol: 'curador',
        activo: true,
      },
    ]);

    // 3. Estilos
    const [streetwear, oldMoney, vintage, deportivos] = await Style.create([
      {
        nombre: 'Streetwear',
        slug: 'streetwear',
        descripcion: 'Estilo urbano, holgado e iconico de los 90s y 2000s',
        orden: 1,
        activo: true,
      },
      {
        nombre: 'Old Money',
        slug: 'old-money',
        descripcion: 'Prendas clasicas, sobrias y sofisticadas',
        orden: 2,
        activo: true,
      },
      {
        nombre: 'Vintage Clasico',
        slug: 'vintage-clasico',
        descripcion: 'Piezas unicas con historia de decadas pasadas',
        orden: 3,
        activo: true,
      },
      {
        nombre: 'Deportivos Retro',
        slug: 'deportivos-retro',
        descripcion: 'Casacas cortavientos y sudaderas deportivas vintage',
        orden: 4,
        activo: true,
      },
    ]);

    // 4. Colecciones
    const [colStreetwear, colOldMoney, colVintage, colDeportivos] = await Collection.create([
      {
        nombre: 'Drop Urbana 01',
        slug: 'drop-urbana-01',
        estilo_id: streetwear._id,
        orden: 1,
        activa: true,
      },
      {
        nombre: 'Elegancia Otono',
        slug: 'elegancia-otono',
        estilo_id: oldMoney._id,
        orden: 1,
        activa: true,
      },
      {
        nombre: 'Archivos 80s',
        slug: 'archivos-80s',
        estilo_id: vintage._id,
        orden: 1,
        activa: true,
      },
      {
        nombre: 'Nylon Classics',
        slug: 'nylon-classics',
        estilo_id: deportivos._id,
        orden: 1,
        activa: true,
      },
    ]);

    // 5. Tipos de prenda
    const [polera, chaqueta, pantalon, accesorio] = await GarmentType.create([
      { nombre: 'Polera', slug: 'polera', orden: 1 },
      { nombre: 'Chaqueta', slug: 'chaqueta', orden: 2 },
      { nombre: 'Pantalon', slug: 'pantalon', orden: 3 },
      { nombre: 'Accesorio', slug: 'accesorio', orden: 4 },
    ]);

    // 6. Contador inicial para pedidos
    const anio = new Date().getFullYear();
    await Counter.create({ _id: `orden-${anio}`, seq: 100 });

    // 7. Prendas de prueba (unidades unicas)
    const fechaBase = new Date();
    await Product.create([
      {
        sku: 'VTZ-0001',
        titulo: 'Chaqueta Denim Oversized 90s',
        descripcion: 'Chaqueta vaquera con lavado vintage y corte holgado original.',
        coleccion_id: colStreetwear._id,
        estilo_id: streetwear._id,
        tipo_id: chaqueta._id,
        talla_etiqueta: 'L',
        medidas_cm: { pecho: 62, largo: 68, cintura: 58 },
        condicion: 9,
        detalles_uso: 'Ligero desgaste en botones que realza su estilo autentico.',
        precio: 220,
        costo: 80,
        estado_stock: 'disponible',
        estado_publicacion: 'publicada',
        fecha_publicacion: fechaBase,
        destacado: { desde: new Date(Date.now() - 86400000), hasta: new Date(Date.now() + 86400000 * 30), orden: 1 },
        imagenes: ['vintagitozzz/products/dummy_denim_jacket_1'],
      },
      {
        sku: 'VTZ-0002',
        titulo: 'Polera Grafica Nirvana In Utero',
        descripcion: 'Edicion vintage estampada con cuello reforzado.',
        coleccion_id: colStreetwear._id,
        estilo_id: streetwear._id,
        tipo_id: polera._id,
        talla_etiqueta: 'M',
        medidas_cm: { pecho: 54, largo: 72, cintura: 54 },
        condicion: 8,
        detalles_uso: 'Craquelado leve en el estampado delantero.',
        precio: 140,
        costo: 45,
        estado_stock: 'disponible',
        estado_publicacion: 'publicada',
        fecha_publicacion: fechaBase,
        destacado: { desde: new Date(Date.now() - 86400000), hasta: new Date(Date.now() + 86400000 * 30), orden: 2 },
        imagenes: ['vintagitozzz/products/dummy_nirvana_shirt_1'],
      },
      {
        sku: 'VTZ-0003',
        titulo: 'Sueter Tejido Ralph Lauren Cable-Knit',
        descripcion: 'Lana de algodon suave en color crema con logo bordado clasico.',
        coleccion_id: colOldMoney._id,
        estilo_id: oldMoney._id,
        tipo_id: polera._id,
        talla_etiqueta: 'M',
        medidas_cm: { pecho: 56, largo: 66, cintura: 52 },
        condicion: 10,
        detalles_uso: 'Impecable, sin signos visibles de uso.',
        precio: 280,
        costo: 110,
        estado_stock: 'disponible',
        estado_publicacion: 'publicada',
        fecha_publicacion: fechaBase,
        imagenes: ['vintagitozzz/products/dummy_sweater_cream_1'],
      },
      {
        sku: 'VTZ-0004',
        titulo: 'Pantalon Pinzado Sastrero Beige',
        descripcion: 'Corte recto con tiro alto y pinzas delanteras.',
        coleccion_id: colOldMoney._id,
        estilo_id: oldMoney._id,
        tipo_id: pantalon._id,
        talla_etiqueta: '32',
        medidas_cm: { pecho: 0, largo: 102, cintura: 82 },
        condicion: 9,
        detalles_uso: 'Sin alteraciones ni manchas.',
        precio: 190,
        costo: 65,
        estado_stock: 'disponible',
        estado_publicacion: 'publicada',
        fecha_publicacion: fechaBase,
        imagenes: ['vintagitozzz/products/dummy_pants_beige_1'],
      },
      {
        sku: 'VTZ-0005',
        titulo: 'Cortavientos Deportivo Retro Nike 90s',
        descripcion: 'Bloques de color azul y blanco con cierre completo y forro interior.',
        coleccion_id: colDeportivos._id,
        estilo_id: deportivos._id,
        tipo_id: chaqueta._id,
        talla_etiqueta: 'XL',
        medidas_cm: { pecho: 66, largo: 70, cintura: 62 },
        condicion: 8,
        detalles_uso: 'Tirador de cierre con pequeno detalle estetico funcional.',
        precio: 250,
        costo: 90,
        estado_stock: 'disponible',
        estado_publicacion: 'publicada',
        fecha_publicacion: fechaBase,
        destacado: { desde: new Date(Date.now() - 86400000), hasta: new Date(Date.now() + 86400000 * 30), orden: 3 },
        imagenes: ['vintagitozzz/products/dummy_nike_windbreaker_1'],
      },
    ]);

    // 8. Clientes y pedidos de prueba
    const clienteEjemplo = await Customer.create({
      nombre: 'Camila Rodriguez',
      telefono: '59170012345',
      consentimiento: {
        aceptado: true,
        fecha: new Date(),
        version_aviso: '1.4',
      },
      segmento: 'recurrente',
    });

    await Order.create({
      codigo_orden: 'ORD-2026-100',
      cliente_id: clienteEjemplo._id,
      items: [
        {
          titulo: 'Chaqueta Denim Vintage',
          sku: 'VTZ-HIST-01',
          talla: 'M',
          precio_unitario: 200,
          costo_unitario: 70,
        },
      ],
      total: 200,
      estado_flujo: 'pagado',
      fecha_pago: new Date(Date.now() - 86400000 * 5),
      origen: 'web',
      idempotency_key: 'seed-idempotency-key-01',
      mensaje_whatsapp: 'Hola, soy Camila. Pedido ORD-2026-100: Chaqueta Denim Vintage (M). Total: 200.',
    });

    // 9. Bloques de contenido de la landing
    await SiteContent.create([
      {
        bloque: 'portada',
        cloudinary_public_id: 'vintagitozzz/site/hero_cover_default',
        texto_alternativo: 'Portada principal con prendas vintage seleccionadas',
        actualizado_por: adminUser._id,
      },
      {
        bloque: 'estilos',
        cloudinary_public_id: 'vintagitozzz/site/styles_banner_default',
        texto_alternativo: 'Banner de categorias y colecciones por estilos',
        actualizado_por: adminUser._id,
      },
      {
        bloque: 'redes',
        cloudinary_public_id: 'vintagitozzz/site/social_banner_default',
        texto_alternativo: 'Comunidad VintagitoZZZ en redes sociales',
        actualizado_por: adminUser._id,
      },
    ]);

    // 10. Perfiles sociales
    await SocialLink.create([
      {
        plataforma: 'instagram',
        url: 'https://instagram.com/vintagitozzz',
        visible: true,
        orden: 1,
      },
      {
        plataforma: 'tiktok',
        url: 'https://tiktok.com/@vintagitozzz',
        visible: true,
        orden: 2,
      },
    ]);

    logger.info('Datos de prueba cargados exitosamente.');
  } catch (error) {
    logger.error({ err: error }, 'Fallo al poblar datos de prueba');
  } finally {
    await desconectarDB();
    process.exit(0);
  }
}

ejecutarSeed();
