# Guía de Agente — Loans Service (`Bibliotheque`)

Este documento es la especificación estricta y autocontenida para implementar y mantener el microservicio **Loans Service** de **Bibliotheque**. Cualquier agente de IA que programe este servicio debe cumplir exactamente con estos contratos HTTP, esquema SQLite, reglas de fechas y coordinación con `catalog-service`.

---

## 1. Stack y Configuración Local

- **Tecnologías:** Node.js (v20+, con `fetch` nativo) + Express + SQLite (`better-sqlite3` recomendado) + `cors`.
- **Puerto de ejecución:** `8002`.
- **Base de datos propia:** `loans-service/loans.db` (archivo SQLite independiente inicializado automáticamente al arrancar).
- **Dependencia HTTP interna:**
  - `CATALOG_SERVICE_URL = process.env.CATALOG_SERVICE_URL || 'http://localhost:8001'`

---

## 2. Rol y Límites

### Qué SÍ hace este servicio
- Gestiona el ciclo de vida completo de los préstamos (separaciones de libros): creación (`ACTIVO`), consulta general/detalle y devolución (`DEVUELTO`).
- Valida la captura obligatoria de: **Matrícula**, **Nombre del solicitante**, **Teléfono**, **Fecha de entrega** y **Fecha de devolución**.
- Se comunica **vía HTTP directo** con `catalog-service` (`http://localhost:8001`):
  - Al crear un préstamo, solicita restar `1` a `ejemplares_disponibles`.
  - Al marcar un préstamo como devuelto, solicita sumar `1` a `ejemplares_disponibles`.
- Alimenta la vista `SEPARADOS` (préstamos activos) y la vista `GENERAL` (préstamos activos con devolución en los próximos 2 días, incluyendo los ya vencidos).

### Qué NO debe tocar ni hacer
- **NO modificar archivos fuera de `/loans-service`**.
- **PROHIBIDO abrir, leer o escribir directamente `catalog.db`** en el sistema de archivos. Toda interacción con el inventario de libros debe realizarse exclusivamente mediante llamadas HTTP a `CATALOG_SERVICE_URL`.
- **NO gestionar subida ni almacenamiento de portadas** (solo guarda como referencia el snapshot `libro_titulo`, `libro_sku` y `libro_portada_url` devuelto por `catalog-service`).

---

## 3. Contratos de API / Endpoints

Base local del servicio: `http://localhost:8002`.

> **Importante sobre el orden de rutas en Express:** La ruta `GET /api/loans/upcoming` **debe registrarse antes** que `GET /api/loans/:id` para evitar que Express interprete `"upcoming"` como un parámetro `:id`.

### 3.1 Salud del servicio
- **Request:** `GET /health`
- **Response `200 OK`:**
  ```json
  {
    "status": "ok",
    "service": "loans-service",
    "port": 8002
  }
  ```

### 3.2 Listar préstamos próximos a vencer o vencidos (Vista `GENERAL`)
- **Request:** `GET /api/loans/upcoming`
- **Criterio de filtrado:** Devuelve todos los registros con `estado = 'ACTIVO'` cuya `fecha_devolucion` sea **menor o igual a `hoy + 2 días`** (en fecha local `YYYY-MM-DD`), incluyendo automáticamente todos los préstamos ya vencidos (`fecha_devolucion < hoy`). Ordenados por `fecha_devolucion ASC, id ASC`.
- **Response `200 OK`:** Incluye el campo entero calculado `dias_restantes` (`fecha_devolucion - hoy` en días):
  ```json
  [
    {
      "id": 10,
      "libro_id": 1,
      "libro_titulo": "Cien años de soledad",
      "libro_sku": "BIB-LIT-001",
      "libro_portada_url": "/uploads/1734048000000-cien-anos.jpg",
      "matricula": "A01234567",
      "nombre_solicitante": "María Fernanda López",
      "telefono": "5512345678",
      "fecha_entrega": "2026-12-10",
      "fecha_devolucion": "2026-12-13",
      "estado": "ACTIVO",
      "fecha_devolucion_real": null,
      "dias_restantes": 1,
      "created_at": "2026-12-10 14:30:00"
    }
  ]
  ```
  *(Nota: `dias_restantes < 0` indica préstamo vencido; `0` vence hoy; `1` vence mañana; `2` vence en 2 días).*

