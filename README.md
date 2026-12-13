# Bibliotheque

**Bibliotheque** es una aplicación web diseñada para la gestión integral del catálogo de libros y el control de préstamos (separados) de una biblioteca. El proyecto está construido bajo una **arquitectura de microservicios 100% local**, garantizando el desacoplamiento de responsabilidades, bases de datos independientes por dominio y un único punto de entrada para el cliente web.

---

## Arquitectura del Sistema

El siguiente diagrama ilustra el flujo de comunicación entre el usuario, el cliente web, el API Gateway, los microservicios de dominio y sus respectivos almacenamientos independientes:

```mermaid
graph LR
    User(["Usuario / Bibliotecario"]) -->|"Navegador HTTP"| FE["Frontend React + Vite (Puerto 5173)"]
    FE -->|"REST API + Imágenes (/api/*, /uploads/*)"| GW["API Gateway Express (Puerto 8000)"]

    GW -->|"Proxy /api/books y /uploads"| CS["Catalog Service Express (Puerto 8001)"]
    GW -->|"Proxy /api/loans"| LS["Loans Service Express (Puerto 8002)"]

    LS -->|"HTTP Interno PATCH /api/books/:id/availability"| CS

    CS -->|"SQL"| CDB[("SQLite: catalog.db")]
    CS -->|"Archivos locales"| UPL[/"Carpeta: catalog-service/uploads"/]
    LS -->|"SQL"| LDB[("SQLite: loans.db")]
```

---

## Componentes y Responsabilidades

### 1. Frontend (`/frontend` — Puerto `5173`)
Aplicación SPA desarrollada con **React, Vite y Tailwind CSS**. Es responsable exclusivamente de la interfaz de usuario y la experiencia de navegación:
- **Header global:** Navegación persistente entre las vistas `GENERAL`, `CATÁLOGO` y `SEPARADOS`, además del botón permanente **"Agregar libro"** para registrar nuevos títulos con su portada.
- **Vista `GENERAL`:** Panel de alertas automáticas que muestra los préstamos activos próximos a vencer en los siguientes **2 días**, incluyendo aquellos que ya se encuentran vencidos.
- **Vista `CATÁLOGO`:** Buscador en tiempo real, visualización de fichas técnicas completas (autor, fecha de publicación, SKU, editorial, páginas, sección, portada y disponibilidad) y formulario para **SEPARAR** ejemplares cuando `ejemplares_disponibles > 0`.
- **Vista `SEPARADOS`:** Listado de préstamos activos con acceso al detalle completo del solicitante y botón **"Marcar como devuelto"**.
- Se comunica **únicamente con el API Gateway (`http://localhost:8000`)**, nunca directamente con los microservicios internos.

### 2. API Gateway (`/api-gateway` — Puerto `8000`)
Servidor ligero en **Node.js + Express + `http-proxy-middleware`** que actúa como puerta de enlace única para el Frontend:
- Centraliza la configuración de **CORS** para permitir el tráfico desde `http://localhost:5173`.
- Enruta de forma transparente las peticiones de `/api/books` y `/uploads` hacia **Catalog Service** (`:8001`).
- Enruta las peticiones de `/api/loans` hacia **Loans Service** (`:8002`).
- Bloquea llamadas externas directas a endpoints internos de ajuste de inventario y no contiene lógica de negocio ni conexión a bases de datos.

### 3. Catalog Service (`/catalog-service` — Puerto `8001`)
Microservicio en **Node.js + Express + SQLite** dueño absoluto del inventario bibliográfico:
- Administra su propia base de datos independiente (`catalog.db`) con la tabla `books`.
- Gestiona la recepción (`multipart/form-data`) y el almacenamiento local de imágenes de portada dentro de `catalog-service/uploads/`, sirviéndolas estáticamente en `/uploads`.
- Provee endpoints para listar/buscar libros, consultar su ficha completa, dar de alta nuevos libros y ajustar de forma atómica el contador `ejemplares_disponibles` (+1 o -1) a petición de `loans-service`.

### 4. Loans Service (`/loans-service` — Puerto `8002`)
Microservicio en **Node.js + Express + SQLite** dueño del ciclo de vida de los préstamos:
- Administra su propia base de datos independiente (`loans.db`) con la tabla `loans`.
- Registra los datos obligatorios de cada separación (matrícula, nombre del solicitante, teléfono, fecha de entrega y fecha de devolución).
- Coordina la disponibilidad comunicándose **vía HTTP directo** con `catalog-service` (`http://localhost:8001`):
  - Resta `1` a `ejemplares_disponibles` al crear un préstamo.
  - Suma `1` a `ejemplares_disponibles` al marcar un préstamo como devuelto.
- Calcula y filtra los préstamos activos por vencer en los próximos 2 días (o ya vencidos) para alimentar la vista `GENERAL`.

---

## Estructura del Repositorio

```text
Bibliotheque/
├── README.md
├── frontend/
│   └── agents.md          # Guía y contratos para el cliente React + Vite + Tailwind
├── api-gateway/
│   └── agents.md          # Guía y reglas de enrutamiento del API Gateway (:8000)
├── catalog-service/
│   ├── agents.md          # Guía, modelo SQLite y API del servicio de catálogo (:8001)
│   └── uploads/           # (Generado en ejecución) Portadas almacenadas localmente
└── loans-service/
    └── agents.md          # Guía, modelo SQLite y API del servicio de préstamos (:8002)
```

---

## Guía Breve de Ejecución en Local

### Requisitos Previos
- **Node.js** `v20+` (incluye `npm`).
- 4 terminales abiertas en la raíz del proyecto (una por cada servicio).

### 1. Levantar Catalog Service (Puerto `8001`)
```bash
cd catalog-service
npm install
npm run dev
```

### 2. Levantar Loans Service (Puerto `8002`)
```bash
cd loans-service
npm install
npm run dev
```

### 3. Levantar API Gateway (Puerto `8000`)
```bash
cd api-gateway
npm install
npm run dev
```

### 4. Levantar Frontend (Puerto `5173`)
```bash
cd frontend
npm install
npm run dev
```

Una vez iniciados los 4 procesos, abre en tu navegador:
- **Aplicación Web:** http://localhost:5173
- **API Gateway:** http://localhost:8000/health

---

## Desarrollo Guiado por Agentes (`agents.md`)

Cada carpeta contiene un archivo `agents.md` autocontenido con contratos estrictos de API, esquemas de base de datos, validaciones de negocio y límites de responsabilidad. Antes de implementar o modificar cualquier servicio, revisa su `agents.md` correspondiente:
- [frontend/agents.md](./frontend/agents.md)
- [api-gateway/agents.md](./api-gateway/agents.md)
- [catalog-service/agents.md](./catalog-service/agents.md)
- [loans-service/agents.md](./loans-service/agents.md)
