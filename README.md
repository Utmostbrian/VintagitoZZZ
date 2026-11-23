# VintagitoZZZ

Tienda en línea de prendas vintage únicas (una unidad por SKU), con carrito sin cuenta, pedido por
WhatsApp y panel administrativo. Este repositorio implementa el **frontend** del TRD v1.4.

> README en construcción: la versión completa se publica al cerrar el frontend.

## Entornos

El trabajo diario ocurre en **desarrollo** (local) y **staging** (rama `develop`, desplegada en
Vercel). **Producción** (rama `main`) forma parte del repositorio, pero solo se publica con permiso
explícito del responsable del proyecto para cada despliegue.

## Inicio rápido

```bash
nvm use                      # Node 26 LTS (.nvmrc)
npm ci
cp frontend/.env.example frontend/.env.development.local   # completar valores
npm run dev                  # http://localhost:5173 con el mock del API
```

Ver `docs/ARQUITECTURA.md`, `docs/DISENO.md` y `docs/CONTRIBUTING.md`.