### 3.3 Listar préstamos (Vista `SEPARADOS`)
- **Request:** `GET /api/loans`
- **Query Params opcionales:**
  - `estado`: `"ACTIVO"` (valor por defecto si no se envía), `"DEVUELTO"` o `"TODOS"`.
- **Response `200 OK`:** Arreglo de préstamos (misma estructura de campos de la tabla `loans`, ordenados por `fecha_devolucion ASC, id DESC`).

### 3.4 Obtener detalle completo de un préstamo
- **Request:** `GET /api/loans/:id`
- **Response `200 OK`:** Objeto completo del préstamo con todos los datos capturados al separar el libro.
- **Response `404 Not Found`:**
  ```json
  {
    "error": "Préstamo no encontrado"
  }
  ```

### 3.5 Crear un préstamo (Separar libro)
- **Request:** `POST /api/loans`
- **Headers:** `Content-Type: application/json`
- **Body JSON (todos los campos son obligatorios):**
  ```json
  {
    "libro_id": 1,
    "matricula": "A01234567",
    "nombre_solicitante": "María Fernanda López",
    "telefono": "5512345678",
    "fecha_entrega": "2026-12-12",
    "fecha_devolucion": "2026-12-14"
  }
  ```
- **Flujo interno obligatorio:**
  1. Validar que `libro_id` sea entero positivo, que `matricula`, `nombre_solicitante` y `telefono` sean cadenas no vacías (`trim()`), y que `fecha_entrega` y `fecha_devolucion` cumplan el formato `YYYY-MM-DD` con `fecha_devolucion >= fecha_entrega`. Si falla → responder `400 Bad Request`.
  2. Llamar vía HTTP a `catalog-service`:
     - `PATCH http://localhost:8001/api/books/:libro_id/availability`
     - Body: `{ "action": "decrement" }`
  3. Si `catalog-service` devuelve `404` (libro no existe) o `409` (sin ejemplares disponibles), propagar el mismo código HTTP y `{ "error": ... }` al cliente sin insertar nada en `loans.db`.
  4. Si `catalog-service` responde `200 OK`, extraer del JSON devuelto los campos `titulo`, `sku` y `portada_url` e insertar el préstamo en `loans.db` con `estado = 'ACTIVO'`.
  5. **Compensación ante fallo local:** Si el `INSERT` en `loans.db` llegara a fallar después de haber decrementado en `catalog-service`, ejecutar inmediatamente una petición compensatoria `PATCH http://localhost:8001/api/books/:libro_id/availability` con `{ "action": "increment" }` para preservar la consistencia del inventario.
- **Response `201 Created`:** Objeto completo del préstamo creado.

### 3.6 Marcar un préstamo como devuelto
- **Request:** `PATCH /api/loans/:id/return` (sin body requerido)
- **Flujo interno obligatorio:**
  1. Consultar el préstamo `:id` en `loans.db`. Si no existe → responder `404 Not Found` (`{ "error": "Préstamo no encontrado" }`).
  2. Verificar que `estado === 'ACTIVO'`. Si `estado === 'DEVUELTO'` → responder `409 Conflict` (`{ "error": "Este préstamo ya fue marcado como devuelto" }`) sin llamar a `catalog-service`.
  3. Llamar vía HTTP a `catalog-service`:
     - `PATCH http://localhost:8001/api/books/:libro_id/availability`
     - Body: `{ "action": "increment" }`
  4. Si `catalog-service` confirma `200 OK`, actualizar el registro en `loans.db`:
     - `estado = 'DEVUELTO'`
     - `fecha_devolucion_real = <fecha_local_YYYY-MM-DD>`
  5. Responder `200 OK` con el objeto completo del préstamo actualizado.

---

## 4. Modelo de Datos (`loans.db`)

Al iniciar el servicio, debe ejecutarse la creación idempotente de la tabla `loans` y su índice de consulta:

