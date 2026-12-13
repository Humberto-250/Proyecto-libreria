# Guía de Agente — API Gateway (`Bibliotheque`)

Este documento es la especificación estricta y autocontenida para implementar y mantener el **API Gateway** de **Bibliotheque**. Cualquier agente de IA asignado a este servicio debe seguir exactamente estas reglas de enrutamiento, seguridad local y manejo de errores.

---

## 1. Stack y Configuración Local

- **Tecnologías:** Node.js + Express + `http-proxy-middleware` + `cors`.
- **Puerto de ejecución:** `8000`.
- **Servicios destino (Downstream):**
  - `CATALOG_SERVICE_URL`: `http://localhost:8001`
  - `LOANS_SERVICE_URL`: `http://localhost:8002`
- **Cliente permitido (CORS Origin):**
  - `FRONTEND_ORIGIN`: `http://localhost:5173`

---

## 2. Rol y Límites

### Qué SÍ hace este servicio
- Actúa como **único punto de entrada HTTP** (`http://localhost:8000`) para el Frontend (`http://localhost:5173`).
- Gestiona las cabeceras **CORS** y peticiones preflight (`OPTIONS`) para el entorno local.
- Redirige de manera transparente peticiones JSON, consultas `GET`, formularios `multipart/form-data` (subida de portadas) y archivos estáticos de imágenes (`/uploads/*`) al microservicio correspondiente.
- Bloquea el acceso externo directo a endpoints internos de comunicación entre microservicios.
- Captura fallos de red de los microservicios destino y responde con errores JSON estandarizados (`502 Bad Gateway`).

### Qué NO debe tocar ni hacer
- **NO modificar archivos fuera de `/api-gateway`**.
- **NO conectarse ni leer ninguna base de datos SQLite** (`catalog.db` ni `loans.db`).
- **NO leer ni escribir directamente** en la carpeta `catalog-service/uploads`.
- **NO implementar lógica de negocio** (no calcula fechas de préstamos, no valida campos de libros ni modifica contadores de ejemplares).
- **NO intermediar la comunicación interna** entre `loans-service` y `catalog-service` (dicha comunicación ocurre directamente de `:8002` a `:8001`).

---

## 3. Contratos de API y Tabla de Enrutamiento

| Ruta entrante en Gateway (`:8000`) | Métodos permitidos | Acción / Destino | Ruta recibida en Destino |
| :--- | :--- | :--- | :--- |
| `GET /health` | `GET` | Respuesta directa del Gateway | N/A |
| `/api/books/:id/availability` | `PATCH`, `ALL` | **Bloqueado (`403 Forbidden`)** | No se reenvía (uso interno exclusivo `:8002` → `:8001`) |
| `/api/books` y `/api/books/*` | `GET`, `POST` | Proxy a `http://localhost:8001` | `/api/books` y `/api/books/*` (path intacto) |
| `/uploads/*` | `GET` | Proxy a `http://localhost:8001` | `/uploads/*` (path intacto) |
| `/api/loans` y `/api/loans/*` | `GET`, `POST`, `PATCH` | Proxy a `http://localhost:8002` | `/api/loans` y `/api/loans/*` (path intacto) |
| Cualquier otra ruta | `ALL` | Respuesta directa `404 Not Found` | N/A |

### 3.1 Endpoint de salud del Gateway
- **Request:** `GET /health`
- **Response `200 OK`:**
  ```json
  {
    "status": "ok",
    "service": "api-gateway",
    "port": 8000
  }
  ```

### 3.2 Respuesta en bloqueo de ruta interna
- **Request:** `PATCH /api/books/:id/availability`
- **Response `403 Forbidden`:**
  ```json
  {
    "error": "Acceso denegado: este endpoint es de uso interno exclusivo entre microservicios"
  }
  ```

### 3.3 Respuesta cuando un microservicio destino está apagado o inalcanzable
- **Response `502 Bad Gateway`:**
  ```json
  {
    "error": "El microservicio destino no se encuentra disponible en este momento"
  }
  ```

### 3.4 Respuesta para rutas inexistentes
- **Response `404 Not Found`:**
  ```json
  {
    "error": "Ruta no encontrada en API Gateway"
  }
  ```

---

## 4. Modelo de Datos y Estructura Interna

Este servicio es completamente **stateless** (no posee tablas ni persistencia local). Su estructura debe mantenerse mínima y clara:

```text
api-gateway/
├── package.json
└── src/
    └── index.js       # Servidor Express, CORS, bloqueo de rutas internas y middlewares de proxy
```

Variables de configuración (con valores por defecto para ejecución 100% local sin requerir `.env` obligatorio):
- `PORT = process.env.PORT || 8000`
- `CATALOG_SERVICE_URL = process.env.CATALOG_SERVICE_URL || 'http://localhost:8001'`
- `LOANS_SERVICE_URL = process.env.LOANS_SERVICE_URL || 'http://localhost:8002'`
- `FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173'`

---

## 5. Reglas Técnicas y de Negocio Clave

### 5.1 Prohibición de Body Parsers antes del Proxy (Crítico)
**NUNCA** registrar `app.use(express.json())` ni `app.use(express.urlencoded({ extended: true }))` antes de los middlewares de `http-proxy-middleware`.
- Si Express consume el stream del body en el Gateway, las peticiones `POST /api/loans` (JSON) y `POST /api/books` (`multipart/form-data` con la imagen de portada) quedarán colgadas o llegarán vacías a los microservicios destino.

### 5.2 Preservación Exacta del Path en `http-proxy-middleware`
Tanto `catalog-service` como `loans-service` exponen sus rutas completas (`/api/books`, `/uploads`, `/api/loans`).
- En `http-proxy-middleware` **v3.x**, si montas el proxy con `app.use('/api/books', createProxyMiddleware(...))`, Express recorta el prefijo `/api/books` de `req.url` y el microservicio recibe `/` en vez de `/api/books`.
- Para preservar el path completo sin recortes, monta el middleware en la raíz usando `pathFilter`:
  ```js
  app.use(
    createProxyMiddleware({
      target: CATALOG_SERVICE_URL,
      changeOrigin: true,
      pathFilter: ['/api/books', '/uploads'],
      on: {
        error: (err, req, res) => {
          if (!res.headersSent) {
            res.status(502).json({
              error: 'El microservicio de catálogo no se encuentra disponible en este momento',
            });
          }
        },
      },
    })
  );
  ```
  *(Si se utiliza `http-proxy-middleware` v2.x, verificar igualmente que el destino reciba `/api/books...`, `/uploads/...` y `/api/loans...` intactos).*

### 5.3 Configuración de CORS en Local
Aplicar `cors` al inicio del pipeline de Express:
```js
app.use(
  cors({
    origin: FRONTEND_ORIGIN,
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
```
Esto garantiza que tanto las llamadas `fetch` desde `http://localhost:5173` como la carga de imágenes `<img src="http://localhost:8000/uploads/..." />` funcionen en cualquier navegador sin errores de origen cruzado.
