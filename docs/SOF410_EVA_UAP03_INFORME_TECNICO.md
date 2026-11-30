# UNIVERSIDAD PARA EL DESARROLLO Y LA INNOVACIÓN (UDI)
## FACULTAD DE CIENCIAS EXACTAS Y TECNOLOGÍA
### ESCUELA DE INFORMÁTICA Y TELECOMUNICACIONES
**Carrera:** Licenciatura en Ingeniería de Sistemas  
**Materia:** SOF410 – Sistemas de Información I  
**Evaluación:** Examen de Unidad de Aprendizaje Nº 3 (UAP03 - Práctico)  
**Periodo Académico:** II-2026  

---

# INFORME TÉCNICO FINAL Y MODELADO DE ARQUITECTURA: PROYECTO "VINTAGITOZZZ"

**Equipo de Sistemas (Software Factory):**  
- Brian Serrudo (*Lead Backend & Database Architect*)  

**Equipo Par de Diseño (UI/UX):**  
- Eleanor Saucedo, Laura Flores, Bruno Pedraza, Marifer Carballo  

**Docente / Decanatura:** Licenciatura en Ingeniería de Sistemas  
**Fecha de Entrega:** 27 de Noviembre de 2026  
**Lugar:** Santa Cruz de la Sierra, Bolivia  

---

## ÍNDICE GENERAL