```sql
CREATE TABLE IF NOT EXISTS loans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  libro_id INTEGER NOT NULL,
  libro_titulo TEXT NOT NULL,
  libro_sku TEXT NOT NULL,
  libro_portada_url TEXT,
  matricula TEXT NOT NULL,
  nombre_solicitante TEXT NOT NULL,
  telefono TEXT NOT NULL,
  fecha_entrega TEXT NOT NULL,
  fecha_devolucion TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO', 'DEVUELTO')),
  fecha_devolucion_real TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_loans_estado_devolucion
  ON loans (estado, fecha_devolucion);
```

### Diccionario de Campos (`loans`)
| Campo | Tipo SQLite | Nulo | Restricciones / Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | No | Llave primaria autoincremental del préstamo. |
| `libro_id` | `INTEGER` | No | ID del libro en `catalog-service`. |
| `libro_titulo` | `TEXT` | No | Snapshot del título del libro al momento del préstamo. |
| `libro_sku` | `TEXT` | No | Snapshot del SKU del libro. |
| `libro_portada_url` | `TEXT` | Sí | Snapshot de `portada_url` del libro (o `NULL`). |
| `matricula` | `TEXT` | No | Matrícula del solicitante (obligatorio). |
| `nombre_solicitante` | `TEXT` | No | Nombre completo del solicitante (obligatorio). |
| `telefono` | `TEXT` | No | Teléfono de contacto del solicitante (obligatorio). |
| `fecha_entrega` | `TEXT` | No | Fecha de entrega en formato `YYYY-MM-DD` (obligatorio). |
| `fecha_devolucion` | `TEXT` | No | Fecha compromiso de devolución en `YYYY-MM-DD` (obligatorio). |
| `estado` | `TEXT` | No | `'ACTIVO'` o `'DEVUELTO'`. |
| `fecha_devolucion_real` | `TEXT` | Sí | Fecha local `YYYY-MM-DD` en que se marcó como devuelto (`NULL` mientras está activo). |
| `created_at` | `TEXT` | No | Fecha y hora local de creación del registro. |

---

## 5. Reglas de Negocio Clave

1. **Cálculo exacto de la regla de los 2 días (Fecha Local vs UTC):**
   - **NO usar `new Date().toISOString().slice(0, 10)`** para obtener la fecha actual, ya que usa UTC y provoca que en zonas horarias de América (ej. `UTC-6`) cambie al día siguiente a partir de las 18:00 hrs locales.
   - Construir las fechas en hora local del sistema:
     ```js
     function formatLocalDate(date = new Date()) {
       const year = date.getFullYear();
       const month = String(date.getMonth() + 1).padStart(2, '0');
       const day = String(date.getDate()).padStart(2, '0');
       return `${year}-${month}-${day}`;
     }

     function addDaysLocal(days) {
       const d = new Date();
       d.setHours(0, 0, 0, 0);
       d.setDate(d.getDate() + days);
       return formatLocalDate(d);
     }
     ```
   - La consulta SQL para `GET /api/loans/upcoming` debe evaluar:
     ```sql
     SELECT * FROM loans
     WHERE estado = 'ACTIVO'
       AND fecha_devolucion <= ?
     ORDER BY fecha_devolucion ASC, id ASC;
     ```
     pasando `addDaysLocal(2)` como parámetro `?`. Dado que el formato es ISO `YYYY-MM-DD`, la comparación lexicográfica incluye con exactitud matemática tanto los préstamos ya vencidos (`< hoy`) como los que vencen hoy (`0`), mañana (`+1`) y en 2 días (`+2`).

2. **Protección contra doble devolución (Idempotencia):**
   - Si un usuario intenta marcar como devuelto dos veces el mismo préstamo, el servicio debe rechazar el segundo intento con `409 Conflict` antes de contactar a `catalog-service`, evitando inflar `ejemplares_disponibles`.

3. **Resiliencia en comunicación HTTP con `catalog-service`:**
   - Si `fetch` hacia `http://localhost:8001` lanza un error de conexión (`ECONNREFUSED`) o supera un timeout razonable (ej. `5000 ms`), responder `503 Service Unavailable` con `{ "error": "No fue posible comunicarse con el servicio de catálogo para actualizar el inventario" }` y no alterar `loans.db`.

4. **CORS y formato de errores en local:**
   - Habilitar `app.use(cors())` y `app.use(express.json())`.
   - Todas las respuestas de error deben devolver JSON con `{ "error": "Mensaje claro para el usuario" }`.