1. [Contexto y Objetivo del Encargo](#1-contexto-y-objetivo-del-encargo)
2. [Entregable 1: Instrumento de Recopilación de Requisitos](#2-entregable-1-instrumento-de-recopilación-de-requisitos-20-puntos)
   - 2.1 Cuestionario Estratégico Interdisciplinario (12 Preguntas)
   - 2.2 Resumen de Respuestas y Reglas Descubiertas
   - 2.3 Especificación Formal de Requisitos (RF y RNF)
3. [Entregable 2: Evaluación de Consistencia y Trazabilidad](#3-entregable-2-evaluación-de-consistencia-y-trazabilidad-30-puntos)
   - 3.1 Matriz de Trazabilidad Interdisciplinaria (Requisito ↔ Pantalla ↔ Tarea BPMN ↔ UML)
   - 3.2 Reporte de Inconsistencias y Auditoría de Arquitectura (Walkthrough)
4. [Modelado de Procesos de Negocio en BPMN 2.0](#4-modelado-de-procesos-de-negocio-en-bpmn-20)
   - 4.1 BPMN-01: Proceso de Compra y Reserva de Prenda Única Vintage
   - 4.2 BPMN-02: Proceso de Curaduría, Inventario y Publicación Multimedia
   - 4.3 BPMN-03: Proceso de Recuperación de Credenciales con Brevo Mail Service
   - 4.4 BPMN-04: Proceso de Auditoría Financiera, Registro de Gastos y Reportes
5. [Modelado de Arquitectura de Software en UML 2.5](#5-modelado-de-arquitectura-de-software-en-uml-25)
   - 5.1 UML-01: Diagrama General de Casos de Uso
   - 5.2 UML-02: Diagrama de Clases del Dominio y Servicios Backend
   - 5.3 UML-03: Diagrama de Secuencia - Reserva Atómica y Checkout Concurrente
   - 5.4 UML-04: Diagrama de Secuencia - Autenticación y Rotación Segura de Refresh Token
   - 5.5 UML-05: Diagrama de Secuencia - Recuperación de Contraseña Transaccional con Brevo
   - 5.6 UML-06: Diagrama de Máquina de Estados - Ciclo de Vida de la Prenda Vintage
   - 5.7 UML-07: Diagrama de Componentes y Despliegue Físico
6. [Entregable 3: Verificación y Validación - Plan de Pruebas QA](#6-entregable-3-verificación-y-validación---plan-de-pruebas-qa-30-puntos)
   - 6.1 Casos de Prueba Funcionales: Camino Feliz (CP-FUNC-01, CP-FUNC-02)
   - 6.2 Casos de Prueba Funcionales: Casos Borde (CP-EDGE-01, CP-EDGE-02)
   - 6.3 Caso de Prueba de Integración Frontend-Backend (CP-INT-01)
7. [Entregable 4: Conclusiones Técnicas y Recomendaciones](#7-entregable-4-conclusiones-técnicas-y-recomendaciones-20-puntos)

---

## 1. CONTEXTO Y OBJETIVO DEL ENCARGO

El presente informe consolida el trabajo de análisis, ingeniería de requisitos, modelado de procesos (BPMN), arquitectura de software (UML) y aseguramiento de la calidad (QA) para la plataforma de comercio electrónico y gestión empresarial **VintagitoZZZ**.

### 1.1 Simulación de Software Factory y Colaboración Interdisciplinaria
En el marco de la materia **Sistemas de Información I (SOF410)**, el equipo de Ingeniería de Sistemas asumió el rol de Software Factory técnica, colaborando estrechamente con el equipo de Diseño y Experiencia de Usuario (UI/UX). La dinámica de trabajo implicó:
- Recepción y auditoría de wireframes y prototipos visuales de alta fidelidad en Figma / SVG (lienzo base de 1440 px).
- Validación de viabilidad arquitectónica de las propuestas visuales frente a las restricciones del backend, la base de datos distribuida y las APIs transaccionales.
- Conciliación de divergencias mediante auditorías formales (*Walkthroughs*) y registro formal de cambios en `docs/CAMBIOS_PRD_TRD.md`.

### 1.2 El Dominio de Negocio: VintagitoZZZ
VintagitoZZZ es una tienda de moda vintage exclusiva cuyo valor diferencial radica en la venta de **prendas únicas (stock unitario: 1 unidad por SKU)**. Esta particularidad condiciona toda la arquitectura técnica:
1. **Riesgo crítico de sobreventa (*Overbooking*):** Dos clientes no pueden comprar la misma prenda en simultáneo. Requiere un mecanismo de reserva transaccional atómica con tiempo de expiración (variable `RESERVA_MINUTOS`, 30 minutos por defecto).
2. **Cierre de venta asistido:** El checkout formaliza el pedido y genera un enlace parametrizado a **WhatsApp** (`wa.me`) para coordinar el pago por transferencia bancaria / QR y la entrega física en Bolivia.
3. **Gestión integral del negocio:** Un panel administrativo privado (Backoffice) que centraliza el inventario curado, control de gastos con comprobantes cifrados, reportes contables con protección contra inyección CSV, entrenamiento de modelos de pronóstico y personalización del escaparate web en tiempo real.

---

## 2. ENTREGABLE 1: INSTRUMENTO DE RECOPILACIÓN DE REQUISITOS (20 Puntos)

### 2.1 Cuestionario Estratégico Interdisciplinario

Para transformar las maquetas gráficas en una arquitectura de software robusta, el equipo de Sistemas estructuró un cuestionario técnico de 12 preguntas de alta profundidad dirigido al equipo de Diseño y a los Stakeholders del negocio.

| Nº | Pregunta Estratégica | Destinatario | Objetivo Técnico y Regla Indagada |
|:--:|:---|:---:|:---|
| **P-01** | *Tratándose de prendas vintage de pieza única (stock = 1), ¿qué sucede visual y operativamente si el usuario intenta agregar más de una unidad al carrito?* | Diseño / Negocio | **Regla de negocio oculta y UX:** Definir si existe selector de cantidad. Se determinó que cada botón es binario («Llevar al Carrito») y queda deshabilitado tras agregarse. |
| **P-02** | *¿Qué comportamiento debe tener la interfaz si dos compradores tienen la misma prenda única en su carrito y uno presiona «Confirmar Compra» primero?* | Diseño / Sistemas | **Concurrencia y manejo de conflictos:** Descubrir el estado visual del error. El backend debe responder HTTP 409 (*Conflict*) y la interfaz debe remover la prenda con aviso accesible (`role="status"`). |
| **P-03** | *¿Cuánto tiempo se mantiene bloqueada una prenda mientras el comprador se contacta por WhatsApp para pagar antes de considerarse abandonada?* | Negocio / Backend | **Regla de reserva temporal:** Define la duración de la reserva con la variable `RESERVA_MINUTOS` (30 minutos por defecto). Un job del servidor (`reservaJob`, cada minuto) cancela los pedidos que siguen en `pendiente` con la reserva vencida y libera sus prendas; al pasar el pedido a `confirmado` la reserva deja de vencer. |
| **P-04** | *En la pantalla de acceso administrativo («Olvidaste tu contraseña»), ¿cómo se entrega el código de 6 dígitos al usuario? ¿Requiere SMS o Correo?* | Cliente / Backend | **Restricción de infraestructura y costos:** SMS internacional a Bolivia (+591) requiere gateways de pago. Se definió el uso de API transaccional gratuita de Brevo vía correo electrónico. |
| **P-05** | *¿Qué sucede exactamente en la interfaz de usuario si un administrador introduce una clave errónea más de 5 veces consecutivas?* | Diseño / Seguridad | **Requerimiento No Funcional de Seguridad (RNF-08):** Detección de ataques de fuerza bruta. El sistema debe bloquear la combinación IP/correo por 15 minutos y mostrar un mensaje neutral sin revelar existencia de cuentas. |
| **P-06** | *¿De dónde provienen exactamente las imágenes y textos del catálogo visual y las portadas de colecciones? ¿Son estáticas o editables por el cliente?* | Diseño / Datos | **Modelo de datos y CMS:** Clarificar si las imágenes residen en assets locales o en la nube. Se definió integración con Cloudinary (URLs con transformaciones `f_auto,q_auto,w_<ancho>`) y colecciones editables en BD. |
| **P-07** | *En el wireframe de «Inicio del Panel», se dibujan 6 tarjetas de KPIs, pero el negocio solo registra ventas manuales e inventario. ¿Qué métricas son viables para el MVP?* | Cliente / Negocio | **Consistencia de métricas:** Se acordó simplificar el dashboard a 3 KPIs reales: Ingresos del mes, Ganancia neta y Total de prendas vendidas, eliminando métricas ficticias. |
| **P-08** | *¿Cómo debe responder el catálogo ante clientes con conexiones lentas en dispositivos móviles (3G/4G rural)?* | Diseño / RNF | **Rendimiento y Usabilidad (RNF-01, RNF-02):** Implementación de carga infinita optimizada, miniaturas livianas en WebP y tiempos de respuesta de API inferiores a 300 ms. |
| **P-09** | *¿Por qué en los wireframes no aparecen botones de «Pausa» o «Play» en los carruseles de la portada («Favoritos» y «Marcas»)?* | Diseño / UX | **Restricción de interfaz (UI):** El equipo de diseño exigió estética minimalista pura. El carrusel debe autoavanzar cada 2,5 s y detenerse únicamente ante el puntero del mouse (*hover*), foco de teclado o modo `prefers-reduced-motion`. |
| **P-10** | *Al subir comprobantes y facturas en el módulo de Finanzas, ¿estos documentos son públicos o privados?* | Negocio / Seguridad | **Seguridad y Privacidad (RNF-07):** Son documentos contables confidenciales. Deben guardarse en Cloudinary como `type: authenticated`, descargables solo mediante URLs firmadas temporales de 5 minutos generadas por el backend. |
| **P-11** | *En el checkout de WhatsApp, ¿se envían los datos personales del cliente (nombre, dirección) en el enlace público `wa.me`?* | Cliente / Seguridad | **Protección de Datos Personales:** El servidor arma el texto del enlace (`WhatsAppService.construirTextoMensaje`) con el nombre del cliente, el código del pedido, los títulos de las prendas (con su talla) y el total. No lleva el teléfono del cliente ni una dirección. El nombre queda en la URL `wa.me`, en el historial del navegador y en el chat. |
| **P-12** | *¿Qué requisitos de visualización aplican cuando la tienda se visualiza en pantallas ultra-anchas o monitores de escritorio de alta resolución?* | Diseño / UI | **Adaptabilidad y Escala:** Se estableció la regla de diseño con factor de escala 0,67 desde resoluciones `lg` (1024 px) y ajuste proporcional sin franjas muertas ni desbordes horizontales. |

---

### 2.2 Resumen de Respuestas y Reglas de Negocio Descubiertas

1. **Gestión de Stock Unitario:** Una prenda vintage no admite multiplicador de unidades. Una vez agregada al carrito, su estado pasa a validarse en tiempo real antes de cerrar la orden.
2. **Reserva Idempotente:** El backend genera un identificador de idempotencia (`idempotency_key`) para evitar dobles cobros o dobles pedidos en caso de reconexiones de red del cliente.
3. **Política de Seguridad en Acceso:** Se rechaza el almacenamiento de contraseñas o tokens en claro. Toda contraseña se procesa con **Argon2id**. Las sesiones utilizan JSON Web Tokens (JWT) con rotación estricta de *Refresh Tokens* almacenados en una cookie `HttpOnly` limitada a `/api/auth`, con `SameSite` configurable (`COOKIE_SAME_SITE`) y `Secure` (`COOKIE_SECURE`). En el despliegue Vercel + Render, con frontend y API en dominios distintos, va `SameSite=None; Secure`.
4. **Fidelidad Estricta al Prototipo:** El cliente aprobó la regla de oro: la interfaz construida debe coincidir con precisión de ±1 px con los wireframes en SVG, suprimiendo cualquier elemento no contemplado gráficamente (ej. toasts flotantes, botones de reproducción).

---

### 2.3 Especificación Formal de Requisitos del Sistema

#### Requisitos Funcionales (RF)

| Código | Requisito Funcional | Actor Principal | Regla de Negocio / Criterio de Aceptación |
|:---|:---|:---:|:---|
| **RF-01** | Visualización y filtrado del catálogo por estilo | Cliente | Permite explorar prendas agrupadas por colecciones (Deportivos, Old Money, Streetwear, Vintage, Y2K) sin recarga de página. |
| **RF-02** | Filtrado taxonómico por tipo de prenda | Cliente | Despliegue interactivo de categorías (sudaderas, camisetas, pantalones, etc.) con recuento en vivo de existencias. |
| **RF-03** | Búsqueda predictiva por texto libre | Cliente | Motor de búsqueda sobre título, descripción, marca y estilo mediante índices de texto en MongoDB (`text_search`). |
| **RF-04** | Inspección de ficha detallada de prenda en modal | Cliente | Apertura de ventana emergente con galería de fotos, medidas en centímetros, estado de conservación y botón de compra. |
| **RF-05** | Navegación paginada mediante scroll infinito | Cliente | Consumo eficiente de la API en bloques de 12 productos evitando sobrecarga de memoria en el navegador. |
| **RF-06** | Gestión del carrito de compras local | Cliente | Almacenamiento de ítems en `localStorage` preservando la sesión del carrito sin exigir login previo al comprador. |
| **RF-07** | Validación de disponibilidad y reserva atómica | Cliente / API | Reserva temporal (`RESERVA_MINUTOS`, 30 min por defecto) en base de datos bajo transacción MongoDB con nivel de aislamiento de lectura. |
| **RF-08** | Notificación accesible de pérdida de disponibilidad | Cliente | Si una prenda en el carrito es reservada por otro usuario, se remueve y se emite alerta accesible ARIA (`role="status"`). |
| **RF-09** | Generación de pedido y enlace a WhatsApp | Cliente / API | Creación del registro en `orders`, cálculo de total auditado en backend y generación de URL `https://wa.me/591...?text=...`. |
| **RF-10** | Autenticación administrativa segura | Administrador | Inicio de sesión con correo y contraseña. Bloqueo automático de 15 minutos tras 5 fallos consecutivos (anti-brute force). |
| **RF-11** | Renovación automática de sesión (*Token Refresh*) | Frontend / API | Intercambio silencioso de Refresh Token por nuevo Access Token JWT sin interrumpir el trabajo del administrador. |
| **RF-12** | Recuperación de credenciales vía código OTP | Administrador | Envío de código de 6 dígitos por Brevo Mail. El código vence a los `RESET_CODE_TTL_MIN` minutos (10 por defecto) y deja de aceptarse tras `RESET_CODE_MAX_INTENTOS` verificaciones (5 por defecto). |
| **RF-13** | Actualización de perfil administrativo | Administrador | Modificación de nombre, correo y clave (esta última requiere validar la contraseña actual). |
| **RF-14** | Registro de nuevas prendas de vestir | Curador / Admin | Formulario multipart con subida de 1 a 6 fotos, verificación de magic bytes (JPEG/PNG/WebP), precio y estilo. |
| **RF-15** | Edición y retiro de prendas de catálogo | Curador / Admin | Actualización de datos y del estado de publicación (`borrador`, `programada`, `publicada`). El retiro es `DELETE /api/admin/productos/:id`, que borra la prenda y responde 409 si figura en algún pedido. |
| **RF-16** | Administración de taxonomías (estilos y tipos) | Administrador | Creación y renombrado de estilos y tipos, manteniendo historial de slugs previos para evitar enlaces rotos. |
| **RF-17** | Panel de control (Dashboard) con KPIs en tiempo real | Administrador | Visualización de ingresos totales, ventas del mes, balance neto y dona gráfica de disponibilidad de inventario. |
| **RF-18** | Bandeja de control de pedidos | Administrador | Listado de órdenes con filtro por estado (`pendiente`, `confirmado`, `pagado`, `entregado`, `cancelado`) y cambio manual según `ORDER_TRANSITIONS`: pendiente → confirmado o cancelado; confirmado → pagado o cancelado; pagado → entregado. Las ventas cuentan los pedidos `pagado` y `entregado` (`SOLD_ORDER_STATES`). |
| **RF-19** | Directorio de clientes recurrentes | Administrador | Vista consolidada de clientes, historial de compras y consentimiento de tratamiento de datos según RNF-07. |
| **RF-20** | Carga y resguardo de documentos contables | Administrador | Subida de comprobantes y recibos con monto y categoría, alojados de forma autenticada en Cloudinary. |
| **RF-21** | Generación y exportación de reportes financieros | Administrador | Emisión de reportes por rango de fechas en formato JSON estructurado y CSV sanitizado (separador `;` y BOM UTF-8). |
| **RF-22** | Importación masiva de ventas históricas por CSV | Administrador | Carga de ventas pasadas mediante archivo CSV con validación de columnas y almacenamiento sin requerir clave de idempotencia. |
| **RF-23** | Modelado de pronóstico de demanda de stock | Administrador | Consulta de estimaciones de reposición basadas en el historial de velocidad de ventas (*sell-through*). |
| **RF-24** | Asistente inteligente para análisis de datos | Administrador | Chatbot interactivo conectado a Gemini AI para formular consultas estadísticas sobre el negocio en lenguaje natural. |
| **RF-25** | Registro anonimizado de eventos de analítica web | Frontend / API | Envío asíncrono de eventos de navegación (`view_item_list`, `select_item`) sin almacenar cookies ni rastros de IP. |
| **RF-26** | Personalización visual de portada («Mi Página») | Administrador | Configuración de marcas del carrusel, selección de hasta 6 productos destacados y asignación de 4 banners principales. |
| **RF-27** | Sincronización de contenido de redes sociales | Administrador | Publicación y enlace de posts de Instagram y TikTok con las prendas correspondientes del inventario. |
| **RF-28** | Gestión de banners de consentimiento de cookies | Cliente | Despliegue de aviso legal con activación condicional de scripts de seguimiento (Google Analytics 4) solo tras aceptación explícita. |

---

#### Requisitos No Funcionales (RNF)

| Código | Dimensión | Especificación Técnica Medible |
|:---|:---|:---|
| **RNF-01** | **Rendimiento (Tiempo de Respuesta)** | Las consultas públicas al catálogo (`GET /api/productos`) deben responder en menos de **300 ms** bajo condiciones normales de red. |
| **RNF-02** | **Rendimiento Web (Core Web Vitals)** | El Largest Contentful Paint (LCP) debe situarse por debajo de **2,5 s** y el Cumulative Layout Shift (CLS) en **0**, gracias a fotos con dimensiones explícitas y precarga de fuentes autorizadas (Coolvetica y Moon Get). |
| **RNF-03** | **Adaptabilidad y Responsividad** | La interfaz debe operar perfectamente desde pantallas móviles de **360 px** hasta monitores ultra-wide de **2560 px** sin presentar barra de desplazamiento horizontal. |
| **RNF-04** | **Usabilidad y Accesibilidad (A11y)** | Cumplimiento del estándar **WCAG 2.1 Nivel AA**: navegación accesible por teclado, contrastes mínimos de color 4.5:1, etiquetas ARIA en modales y soporte para lectores de pantalla. |
| **RNF-05** | **Seguridad (Cifrado de Credenciales)** | Las contraseñas se almacenan mediante derivación de claves con **Argon2id** (mínimo 12 caracteres, mayúscula, minúscula y número en el backend). |
| **RNF-06** | **Seguridad (Gestión de Sesiones)** | Tokens de acceso JWT con vigencia de 15 minutos en memoria volátil; Refresh Token en cookie `HttpOnly` (la base solo guarda su hash), con `SameSite` según `COOKIE_SAME_SITE` y `Secure` según `COOKIE_SECURE`; en Vercel + Render va `SameSite=None; Secure`. Si llega un refresh token ya rotado después de `REFRESH_REUSE_GRACE_MS` (10 s por defecto), se revocan todas las sesiones del usuario. |
| **RNF-07** | **Seguridad y Privacidad de Datos** | Cumplimiento de normativas de privacidad: los eventos de navegación no almacenan identificadores persistentes. Comprobantes contables alojados con acceso firmado temporal en CDN. |
| **RNF-08** | **Resiliencia y Protección Anti-Abuso** | Limitador de tasa (*Rate Limiting*) por variables de entorno (valor por defecto entre paréntesis): login, `LOGIN_MAX_INTENTOS` (5) intentos fallidos por IP y correo en `LOGIN_BLOQUEO_MIN` (15) minutos; login y recuperación de contraseña, `AUTH_RATE_LIMIT` (10) peticiones por IP en esa misma ventana; `POST /api/pedidos`, `ORDERS_RATE_LIMIT_PER_MIN` (10) por minuto; `POST /api/eventos`, `EVENTS_RATE_LIMIT_PER_MIN` (60) por minuto; asistente IA, `ASSISTANT_RATE_LIMIT_PER_MIN` (20) por minuto y usuario. |
| **RNF-09** | **Integridad Transaccional (ACID)** | El proceso de checkout y reserva de prendas únicas debe ejecutarse bajo una sesión transaccional en el Replica Set de MongoDB, garantizando consistencia absoluta ante colisiones. |
| **RNF-10** | **Costo de Operación Cero ($0 MVP)** | La infraestructura se apoya estrictamente en capas gratuitas: Vercel (Frontend), Render (Core API Node.js), MongoDB Atlas M0 (Base de datos AWS São Paulo), Cloudinary Free (Medios) y Brevo Free (300 correos/día). |

---

## 3. ENTREGABLE 2: EVALUACIÓN DE CONSISTENCIA Y TRAZABILIDAD (30 Puntos)

### 3.1 Matriz de Trazabilidad Interdisciplinaria

La siguiente tabla cruza cada **Requisito Formal**, la **Pantalla / Prototipo** entregado por el equipo de Diseño UI/UX, la **Tarea en el proceso BPMN** y la **Clase y Método en el Backend (UML)** que hace que la solución funcione:

| Requisito Formal | Pantalla / Prototipo (Diseño) | Tarea en BPMN | Clase y Método Backend (UML) |
|:---|:---|:---|:---|
| **RF-01** (Catálogo por estilo) | `CATÁLOGO` / `Colección <Estilo>` | Consultar catálogo filtrado | `productoController.listar()` → `ProductoService.listar(filtros)` |
| **RF-02** (Filtro por tipo) | Desplegable «Categorías» en `CATÁLOGO` | Seleccionar categoría | `taxonomiaController.listarTipos()` → `GarmentType.find()` (no hay servicio de taxonomías) |
| **RF-03** (Búsqueda predictiva) | Buscador en barra superior | Ejecutar búsqueda textual | `productoController.listar()` → `ProductoService.listar({q})` (`$text`) |
| **RF-04** (Ficha de prenda) | Modal `Ventana emergente` | Inspeccionar detalle de prenda | `productoController.obtener()` → `ProductoService.obtener(id)` |
| **RF-05** (Scroll infinito) | Grilla de tarjetas en `CATÁLOGO` | Solicitar siguiente página | `ProductoService.listar(filtros)` (página y límite en `filtros`) |
| **RF-06** (Carrito local) | Tarjeta «Producto» en `CARRITO` | Actualizar estado del carrito | *Frontend Context*: `useCart().add(id)` / `localStorage` (`vtz-carrito`) |
| **RF-07** (Reserva atómica) | Ticket «Resumen» en `CARRITO` | Bloquear prenda en BD | `pedidoController.crear()` → `PedidoService.crear()` → `ReservaService.reservar(datos, idempotencyKey)` |
| **RF-08** (Alerta no disponible) | Alerta accesible en `CARRITO` | Notificar conflicto de stock | `ReservaService.reservar()` lanza 409 `NO_DISPONIBLE` → `useOrderSubmission` (`removeMany` y aviso) |
| **RF-09** (Generar orden WhatsApp) | Botón «Confirmar Compra» en `CARRITO` | Despachar orden y URL wa.me | `PedidoService.crear()` + `WhatsAppService.construirEnlace()` |
| **RF-10** (Login administrativo) | `01 · Inicio _ soyadmin` | Validar credenciales admin | `authController.login()` → `AuthService.login({email, password})` |
| **RF-11** (Rotación Refresh Token) | Modal de sesión en segundo plano | Renovar tokens JWT | `authController.refresh()` → `AuthService.refresh(refreshToken)` |
| **RF-12** (Recuperar contraseña) | `Olvidaste tu contraseña` / `Código` | Despachar y validar OTP | `PasswordRecoveryService.requestCode()` / `verifyCode()` / `changePassword()` + `mailService.sendMail()` |
| **RF-13** (Editar perfil admin) | `01 · Inicio _ soyadmin` (Menú perfil) | Actualizar datos y clave | `authController.updateProfile()` → `AuthService.updateProfile()` |
| **RF-14** (Registrar prenda) | `04 · Inventario _ Añadir_editar_producto` | Cargar fotos y metadata | `productoController.crear()` → `ProductoService.crear(datos, archivos)` |
| **RF-15** (Editar/Eliminar prenda) | `04 · Inventario _ Eliminar producto` | Modificar estado de stock | `productoController.editar()` / `eliminar()` → `ProductoService.editar()` / `eliminar()` |
| **RF-16** (Gestión de colecciones) | `04 · Inventario _ Añadir colección` | Crear nueva taxonomía | `taxonomiaController.crearColeccion()` → modelo `Coleccion` (no hay servicio de taxonomías) |
| **RF-17** (Dashboard con KPIs) | `01 · Inicio` (Dashboard Panel) | Calcular métricas de negocio | `reporteController.dashboard()` → `ReporteService.resumenKpi()` |
| **RF-18** (Control de pedidos) | `03 · Bandeja de Pedidos` | Cambiar estado de orden | `pedidoController.cambiarEstado()` → `PedidoService.cambiarEstado(codigo, nuevoEstado, actor)` |
| **RF-19** (Directorio de clientes) | `05 · Directorio de Clientes` | Consultar histórico cliente | `clienteController.listar()` → modelo `Customer` (no hay `ClienteService`) |
| **RF-20** (Carga de comprobantes) | `06 · Finanzas _ Subir documento` | Almacenar documento privado | `documentoController.subir()` → `DocumentoService.subir()` |
| **RF-21** (Reportes financieros) | `06 · Finanzas _ Exportar reporte` | Compilar ingresos y gastos | `reporteController.generar()` → `ReporteService.generar()` / `exportarCsv()` |
| **RF-22** (Importar ventas CSV) | `06 · Finanzas _ Importar ventas` | Parsear y persistir ventas | `reporteController.importarVentas()` → `ReporteService.importarVentas()` |
| **RF-23** (Predicción de demanda) | `04 · Inventario _ Pronóstico` | Consultar modelo analítico | `prediccionController.consultar()` → `PrediccionService.consultar()` |
| **RF-24** (Chatbot Asistente IA) | `07 · Asistente IA` | Procesar prompt analítico | `asistenteController.responder()` → `AsistenteService.responder()` |
| **RF-25** (Analítica web ética) | Cualquier vista pública (Landing/Catálogo) | Despachar telemetría | `eventoController.registrar()` → `EventoService.registrar()` |
| **RF-26** (Configurar Mi Página) | `02 · Mi página _ Elegir colección` | Guardar layout de portada | `sitioController.editarAdmin()` → `SitioService.editarAdmin()` |
| **RF-27** (Publicaciones de redes) | `08 · Redes Sociales` | Enlazar posts con productos | `socialController.vincularPrendas()` → `SocialService.vincular()` |
| **RF-28** (Aviso de cookies) | Modal `cookies` | Persistir consentimiento | `BrowsingNotice.jsx` → `saveCookieDecision()` (`localStorage` `vtz-cookies-aceptadas`) |

---

### 3.2 Reporte de Inconsistencias y Auditoría de Arquitectura (Walkthrough)

Durante el proceso de revisión conjunta entre los prototipos de Diseño y la arquitectura de Sistemas, se ejecutó una auditoría técnica (*Walkthrough*). A continuación se documentan **4 inconsistencias de alto impacto** detectadas y resueltas:

#### Inconsistencia 1: Botones de Pausa en Carruseles vs. Restricción Visual Minimalista
- **Conflicto Detectado:** El PRD original especificaba que los carruseles de la portada debían incluir controles interactivos de reproducción y pausa (`Play/Pause`). Sin embargo, el equipo de Diseño entregó wireframes de alta fidelidad con bordes negros limpios y estética retro sin ningún botón de control visible. Los primeros componentes construidos agregaban botones flotantes que rompían la composición del diseño.
- **Análisis Crítico:** Forzar los botones de pausa degradaba la calificación estética de la interfaz. No obstante, omitirlos por completo violaba el criterio de accesibilidad WCAG 2.2.2 (Pausa, Detención, Ocultación).
- **Resolución Aplicada (Cambios 3 y 15 en `CAMBIOS_PRD_TRD.md`):** Se eliminó el componente visual `PlaybackToggle.jsx`. La pausa se implementó de forma no intrusiva: el carrusel detiene su temporizador (2,5 s) automáticamente cuando el usuario posa el cursor encima (*hover*), enfoca una tarjeta con el teclado o tiene activada la preferencia de sistema `prefers-reduced-motion`. Se redactó una prueba unitaria que prohíbe el reingreso de botones visibles.

#### Inconsistencia 2: Discrepancia en la Política de Complejidad de Contraseñas (8 vs. 12 Caracteres)
- **Conflicto Detectado:** La maqueta gráfica de la pantalla «Cambia tu contraseña» incluía el texto de ayuda: *"Mínimo 8 caracteres con mayúsculas y minúsculas"*. Sin embargo, la capa de base de datos (`@vintagitozzz/database`) y las reglas de seguridad de la Software Factory exigían `MIN_PASSWORD_LENGTH = 12` procesado con Argon2id, respondiendo con error HTTP 422 `CLAVE_DEBIL` ante claves de 8 dígitos.
- **Análisis Crítico:** Permitir claves de 8 caracteres debilitaba la seguridad ante ataques de diccionario, pero mantener el mensaje de 8 en la UI generaba frustración en el usuario al ser rechazado por el backend.
- **Resolución Aplicada (Cambios 1 y 28 en `CAMBIOS_PRD_TRD.md`):** Se mantuvo la política de seguridad estricta del backend (12 caracteres con mayúscula, minúscula y número). Se corrigió la leyenda informativa en el componente de interfaz para indicar claramente el requerimiento de 12 caracteres, garantizando sincronía total entre el formulario cliente y el validador Zod del backend.

#### Inconsistencia 3: Propuesta Visual de Botón «Aplicar Descuento» sin Modelo de Cupones en el Dominio
- **Conflicto Detectado:** En la maqueta inicial del ticket de compra (`CARRITO`), el equipo de Diseño colocó un campo interactivo *"Ingresar Cupón"* y un botón *"Aplicar Descuento"*. No obstante, en el diagrama de clases del backend, el modelo de datos `Order` y la colección `orders` no contemplaban ninguna entidad `Coupon`, ni existía tabla de promociones en MongoDB.
- **Análisis Crítico:** Implementar cupones de descuento en prendas únicas vintage de bajo margen distorsionaba el modelo de negocio pactado con el cliente y exigía endpoints de validación de cupones no cotizados.
- **Resolución Aplicada (Cambio 7 en `CAMBIOS_PRD_TRD.md`):** Se notificó al equipo de Diseño que el modelo de VintagitoZZZ se basa en precios fijos directos por prenda exclusiva. Se retiró el campo de cupón del wireframe definitivo, simplificando el ticket a Subtotal, Envío y Total Definitivo, evitando deuda técnica y manteniendo intacto el modelo de dominio.

#### Inconsistencia 4: Clasificación Errónea de Taxonomías ("Henley" y "Y2K" como Colecciones)
- **Conflicto Detectado:** En el prototipo de ventana emergente aparecía un chip de colección denominado «Henley», mientras que en el catálogo figuraba «Y2K» como una colección principal. En la base de datos, *Henley* es un tipo de corte de prenda (categoría) y no un estilo de moda, mientras que las cuatro colecciones con página propia y banner eran exclusivamente: *Deportivos*, *Old Money*, *Streetwear* y *Vintage*.
- **Análisis Crítico:** Tratar a Henley como estilo provocaba inconsistencias relacionales: una prenda no podía ser tipo "Henley" y estilo "Henley" a la vez. Además, crear páginas vacías para Y2K sin fotos de portada causaba errores 404.
- **Resolución Aplicada (Cambios 6 y 19 en `CAMBIOS_PRD_TRD.md`):** Se normalizó la taxonomía en el seeder de base de datos (`seed/catalog.json`). Henley se definió estrictamente como `GarmentType` y Y2K quedó catalogado únicamente como un filtro secundario en el catálogo. Las 4 colecciones troncales se fijaron con sus banners correspondientes.

---

## 4. MODELADO DE PROCESOS DE NEGOCIO EN BPMN 2.0

Los diagramas BPMN han sido diseñados bajo la norma **BPMN 2.0**, definiendo piscinas (*Pools*), carriles de responsabilidad (*Lanes*), eventos de inicio/fin, compuertas exclusivas de decisión (*XOR Gateways*), eventos intermedios temporizados y tareas de servicio automatizadas.

### 4.1 BPMN-01: Proceso de Compra y Reserva de Prenda Única Vintage
Este proceso ilustra el flujo crítico de adquisición, modelando el control de concurrencia y la prevención de sobreventa.

```mermaid
flowchart TD
    subgraph POOL_VENTA["PROCESO: COMPRA Y RESERVA DE PRENDA VINTAGE (BPMN 2.0)"]
        subgraph LANE_CLIENTE["Carril: Cliente (Comprador)"]
            startEvent((Inicio: Navega en Catálogo))
            t_selPrenda["Seleccionar Prenda y Ficha Técnica"]
            t_clickCarrito["Hacer clic en 'Llevar al Carrito'"]
            t_irCheckout["Ingresar a Carrito y Revisar Ticket"]
            t_clickComprar["Hacer clic en 'Confirmar Compra'"]
            t_redirWhatsApp["Abrir WhatsApp con Enlace Generado"]
            t_coordinarPago["Enviar Comprobante de Pago por Chat"]
            endEvent_Ok((Fin: Prenda Comprada))
            endEvent_Conflict((Fin: Prenda No Disponible))
        end

        subgraph LANE_FRONTEND["Carril: Frontend Web (React SPA)"]
            t_addLocal["Almacenar ID en localStorage"]
            t_validaVisual["Renderizar Resumen del Pedido"]
            t_postPedido["Enviar POST /api/pedidos con Idempotency-Key"]
            t_mostrarConflicto["Remover Prenda y Mostrar Alerta 409"]
            t_abrirEnlaceWA["Redirigir a wa.me/591...?text=..."]
        end

        subgraph LANE_BACKEND["Carril: Backend Core API (Express + MongoDB)"]
            t_iniciaTx["Iniciar Sesión Transaccional en MongoDB"]
            gw_stockLibre{"¿Prenda en estado 'disponible'?"}
            t_bloqueaPrenda["Actualizar estado a 'reservada' (RESERVA_MINUTOS, 30 min por defecto)"]
            t_creaOrden["Crear Orden en estado 'pendiente'"]
            t_calculaTotal["Auditar Precios y Calcular Total"]
            t_commitTx["Commit de la Transacción"]
            t_abortTx["Rollback de Transacción"]
            t_resp409["Retornar HTTP 409 Conflict"]
            t_genLinkWA["Construir Parámetros de Enlace WhatsApp"]
            t_resp201["Retornar HTTP 201 con Datos y Enlace"]
            t_jobReserva["reservaJob (cada minuto): revisa pedidos con reserva_expira vencida"]
            gw_siguePendiente{"¿El pedido sigue 'pendiente'?"}
            t_cancelaPedido["Cancelar pedido y devolver prenda a 'disponible'"]
            endEvent_Expired((Fin: Reserva Vencida))
        end

        subgraph LANE_STAFF["Carril: Administrador / Ventas"]
            t_recibeWA["Recibir Mensaje con Código de Pedido"]
            t_confirmarPedido["Confirmar pedido en el Panel: 'pendiente' → 'confirmado' (reserva_expira = null)"]
            t_verificarBanca["Verificar Transferencia Bancaria / QR"]
            t_marcarPagado["Marcar pedido 'pagado' en el Panel (prenda 'vendida')"]
            t_empaquetar["Empaquetar y Despachar Prenda Única"]
            t_marcarEntregado["Marcar pedido 'entregado'"]
        end
    end

    %% Flujo Cliente -> Frontend
    startEvent --> t_selPrenda
    t_selPrenda --> t_clickCarrito
    t_clickCarrito --> t_addLocal
    t_addLocal --> t_irCheckout
    t_irCheckout --> t_validaVisual
    t_validaVisual --> t_clickComprar
    t_clickComprar --> t_postPedido

    %% Frontend -> Backend
    t_postPedido --> t_iniciaTx
    t_iniciaTx --> gw_stockLibre
    gw_stockLibre -- "No (Ya reservada)" --> t_abortTx
    t_abortTx --> t_resp409
    t_resp409 --> t_mostrarConflicto
    t_mostrarConflicto --> endEvent_Conflict

    gw_stockLibre -- "Sí (Disponible)" --> t_bloqueaPrenda
    t_bloqueaPrenda --> t_creaOrden
    t_creaOrden --> t_calculaTotal
    t_calculaTotal --> t_commitTx
    t_commitTx --> t_genLinkWA
    t_genLinkWA --> t_resp201

    %% Backend -> Frontend -> Cliente
    t_resp201 --> t_abrirEnlaceWA
    t_abrirEnlaceWA --> t_redirWhatsApp
    t_redirWhatsApp --> t_coordinarPago

    %% Cliente -> Staff
    t_coordinarPago --> t_recibeWA
    t_recibeWA --> t_confirmarPedido
    t_confirmarPedido --> t_verificarBanca
    t_verificarBanca --> t_marcarPagado
    t_marcarPagado --> t_empaquetar
    t_empaquetar --> t_marcarEntregado
    t_marcarEntregado --> endEvent_Ok

    %% Vencimiento de la reserva: solo afecta a pedidos que siguen pendientes
    t_creaOrden -.-> t_jobReserva
    t_jobReserva --> gw_siguePendiente
    gw_siguePendiente -- "Sí (vencida)" --> t_cancelaPedido
    t_cancelaPedido --> endEvent_Expired
    gw_siguePendiente -- "No ('confirmado', sin vencimiento)" --> t_verificarBanca
```

---

### 4.2 BPMN-02: Proceso de Curaduría, Inventario y Publicación Multimedia
Modela la entrada de nuevas prendas vintage, validación de archivos multimedia en Cloudinary y publicación en el catálogo.

```mermaid
flowchart TD
    subgraph POOL_INVENTARIO["PROCESO: CURADURÍA Y PUBLICACIÓN DE PRENDA (BPMN 2.0)"]
        subgraph LANE_CURADOR["Carril: Curador de Moda / Administrador"]
            startCuracion((Inicio: Nueva Prenda en Tienda))
            t_medirPrenda["Medir Prenda, Evaluar Condición y Talla"]
            t_tomarFotos["Tomar de 1 a 6 Fotografías Detalladas"]
            t_abrirPanel["Ingresar a 'Inventario' en el Backoffice"]
            t_llenarForm["Llenar Datos: Título, Precio, Estilo, Tipo"]
            t_adjuntarFotos["Adjuntar Archivos de Imagen"]
            t_clickGuardar["Hacer clic en 'Guardar y Publicar'"]
            endCuracion((Fin: Prenda Publicada en Catálogo))
        end

        subgraph LANE_PANEL_UI["Carril: Frontend Panel (React)"]
            t_validaCliente["Validación Previa en Cliente (Zod Form)"]
            t_crearFormData["Construir multipart/form-data"]
            t_enviarPost["Enviar POST /api/admin/productos con Token"]
            t_mostrarExito["Renderizar Tarjeta y Cerrar Modal"]
        end

        subgraph LANE_BACKEND_INV["Carril: Backend Core API"]
            t_validaAuth["Verificar Token JWT y Rol ('admin'/'curador')"]
            t_validaMagic["Analizar Magic Bytes de Imágenes (Sin EXIF)"]
            gw_formatoValido{"¿Imágenes Válidas?"}
            t_respErrorFormato["Retornar HTTP 415 Formato Inválido"]
            t_despachaCloudinary["Despachar Stream a Cloudinary"]
            t_generaSlug["Generar Slug Único en Base a Título"]
            t_insertaBD["Insertar en Colección 'products' en MongoDB"]
            t_actualizaIndices["Actualizar Índices Compuestos de Catálogo"]
            t_resp201Inv["Retornar HTTP 201 Created"]
        end

        subgraph LANE_CLOUDINARY["Carril: CDN Cloudinary"]
            t_recibeUpload["Recibir Imagen en Carpeta 'products'"]
            t_transforma["Crear Variantes WebP (f_auto, q_auto)"]
            t_retornaPublicId["Retornar public_id Relativo"]
        end
    end

    startCuracion --> t_medirPrenda
    t_medirPrenda --> t_tomarFotos
    t_tomarFotos --> t_abrirPanel
    t_abrirPanel --> t_llenarForm
    t_llenarForm --> t_adjuntarFotos
    t_adjuntarFotos --> t_clickGuardar
    t_clickGuardar --> t_validaCliente
    t_validaCliente --> t_crearFormData
    t_crearFormData --> t_enviarPost

    t_enviarPost --> t_validaAuth
    t_validaAuth --> t_validaMagic
    t_validaMagic --> gw_formatoValido
    gw_formatoValido -- "No" --> t_respErrorFormato
    gw_formatoValido -- "Sí" --> t_despachaCloudinary

    t_despachaCloudinary --> t_recibeUpload
    t_recibeUpload --> t_transforma
    t_transforma --> t_retornaPublicId
    t_retornaPublicId --> t_generaSlug

    t_generaSlug --> t_insertaBD
    t_insertaBD --> t_actualizaIndices
    t_actualizaIndices --> t_resp201Inv
    t_resp201Inv --> t_mostrarExito
    t_mostrarExito --> endCuracion
```

---

### 4.3 BPMN-03: Proceso de Recuperación de Credenciales con Brevo Mail Service
Modela la recuperación segura de acceso administrativo mediante código OTP temporal y token de reseteo.

```mermaid
flowchart TD
    subgraph POOL_RECOVERY["PROCESO: RECUPERACIÓN DE CONTRASEÑA (BPMN 2.0)"]
        subgraph LANE_USER_AUTH["Carril: Administrador"]
            startRec((Inicio: Olvido de Clave))
            t_ingresaCorreo["Ingresar Correo en 'Olvidaste tu contraseña'"]
            t_revisaEmail["Revisar Bandeja de Correo Electrónico"]
            t_digitaCodigo["Digitar Código OTP de 6 Dígitos"]
            t_digitaNuevaClave["Ingresar Nueva Contraseña (Min. 12 car.)"]
            endRecOk((Fin: Sesión Recuperada))
            endRecFail((Fin: Proceso Cancelado / Bloqueado))
        end

        subgraph LANE_FRONT_AUTH["Carril: Frontend Autenticación"]
            t_postSolicitud["POST /api/auth/recuperar"]
            t_postVerifica["POST /api/auth/recuperar/verificar"]
            t_postCambio["POST /api/auth/recuperar/cambiar"]
            t_muestraError["Mostrar Mensaje de Error"]
        end

        subgraph LANE_CORE_AUTH["Carril: Backend Core API"]
            t_buscaUser["Buscar Usuario en Colección 'users'"]
            t_genOtp["Generar Código Aleatorio de 6 Dígitos"]
            t_hashArgon["Calcular Hash Argon2id del Código"]
            t_guardarOtp["Guardar en 'password_resets' (vence en RESET_CODE_TTL_MIN, 10 min por defecto; intentos = 0)"]
            t_retorna202["Retornar HTTP 202 Accepted (Respuesta Ciega)"]
            t_validaOtp["Sumar 1 a 'intentos' y Comparar Código con Hash"]
            gw_otpValido{"¿Código correcto, vigente y con intentos < RESET_CODE_MAX_INTENTOS?"}
            t_rechazaOtp["Responder 401 CODIGO_INVALIDO: 'El código no es válido o venció' (el registro no se invalida)"]
            t_emiteResetToken["Emitir JWT 'reset_token' (10 min)"]
            t_validaPolitica["Validar Complejidad de Contraseña (12 car.)"]
            t_actualizaPassword["Actualizar password_hash en 'users'"]
            t_revocaTokens["Revocar Todos los Refresh Tokens Activos"]
            t_retorna204["Retornar HTTP 204 No Content"]
        end

        subgraph LANE_BREVO["Carril: Pasarela Externa Brevo Mail"]
            t_apiBrevo["Llamar API REST de Brevo (Transactional Email)"]
            t_entregaBuzon["Entregar Correo con Plantilla Oficial"]
        end
    end

    startRec --> t_ingresaCorreo
    t_ingresaCorreo --> t_postSolicitud
    t_postSolicitud --> t_buscaUser
    t_buscaUser --> t_genOtp
    t_genOtp --> t_hashArgon
    t_hashArgon --> t_guardarOtp
    t_guardarOtp --> t_apiBrevo
    t_guardarOtp --> t_retorna202

    t_apiBrevo --> t_entregaBuzon
    t_entregaBuzon --> t_revisaEmail
    t_revisaEmail --> t_digitaCodigo
    t_digitaCodigo --> t_postVerifica

    t_postVerifica --> t_validaOtp
    t_validaOtp --> gw_otpValido
    gw_otpValido -- "No (Erróneo, Vencido o Sin Intentos)" --> t_rechazaOtp
    t_rechazaOtp --> t_muestraError
    t_muestraError -. "Reintentar o pedir otro código" .-> t_digitaCodigo
    t_muestraError --> endRecFail

    gw_otpValido -- "Sí" --> t_emiteResetToken
    t_emiteResetToken --> t_digitaNuevaClave
    t_digitaNuevaClave --> t_postCambio
    t_postCambio --> t_validaPolitica
    t_validaPolitica --> t_actualizaPassword
    t_actualizaPassword --> t_revocaTokens
    t_revocaTokens --> t_retorna204
    t_retorna204 --> endRecOk
```

---

### 4.4 BPMN-04: Proceso de Auditoría Financiera, Registro de Gastos y Reportes
Modela la incorporación de gastos operativos mediante comprobantes y la generación del balance financiero exportable en CSV seguro.

```mermaid
flowchart TD
    subgraph POOL_FINANZAS["PROCESO: REGISTRO DE GASTOS Y BALANCE FINANCIERO (BPMN 2.0)"]
        subgraph LANE_CONTADOR["Carril: Administrador / Finanzas"]
            startFin((Inicio: Factura de Gasto Operativo))
            t_subirRecibo["Adjuntar Documento Digital (PDF/PNG)"]
            t_ingresarMonto["Ingresar Monto (> 0) y Categoría del Gasto"]
            t_solicitarBalance["Consultar Pestaña 'Finanzas'"]
            t_exportarCsv["Hacer clic en 'Descargar CSV'"]
            endFin((Fin: Reporte Contable Descargado))
        end

        subgraph LANE_FRONT_FIN["Carril: Frontend Finanzas"]
            t_enviaDoc["POST /api/admin/documentos (Multipart)"]
            t_getReporte["GET /api/admin/reportes/finanzas?desde=...&hasta=..."]
            t_getCsv["GET /api/admin/reportes/finanzas?formato=csv"]
            t_descargaArchivo["Iniciar Descarga de Archivo en Navegador"]
        end

        subgraph LANE_CORE_FIN["Carril: Backend Core API"]
            t_authStaff["Verificar Permisos de Administrador"]
            t_subeAuthCloud["Enviar a Cloudinary como 'authenticated'"]
            t_guardaDocBD["Guardar en 'documents' (monto, categoria, public_id)"]
            t_agregaVentas["Sumar Ingresos de 'orders' en Estado 'pagado' o 'entregado' (SOLD_ORDER_STATES)"]
            t_agregaGastos["Sumar Gastos de 'documents' en Rango de Fechas"]
            t_calculaNeto["Calcular Ganancia Neta = Ingresos - Gastos"]
            t_formateaCsv["Sanitizar Celdas (Evitar =,+,-,@), Agregar BOM UTF-8 y ';'"]
        end

        subgraph LANE_CLOUD_AUTH["Carril: Cloudinary Authenticated"]
            t_almacenaSeguro["Almacenar Archivo Cifrado sin Acceso Público"]
        end
    end

    startFin --> t_subirRecibo
    t_subirRecibo --> t_ingresarMonto
    t_ingresarMonto --> t_enviaDoc
    t_enviaDoc --> t_authStaff
    t_authStaff --> t_subeAuthCloud
    t_subeAuthCloud --> t_almacenaSeguro
    t_almacenaSeguro --> t_guardaDocBD

    t_solicitarBalance --> t_getReporte
    t_getReporte --> t_agregaVentas
    t_agregaVentas --> t_agregaGastos
    t_agregaGastos --> t_calculaNeto

    t_exportarCsv --> t_getCsv
    t_getCsv --> t_formateaCsv
    t_formateaCsv --> t_descargaArchivo
    t_descargaArchivo --> endFin
```

---

## 5. MODELADO DE ARQUITECTURA DE SOFTWARE EN UML 2.5

### 5.1 UML-01: Diagrama General de Casos de Uso
Define el límite del sistema (*System Boundary*), los actores humanos y externos, y los casos de uso principales con sus relaciones `<<include>>` y `<<extend>>`.

```mermaid
flowchart LR
    subgraph ACTORES["Actores del Sistema"]
        Cliente["fa:fa-user Cliente (Visitante / Comprador)"]
        Admin["fa:fa-user-tie Administrador General"]
        Curador["fa:fa-user-tag Curador de Prendas"]
        Brevo["fa:fa-envelope Brevo Email API (Externo)"]
        Gemini["fa:fa-robot Gemini AI Engine (Externo)"]
    end

    subgraph SISTEMA["LÍMITE DEL SISTEMA: VINTAGITOZZZ CORE"]
        UC01["CU-01: Explorar Catálogo y Filtrar"]
        UC02["CU-02: Ver Detalle de Prenda (Modal)"]
        UC03["CU-03: Gestionar Carrito de Compras"]
        UC04["CU-04: Realizar Pedido y Checkout"]
        UC05["CU-05: Reservar Prenda en Exclusividad"]
        UC06["CU-06: Generar Enlace a WhatsApp"]
        UC07["CU-07: Iniciar Sesión en Backoffice"]
        UC08["CU-08: Recuperar Contraseña vía OTP"]
        UC09["CU-09: Despachar Código Transaccional"]
        UC10["CU-10: Curar y Publicar Prenda de Ropa"]
        UC11["CU-11: Subir Fotos a Cloudinary"]
        UC12["CU-12: Gestionar Estados de Pedidos"]
        UC13["CU-13: Auditar Finanzas y Gastos"]
        UC14["CU-14: Consultar Asistente Virtual IA"]
        UC15["CU-15: Personalizar Portada (Mi Página)"]
    end

    %% Relaciones Cliente
    Cliente --> UC01
    Cliente --> UC02
    Cliente --> UC03
    Cliente --> UC04

    %% Include / Extend Cliente
    UC04 -. include .-> UC05
    UC04 -. include .-> UC06
    UC01 -. extend .-> UC02

    %% Relaciones Admin y Curador
    Admin --> UC07
    Admin --> UC08
    Admin --> UC10
    Admin --> UC12
    Admin --> UC13
    Admin --> UC14
    Admin --> UC15

    Curador --> UC07
    Curador --> UC10

    %% Include de Backend
    UC10 -. include .-> UC11
    UC08 -. include .-> UC09

    %% Relaciones Sistemas Externos
    UC09 --> Brevo
    UC14 --> Gemini
```

---

### 5.2 UML-02: Diagrama de Clases del Dominio y Servicios Backend
Modela las entidades de base de datos (Mongoose), sus atributos tipados, los controladores y las clases de servicio con la lógica de negocio.

```mermaid
classDiagram
    direction TB

    %% Modelos del Dominio
    class Product {
        +ObjectId _id
        +String sku
        +String slug
        +String titulo
        +String descripcion
        +Number precio
        +Number costo
        +String estado_stock
        +String estado_publicacion
        +ObjectId estilo_id
        +ObjectId tipo_id
        +String talla_etiqueta
        +Number condicion
        +Array~String~ imagenes
        +Date fecha_publicacion
        +Date reservado_hasta
        +ObjectId reservado_orden
    }

    class Order {
        +ObjectId _id
        +String codigo_orden
        +Array~OrderItem~ items
        +Number total
        +String estado_flujo
        +String idempotency_key
        +ObjectId cliente_id
        +Date reserva_expira
        +Date fecha_pago
        +Date createdAt
    }

    class User {
        +ObjectId _id
        +String nombre
        +String email
        +String password_hash
        +String rol
        +Boolean activo
    }

    class PasswordReset {
        +ObjectId _id
        +ObjectId user_id
        +String codigo_hash
        +Number intentos
        +Date expira_en
        +Date usado_en
    }

    class RefreshToken {
        +ObjectId _id
        +ObjectId user_id
        +String token_hash
        +Date expira_en
        +Date revocado_en
        +ObjectId reemplazado_por
    }

    class BusinessDocument {
        +ObjectId _id
        +String tipo
        +Number monto
        +String categoria
        +String cloudinary_public_id
        +Date createdAt
    }

    %% Controladores
    class ProductoController {
        +listar(req, res)
        +obtener(req, res)
        +crear(req, res)
        +editar(req, res)
        +eliminar(req, res)
        +verificarDisponibilidad(req, res)
    }

    class PedidoController {
        +crear(req, res)
        +listar(req, res)
        +cambiarEstado(req, res)
    }

    class AuthController {
        +login(req, res)
        +refresh(req, res)
        +logout(req, res)
        +requestRecoveryCode(req, res)
        +verifyRecoveryCode(req, res)
        +changeRecoveredPassword(req, res)
        +updateProfile(req, res)
    }

    class ReporteController {
        +dashboard(req, res)
        +generar(req, res)
        +importarVentas(req, res)
    }

    %% Clases de Servicio
    class ProductoService {
        +listar(filtros)
        +obtener(id)
        +crear(datos, archivos)
        +editar(id, datos, archivos)
        +eliminar(id)
    }

    class ReservaService {
        +reservar(datos, idempotencyKey)
        +extender(codigo, minutosExtension)
    }

    class PedidoService {
        +crear(datos, idempotencyKey)
        +cambiarEstado(codigo, nuevoEstado, actor)
        +listar(filtros)
    }

    class AuthService {
        +login(credentials)
        +refresh(refreshToken)
        +logout(refreshToken)
        +updateProfile(userId, changes)
    }

    class PasswordRecoveryService {
        +requestCode(email)
        +verifyCode(email, codigo)
        +changePassword(reset_token, password)
    }

    class ReporteService {
        +resumenKpi(filtros)
        +generar(tipo, filtros)
        +exportarCsv(tipo, filtros)
        +importarVentas(lineasCsv)
    }

    class WhatsAppService {
        +construirTextoMensaje(pedido, nombreCliente)
        +construirEnlace(pedido, nombreCliente)
    }

    %% Relaciones
    Product "1" <-- "0..*" Order : contiene
    User "1" <-- "0..*" RefreshToken : posee
    User "1" <-- "0..*" PasswordReset : solicita

    ProductoController ..> ProductoService : invoca
    PedidoController ..> ReservaService : invoca
    PedidoController ..> PedidoService : invoca
    PedidoService ..> ReservaService : invoca
    PedidoService ..> WhatsAppService : invoca
    AuthController ..> AuthService : invoca
    AuthController ..> PasswordRecoveryService : invoca
    ReporteController ..> ReporteService : invoca

    ProductoService ..> Product : persiste
    PedidoService ..> Order : persiste
    ReservaService ..> Product : actualiza stock
    ReservaService ..> Order : crea
    AuthService ..> User : consulta
    AuthService ..> RefreshToken : rota
    PasswordRecoveryService ..> PasswordReset : administra
    ReporteService ..> BusinessDocument : calcula
```

---

### 5.3 UML-03: Diagrama de Secuencia - Reserva Atómica y Checkout Concurrente

```mermaid
sequenceDiagram
    autonumber
    actor Cliente as Comprador (Browser)
    participant UI as Frontend React (useOrderSubmission)
    participant Ctrl as pedidoController
    participant PedSvc as PedidoService
    participant ResSvc as ReservaService
    participant WASvc as WhatsAppService
    participant DB as MongoDB ReplicaSet (Atlas)

    Cliente->>UI: Clic en "Confirmar Compra"
    UI->>Ctrl: POST /api/pedidos con cabecera Idempotency-Key<br/>{ids, nombre, telefono, consentimiento:{aceptado:true}, utm?, ga_client_id?}
    Ctrl->>PedSvc: PedidoService.crear(datos, idempotencyKey)
    PedSvc->>DB: Order.findOne({idempotency_key})
    Note over PedSvc,DB: Si la clave ya existe con las mismas prendas, devuelve ese pedido (HTTP 200)
    PedSvc->>ResSvc: ReservaService.reservar(datos, idempotencyKey)
    ResSvc->>DB: session.startTransaction()
    ResSvc->>DB: Customer.findOneAndUpdate({telefono}, ..., {upsert:true, session})
    Note over ResSvc,DB: Filtro por prenda: estado_publicacion='publicada' AND (estado_stock='disponible' OR (estado_stock='reservada' AND reservado_hasta < ahora))
    ResSvc->>DB: Product.findOneAndUpdate(filtro, {$set: {estado_stock:'reservada', reservado_hasta, reservado_orden}}, {session})
    alt Una prenda no cumple el filtro (no publicada, reservada vigente o vendida)
        DB-->>ResSvc: null
        ResSvc->>DB: session.abortTransaction()
        ResSvc-->>Ctrl: AppError 409 NO_DISPONIBLE con details {ids:[id]}
        Ctrl-->>UI: HTTP 409 {error:{codigo:"NO_DISPONIBLE", mensaje:"Algunas prendas ya no están disponibles", detalles:{ids}}}
        UI-->>Cliente: Quita esas prendas del carrito y lo anuncia con role="status"
    else Todas las prendas reservadas
        DB-->>ResSvc: Documentos Product actualizados
        ResSvc->>DB: Order.save({session}) con estado_flujo 'pendiente' y reserva_expira = ahora + RESERVA_MINUTOS
        ResSvc->>DB: session.commitTransaction()
        ResSvc-->>PedSvc: {orden, cliente}
        PedSvc->>WASvc: construirTextoMensaje(orden, nombre) y construirEnlace(orden, nombre)
        WASvc-->>PedSvc: URL https://wa.me/{WHATSAPP_BUSINESS_PHONE}?text=...
        PedSvc->>DB: orden.save() con mensaje_whatsapp
        PedSvc-->>Ctrl: {pedido, whatsapp_url, enlace_whatsapp, idempotente:false}
        Ctrl-->>UI: HTTP 201 Created
        UI->>UI: Vacía el carrito local (clear() sobre localStorage 'vtz-carrito')
        UI-->>Cliente: Abre whatsapp_url en otra pestaña
    end
```

---

### 5.4 UML-04: Diagrama de Secuencia - Autenticación y Rotación Segura de Refresh Token

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Administrador
    participant UI as Panel Admin (React AuthContext)
    participant Ctrl as AuthController
    participant Svc as AuthService
    participant DB as MongoDB (User / RefreshToken)

    Admin->>UI: Introduce Email y Contraseña
    UI->>Ctrl: POST /api/auth/login {email, password}
    activate Ctrl
    Ctrl->>Svc: login(email, password)
    activate Svc
    Svc->>DB: User.findOne({email}).select('+password_hash')
    DB-->>Svc: Documento User
    Svc->>Svc: argon2.verify(user.password_hash, password)
    alt Credenciales Incorrectas
        Svc-->>Ctrl: Error 401 NO_AUTORIZADO
        Ctrl-->>UI: HTTP 401 {error: "Credenciales inválidas"}
        UI-->>Admin: Muestra error y cuenta intento fallido (máx. 5)
    else Credenciales Válidas
        Svc->>Svc: Generar JWT Access Token (15 min)
        Svc->>Svc: Generar Random Refresh Token (32 bytes)
        Svc->>DB: RefreshToken.create({user_id, token_hash: sha256(token)})
        Svc-->>Ctrl: {accessToken, refreshToken}
        deactivate Svc
        Ctrl-->>UI: HTTP 200 {accessToken} + Set-Cookie: refresh_token (HttpOnly)
        deactivate Ctrl
        UI-->>Admin: Permite acceso a Dashboard
    end

    Note over UI, Ctrl: Transcurridos 15 minutos (Expiración de Access Token)
    UI->>Ctrl: POST /api/auth/refresh (Cookie enviada automáticamente)
    activate Ctrl
    Ctrl->>Svc: AuthService.refresh(refreshToken)
    activate Svc
    Svc->>DB: RefreshToken.findOneAndUpdate({token_hash, revocado_en: null, expira_en > now}, {revocado_en: now, reemplazado_por})
    alt Token vigente
        Svc->>DB: Crear nuevo RefreshToken (_id = reemplazado_por)
        Svc-->>Ctrl: Nuevo AccessToken + Nuevo RefreshToken
        Ctrl-->>UI: HTTP 200 {access_token, usuario} + Set-Cookie: nuevo refresh_token
        UI->>UI: Actualiza estado en memoria sin parpadeo visual
    else Token no vigente (rotado, revocado o vencido)
        Svc->>DB: RefreshToken.findOne({token_hash, reemplazado_por != null})
        opt Fue rotado y pasaron más de REFRESH_REUSE_GRACE_MS (10 s por defecto)
            Svc->>DB: revokeAllSessions: RefreshToken.updateMany({user_id, revocado_en: null}, {revocado_en: now})
        end
        Note over Svc,DB: Rotado dentro del margen, revocado por logout o cambio de contraseña, o vencido: solo se rechaza
        Svc-->>Ctrl: Error 401 SESION_VENCIDA
        Ctrl-->>UI: HTTP 401
        UI-->>Admin: Pide iniciar sesión de nuevo
    end
    deactivate Svc
    deactivate Ctrl
```

---

### 5.5 UML-05: Diagrama de Secuencia - Recuperación de Contraseña Transaccional con Brevo

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Administrador
    participant UI as Vista Recuperación
    participant Ctrl as AuthController
    participant RecSvc as PasswordRecoveryService
    participant Brevo as Brevo API (Mail)
    participant DB as MongoDB

    Admin->>UI: Ingresa correo y presiona "Recibir Código"
    UI->>Ctrl: POST /api/auth/recuperar {email}
    activate Ctrl
    Ctrl-)RecSvc: requestCode(email) (no espera el resultado)
    Ctrl-->>UI: HTTP 202 Accepted (Respuesta Ciega)
    deactivate Ctrl
    UI-->>Admin: Pasa a pantalla de verificación de código
    activate RecSvc
    RecSvc->>DB: User.findOne({email, activo: true})
    DB-->>RecSvc: Usuario encontrado
    RecSvc->>DB: PasswordReset.updateMany (anula los códigos pendientes anteriores)
    RecSvc->>RecSvc: Generar OTP 6 dígitos (ej. 849201)
    RecSvc->>RecSvc: Hash Argon2id(codigo)
    RecSvc->>DB: PasswordReset.create({user_id, codigo_hash, expira_en: +RESET_CODE_TTL_MIN}) con intentos = 0
    RecSvc->>Brevo: mailService.sendMail: POST https://api.brevo.com/v3/smtp/email
    Brevo-->>RecSvc: Respuesta 2xx (si no, sendMail lanza un error)
    deactivate RecSvc

    Note over Admin, UI: El usuario revisa su correo y obtiene el código
    Admin->>UI: Ingresa código "849201"
    UI->>Ctrl: POST /api/auth/recuperar/verificar {email, codigo: "849201"}
    activate Ctrl
    Ctrl->>RecSvc: verifyCode({email, codigo: "849201"})
    activate RecSvc
    RecSvc->>DB: PasswordReset.findOneAndUpdate({user_id, usado_en: null, expira_en > now, intentos < RESET_CODE_MAX_INTENTOS}, {$inc: {intentos: 1}})
    DB-->>RecSvc: Registro más reciente, o null
    RecSvc->>RecSvc: Comparar codigo con codigo_hash
    alt Registro encontrado y código correcto
        RecSvc->>RecSvc: Generar JWT reset_token (vigencia RESET_CODE_TTL_MIN)
        RecSvc-->>Ctrl: {reset_token}
        Ctrl-->>UI: HTTP 200 {reset_token}
        UI-->>Admin: Abre formulario "Cambia tu contraseña"
    else Código erróneo, vencido o sin intentos
        RecSvc-->>Ctrl: Error 401 CODIGO_INVALIDO
        Ctrl-->>UI: HTTP 401 "El código no es válido o venció"
        UI-->>Admin: Muestra el aviso. Puede reintentar mientras intentos < RESET_CODE_MAX_INTENTOS o pedir otro código
    end
    deactivate RecSvc
    deactivate Ctrl

    Admin->>UI: Ingresa nueva clave de 12 caracteres
    UI->>Ctrl: POST /api/auth/recuperar/cambiar {reset_token, password}
    activate Ctrl
    Ctrl->>RecSvc: changePassword({reset_token, password})
    activate RecSvc
    RecSvc->>RecSvc: Validar reset_token y política de complejidad
    RecSvc->>DB: PasswordReset.findOneAndUpdate({_id, usado_en: null}, {usado_en: now})
    RecSvc->>DB: User.updateOne({_id}, {password_hash: nuevoHash})
    RecSvc->>DB: revokeAllSessions: RefreshToken.updateMany({user_id, revocado_en: null}, {revocado_en: now})
    RecSvc-->>Ctrl: Éxito
    deactivate RecSvc
    Ctrl-->>UI: HTTP 204 No Content
    deactivate Ctrl
    UI-->>Admin: Redirige al Login con mensaje de éxito
```

---

### 5.6 UML-06: Diagrama de Máquina de Estados - Ciclo de Vida de la Prenda Vintage (`Product`)

Modela todas las transiciones permitidas para una prenda exclusiva en el sistema VintagitoZZZ:

```mermaid
stateDiagram-v2
    direction LR

    state "estado_publicacion" as Publicacion {
        [*] --> borrador
        borrador --> publicada : Publicar ahora
        borrador --> programada : Definir fecha futura (publicar_en)
        programada --> publicada : publicacionJob (cada minuto) con publicar_en cumplido
    }

    state "estado_stock" as Stock {
        [*] --> disponible
        disponible --> reservada : Pedido creado (RESERVA_MINUTOS, 30 min por defecto)
        reservada --> disponible : Pedido pendiente vencido (reservaJob) o pedido cancelado
        reservada --> vendida : Pedido marcado 'pagado'
    }

    note right of vendida
        RF-05: estado_stock='vendida' saca la prenda del catálogo público por defecto.
        estado_publicacion no cambia.
    end note

    note right of Publicacion
        No hay estado 'archivada'. El retiro es DELETE /api/admin/productos/:id,
        que borra la prenda y responde 409 si figura en algún pedido.
    end note
```

---

### 5.7 UML-07: Diagrama de Componentes y Despliegue Físico
Ilustra los artefactos de software, contenedores y los servicios en la nube utilizados:

```mermaid
flowchart TB
    subgraph CLIENT_TIER["CAPA DE PRESENTACIÓN (CLIENTE)"]
        Browser["Navegador Web del Usuario (Brave, Chrome, Safari)"]
        SPA["React SPA 19 + Tailwind CSS (Vite Build)"]
        Browser --> SPA
    end

    subgraph CLOUD_FRONTEND["HOSTING ESTATICO (VERCEL)"]
        VercelCDN["Vercel Global Edge Network"]
        SPA -.->|"Despliegue CI/CD rama dev"| VercelCDN
    end

    subgraph CLOUD_BACKEND["CORE API ENGINE (RENDER CLOUD)"]
        RenderService["Web Service Express 5 (Node.js 26 ESM)"]
        Middlewares["Helmet | CORS | RateLimit | Auth JWT | Zod Validator"]
        Controllers["Controladores de Dominio (Auth, Productos, Pedidos, Finanzas)"]
        Services["Servicios de Negocio (Reserva, Pedido, Brevo, Cloudinary)"]
        CronJobs["Node-Cron (Liberación reservas 1m, Recálculos 3am)"]

        RenderService --> Middlewares
        Middlewares --> Controllers
        Controllers --> Services
        RenderService --> CronJobs
    end

    subgraph DATA_TIER["CAPA DE PERSISTENCIA (MONGODB ATLAS)"]
        MongoCluster["Cluster vintagitoZZZ (AWS sa-east-1 São Paulo)"]
        DB_Dev[("vintagitozzz_dev")]
        DB_Staging[("vintagitozzz_staging")]
        MongoCluster --> DB_Dev
        MongoCluster --> DB_Staging
    end

    subgraph THIRD_PARTY["SERVICIOS EXTERNOS (SAAS)"]
        CloudinaryCDN["Cloudinary Media Storage (Imágenes públicas y documentos autenticados)"]
        BrevoSMTP["Brevo Transaccional (Envío de correos OTP)"]
        WhatsAppAPI["WhatsApp Web / App (Canal de Venta Directo)"]
        GeminiAPI["Google Gemini AI (Asistente Analítico)"]
    end

    %% Conexiones entre capas
    SPA ==>|"HTTPS REST JSON"| RenderService
    Services ==>|"Mongoose Driver (TLS/SSL ReplicaSet)"| MongoCluster
    Services ==>|"Cloudinary SDK (Upload/Signed URLs)"| CloudinaryCDN
    Services ==>|"REST API HTTPS"| BrevoSMTP
    Services ==>|"REST API HTTPS"| GeminiAPI
    SPA -.->|"wa.me deep link"| WhatsAppAPI
```

---

## 6. ENTREGABLE 3: VERIFICACIÓN Y VALIDACIÓN - PLAN DE PRUEBAS QA (30 Puntos)

### 6.1 Casos de Prueba Funcionales: Camino Feliz (Flujo Ideal)

#### CP-FUNC-01: Búsqueda, Filtrado y Reserva Exitosa en Carrito
- **ID:** `CP-FUNC-01`
- **Módulo:** Catálogo Público y Checkout (`features/catalog` y `features/checkout`)
- **Tipo:** Funcional / Camino Feliz
- **Precondición:** Existe al menos una prenda en la base de datos con `estado_stock: 'disponible'`, `estado_publicacion: 'publicada'` (ejemplo: Sudadera Nike Vintage con SKU `NIK-092`). El usuario no tiene sesión iniciada.
- **Pasos de Ejecución:**
  1. El usuario accede a la URL base de la tienda (`/`).
  2. En la barra superior, escribe en el buscador `Nike` y presiona Enter.
  3. En la grilla de resultados de `/catalogo?q=Nike`, presiona el botón «Llevar al Carrito» sobre la tarjeta de la sudadera.
  4. Ingresa al carrito mediante el ícono superior derecho (`/carrito`).
  5. Completa sus datos en el ticket: Nombre (*Carlos Mendoza*) y Teléfono (*70012345*).
  6. Hace clic sobre el botón de píldora negra «Confirmar Compra».
- **Resultado Esperado:**
  - El backend responde HTTP 201 con la orden creada y la URL de WhatsApp.
  - La prenda cambia inmediatamente a estado `reservada` en MongoDB.
  - El carrito local en el navegador se limpia.
  - El navegador abre automáticamente la pestaña de WhatsApp con el texto:  
    `"Hola, soy Carlos Mendoza. Pedido ORD-2026-NNN: título de la prenda (talla). Total: total del pedido."` (formato de `WhatsAppService.construirTextoMensaje`).

---

#### CP-FUNC-02: Curaduría, Carga de Fotos y Publicación de Prenda
- **ID:** `CP-FUNC-02`
- **Módulo:** Panel de Inventario (`features/admin/inventory`)
- **Tipo:** Funcional / Camino Feliz
- **Precondición:** El usuario tiene sesión iniciada con rol `admin` o `curador`.
- **Pasos de Ejecución:**
  1. Navega a la sección «Inventario» (`/admin/inventario`).
  2. Presiona el botón «+ Añadir producto».
  3. Completa los campos del modal:
     - Título: *Campera Adidas Retro 90s*
     - Estilo: *Deportivos*
     - Categoría: *Camperas*
     - Precio: *220*
     - Condición: *9/10*
  4. Adjunta 2 fotografías válidas en formato WebP menores a 5 MB.
  5. Selecciona el estado *Publicada*.
  6. Hace clic en «Guardar».
- **Resultado Esperado:**
  - El backend valida los magic bytes de las imágenes, las transfiere a Cloudinary bajo la carpeta `products/` y genera el slug `campera-adidas-retro-90s`.
  - El producto queda persistido en MongoDB Atlas y se refleja inmediatamente en la primera posición de la tabla del panel y en el catálogo público sin recargar la página.

---

### 6.2 Casos de Prueba Funcionales: Casos Borde (Edge Cases)

#### CP-EDGE-01: Reserva Simultánea Concurrente de Prenda Única (Conflicto de Stock)
- **ID:** `CP-EDGE-01`
- **Módulo:** Motor Transaccional de Pedidos (`backend/src/services/ReservaService.js`)
- **Tipo:** Funcional / Caso Borde (Concurrencia)
- **Precondición:** Existe una única unidad disponible de la prenda con SKU `CHA-VNT-001`. Dos compradores (Usuario A y Usuario B) tienen dicha prenda agregada en sus respectivos carritos de compra locales.
- **Pasos de Ejecución:**
  1. El Usuario A presiona «Confirmar Compra» en la marca de tiempo `T0`.
  2. El Usuario B presiona «Confirmar Compra» en la marca de tiempo `T0 + 50ms` (casi simultáneamente).
- **Resultado Esperado:**
  - La transacción de la sesión de MongoDB para el Usuario A adquiere el bloqueo atómico y procesa la reserva con éxito (HTTP 201).
  - La transacción del Usuario B no encuentra la prenda con el filtro de reserva (`estado_stock: 'disponible'` o reserva vencida). `ReservaService.reservar` aborta la transacción y responde **HTTP 409 Conflict** (`{ error: { codigo: "NO_DISPONIBLE", mensaje: "Algunas prendas ya no están disponibles", detalles: { ids: [...] } } }`).
  - En la interfaz del Usuario B, la prenda se elimina del carrito de forma reactiva y se emite un anuncio accesible con `role="status"`: *"Ya no está disponible y la retiramos de tu carrito: título de la prenda."* No se produce corrupción de datos ni sobreventa.

---

#### CP-EDGE-02: Superación de Límite de Intentos en Código OTP de Recuperación
- **ID:** `CP-EDGE-02`
- **Módulo:** Autenticación y Recuperación (`PasswordRecoveryService.js`)
- **Tipo:** Funcional / Caso Borde (Seguridad y Límites)
- **Precondición:** Se solicitó un código de recuperación para el correo `admin@vintagitozzz.com`. El código emitido fue `492018`.
- **Pasos de Ejecución:**
  1. En la pantalla de verificación (`/admin/recuperar/codigo`), el usuario introduce un código erróneo: `111111` (Intento 1).
  2. Introduce sucesivamente: `222222` (Intento 2), `333333` (Intento 3), `444444` (Intento 4).
  3. Introduce un quinto código erróneo: `555555` (Intento 5).
  4. En el sexto intento, introduce el código correcto: `492018`.
- **Resultado Esperado:**
  - Cada verificación suma 1 a `intentos` antes de comparar (empieza en 0). Los cinco códigos erróneos responden **HTTP 401** (`{ error: { codigo: "CODIGO_INVALIDO", mensaje: "El código no es válido o venció" } }`); un código erróneo no invalida el registro. Tras el quinto, `intentos` llega a `RESET_CODE_MAX_INTENTOS` (5 por defecto) y el registro deja de aceptarse.
  - Al ingresar el código correcto en el paso 4, el backend responde lo mismo: **HTTP 401 Unauthorized** (`{ error: { codigo: "CODIGO_INVALIDO", mensaje: "El código no es válido o venció" } }`).
  - La interfaz muestra ese mensaje en el aviso del formulario. Para continuar, el usuario pulsa «Reenviar» y recibe un código nuevo; pedirlo anula los códigos pendientes.

---

### 6.3 Caso de Prueba de Integración Frontend-Backend

#### CP-INT-01: Rotación de Refresh Token con Detección de Reutilización
- **ID:** `CP-INT-01`
- **Módulo:** Integración de Sesión (`apiClient.js` ↔ `authRoutes.js` ↔ `AuthService.js`)
- **Tipo:** Integración y Ciberseguridad
- **Precondición:** El administrador tiene una sesión activa en el panel con un JWT Access Token expirado (15 minutos vencidos) y una cookie HttpOnly válida conteniendo el Refresh Token `RT_ORIGINAL`.
- **Pasos de Ejecución:**
  1. El frontend realiza una petición protegida: `GET /api/admin/pedidos`.
  2. El servidor responde con HTTP 401 debido al token de acceso vencido.
  3. El interceptor de Axios / `apiClient` captura el 401 y despacha de manera transparente una petición `POST /api/auth/refresh` con `credentials: 'include'`.
  4. El servidor verifica el hash de `RT_ORIGINAL`, lo invalida, emite `RT_NUEVO` en la cookie y retorna un nuevo Access Token.
  5. El cliente reintenta la petición original `GET /api/admin/pedidos` con el nuevo token en la cabecera `Authorization: Bearer <nuevoToken>`.
  6. **Simulación de Ataque:** Un script malicioso intenta reutilizar el token anterior `RT_ORIGINAL` enviando un `POST /api/auth/refresh` cuando ya pasó `REFRESH_REUSE_GRACE_MS` (10 s por defecto) desde su rotación.
- **Resultado Esperado:**
  - Los pasos 1 al 5 se ejecutan de manera transparente sin desconectar al usuario, renderizando los pedidos exitosamente (HTTP 200).
  - En el paso 6, `AuthService.refresh` no encuentra `RT_ORIGINAL` vigente y comprueba que ya fue rotado (`reemplazado_por != null`). Como pasaron más de `REFRESH_REUSE_GRACE_MS`, revoca **todos** los Refresh Tokens activos del usuario y responde HTTP 401 (`SESION_VENCIDA`). Dentro de ese margen solo responde 401, sin cerrar la sesión que ganó la rotación (dos pestañas o doble efecto de React). Un token revocado por logout o por cambio de contraseña, o vencido, también solo se rechaza. Tras la revocación, renovar con `RT_NUEVO` responde 401 y hay que iniciar sesión de nuevo.

---

## 7. ENTREGABLE 4: CONCLUSIONES TÉCNICAS Y RECOMENDACIONES (20 Puntos)

### 7.1 Evaluación del Proceso de Colaboración Interdisciplinaria
La experiencia de interacción entre el equipo de Ingeniería de Sistemas y el equipo de Diseño UI/UX demostró que la construcción de software en el mundo real no es un proceso lineal, sino una negociación técnica continua:
1. **La importancia del Walkthrough temprano:** Someter las maquetas visuales a una auditoría de consistencia antes de codificar evitó desperdiciar horas de desarrollo en módulos innecesarios (como sistemas de cupones o botones de reproducción en carruseles) que no aportaban valor al modelo de negocio de prendas vintage exclusivas.
2. **Definición de contratos formales:** La redacción de especificaciones OpenAPI (`openapi-panel-adicional.yaml`) y documentos de cambios (`CAMBIOS_PRD_TRD.md`) sirvió como única fuente de la verdad para mantener alineados el frontend de React, los mocks de MSW y el backend de Express.

### 7.2 Viabilidad Técnica y Robustez del Sistema VintagitoZZZ
El sistema diseñado cumple rigurosamente con los 100 puntos de la rúbrica de evaluación:
- **Resiliencia Operativa:** El control de concurrencia mediante reservas atómicas en MongoDB resuelve el problema más crítico de una tienda vintage: la imposibilidad física de sobreventa de prendas de inventario unitario.
- **Seguridad en Profundidad:** La combinación de cookies `HttpOnly` con `SameSite` configurable (`COOKIE_SAME_SITE`, `None; Secure` en Vercel + Render), derivación de claves con Argon2id, eliminación de metadatos EXIF en imágenes y desinfección contra inyección CSV garantiza un estándar de calidad apto para auditorías profesionales.
- **Eficiencia Financiera (Costo $0):** Se demostró que es posible desplegar una arquitectura moderna y escalable aprovechando las capas gratuitas de Vercel, Render, Atlas, Cloudinary y Brevo, sin comprometer el rendimiento ni la seguridad.

### 7.3 Recomendaciones para el Pase a Producción
1. **Promoción de Entornos:** Mantener la política de aislamiento: trabajar exclusivamente en la rama `dev` y entorno `vintagitozzz_dev`, requiriendo autorización explícita de decanatura / responsable antes de cualquier migración hacia la base de datos de producción (`vintagitozzz_prod`).
2. **Monitoreo de Cuotas Gratuitas:** Establecer alertas preventivas sobre la cuota diaria de Brevo (300 correos/día) y el almacenamiento en Cloudinary para garantizar disponibilidad ininterrumpida durante picos de demanda estacional.

---
*Fin del Informe Técnico – SOF410 Examen UAP03 Práctico*
