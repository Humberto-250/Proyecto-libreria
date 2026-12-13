# Guía de Agente — Catalog Service (`Bibliotheque`)

Este documento es la especificación estricta y autocontenida para implementar y mantener el microservicio **Catalog Service** de **Bibliotheque**. Cualquier agente de IA que programe este servicio debe adherirse exactamente a los contratos, esquema SQLite y reglas de negocio definidos aquí.

---

## 1. Stack y Configuración Local

- **Tecnologías:** Node.js + Express + SQLite (`better-sqlite3` recomendado) + `multer` + `cors`.
- **Puerto de ejecución:** `8001`.
- **Base de datos propia:** `catalog-service/catalog.db` (archivo SQLite independiente inicializado automáticamente al arrancar).
- **Almacenamiento de imágenes:** `catalog-service/uploads/` (creado automáticamente al iniciar el servidor si no existe y expuesto estáticamente en `/uploads`).

---

## 2. Rol y Límites

### Qué SÍ hace este servicio
- Es la **única fuente de verdad** sobre el catálogo de libros y la disponibilidad de ejemplares (`ejemplares_totales` y `ejemplares_disponibles`).
- Registra nuevos libros y almacena localmente sus imágenes de portada en `catalog-service/uploads/`.
- Sirve las imágenes de portada de forma estática bajo la ruta `/uploads/:filename`.
- Permite listar y buscar libros en tiempo real, así como consultar la ficha completa de un libro individual.
- Expone un endpoint transaccional interno (`PATCH /api/books/:id/availability`) para que `loans-service` reste `1` al crear un préstamo o sume `1` al registrar una devolución.

### Qué NO debe tocar ni hacer
- **NO modificar archivos fuera de `/catalog-service`**.
- **NO acceder ni consultar `loans.db`** ni realizar llamadas HTTP hacia `loans-service` (`:8002`).
- **NO almacenar información de préstamos** (matrículas, nombres de solicitantes, teléfonos ni fechas de entrega/devolución).

---

## 3. Contratos de API / Endpoints

Base local del servicio: `http://localhost:8001`.

### 3.1 Salud del servicio
- **Request:** `GET /health`
- **Response `200 OK`:**
  ```json
  {
    "status": "ok",
    "service": "catalog-service",
    "port": 8001
  }
  ```

### 3.2 Archivos estáticos de portadas
- **Request:** `GET /uploads/:filename`
- **Comportamiento:** Sirve el archivo binario almacenado en `catalog-service/uploads/:filename` usando `express.static`.

### 3.3 Listar y buscar libros
- **Request:** `GET /api/books`
- **Query Params opcionales:**
  - `search` (`string`): Filtra coincidencias parciales (`LIKE %search%`, insensible a mayúsculas/minúsculas) en `titulo`, `autor`, `sku`, `editorial` o `seccion`.
- **Response `200 OK`:**
  ```json
  [
    {
      "id": 1,
      "titulo": "Cien años de soledad",
      "autor": "Gabriel García Márquez",
      "fecha_publicacion": "1967-05-30",
      "sku": "BIB-LIT-001",
      "editorial": "Editorial Sudamericana",
      "numero_paginas": 471,
      "seccion": "Literatura",
      "portada_url": "/uploads/1734048000000-cien-anos.jpg",
      "ejemplares_totales": 3,
      "ejemplares_disponibles": 2,
      "created_at": "2026-12-12 18:00:00"
    }
  ]
  ```

### 3.4 Consultar ficha completa de un libro
- **Request:** `GET /api/books/:id`
- **Response `200 OK`:** Objeto JSON del libro (misma estructura anterior).
- **Response `404 Not Found`:**
  ```json
  {
    "error": "Libro no encontrado"
  }
  ```

### 3.5 Agregar un nuevo libro
- **Request:** `POST /api/books`
- **Content-Type soportado:** `multipart/form-data` (principal, con archivo opcional en campo `portada`) y `application/json` (cuando no se adjunta archivo).
- **Campos de entrada:**
  - `titulo` (`string`, obligatorio, no vacío)
  - `autor` (`string`, obligatorio, no vacío)
  - `fecha_publicacion` (`string` `YYYY-MM-DD`, obligatorio)
  - `sku` (`string`, obligatorio, único)
  - `editorial` (`string`, obligatorio, no vacío)
  - `numero_paginas` (`integer > 0`, obligatorio)
  - `seccion` (`string`, obligatorio, no vacío)
  - `ejemplares_totales` (`integer >= 1`, obligatorio)
  - `portada` (archivo de imagen opcional en `multipart/form-data`; formatos permitidos: `image/jpeg`, `image/png`, `image/webp`; tamaño máximo: `5 MB`)
- **Regla de inicialización:** Al crear un libro, `ejemplares_disponibles` se asigna automáticamente igual a `ejemplares_totales`. Si se recibió `portada`, `portada_url` guarda `"/uploads/<nombre_generado>"`; de lo contrario guarda `null`.
- **Response `201 Created`:** Objeto JSON completo del libro recién creado.
- **Errores:**
  - `400 Bad Request`: `{ "error": "Todos los campos obligatorios deben ser válidos" }`
  - `409 Conflict`: `{ "error": "Ya existe un libro registrado con ese SKU" }`

### 3.6 Ajustar disponibilidad de ejemplares (Comunicación interna con `loans-service`)
- **Request:** `PATCH /api/books/:id/availability`
- **Headers:** `Content-Type: application/json`
- **Body JSON:**
  ```json
  {
    "action": "decrement"
  }
  ```
  Valores aceptados en `action`:
  - `"decrement"`: Resta `1` a `ejemplares_disponibles` (usado al crear un préstamo).
  - `"increment"`: Suma `1` a `ejemplares_disponibles` (usado al devolver un préstamo).
- **Response `200 OK`:** Objeto JSON completo del libro con `ejemplares_disponibles` actualizado.
- **Errores:**
  - `400 Bad Request`: `{ "error": "Acción inválida. Debe ser 'increment' o 'decrement'" }`
  - `404 Not Found`: `{ "error": "Libro no encontrado" }`
  - `409 Conflict` (cuando `action === "decrement"` y `ejemplares_disponibles <= 0`):
    ```json
    {
      "error": "No hay ejemplares disponibles para separar este libro"
    }
    ```
  - `409 Conflict` (cuando `action === "increment"` y `ejemplares_disponibles >= ejemplares_totales`):
    ```json
    {
      "error": "Los ejemplares disponibles ya coinciden con el total de ejemplares del libro"
    }
    ```

---

## 4. Modelo de Datos (`catalog.db`)

Al iniciar el servicio, debe ejecutarse la creación idempotente de la tabla `books`:

```sql
CREATE TABLE IF NOT EXISTS books (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  autor TEXT NOT NULL,
  fecha_publicacion TEXT NOT NULL,
  sku TEXT NOT NULL UNIQUE,
  editorial TEXT NOT NULL,
  numero_paginas INTEGER NOT NULL CHECK (numero_paginas > 0),
  seccion TEXT NOT NULL,
  portada_url TEXT,
  ejemplares_totales INTEGER NOT NULL CHECK (ejemplares_totales >= 1),
  ejemplares_disponibles INTEGER NOT NULL CHECK (
    ejemplares_disponibles >= 0 AND ejemplares_disponibles <= ejemplares_totales
  ),
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);
```

### Diccionario de Campos (`books`)
| Campo | Tipo SQLite | Nulo | Restricciones / Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | No | Llave primaria autoincremental. |
| `titulo` | `TEXT` | No | Título completo del libro. |
| `autor` | `TEXT` | No | Nombre del autor o autores. |
| `fecha_publicacion` | `TEXT` | No | Fecha de publicación en formato `YYYY-MM-DD`. |
| `sku` | `TEXT` | No | Código identificador único (`UNIQUE`) en inventario. |
| `editorial` | `TEXT` | No | Casa editorial. |
| `numero_paginas` | `INTEGER` | No | Entero mayor a `0`. |
| `seccion` | `TEXT` | No | Categoría o ubicación física en biblioteca. |
| `portada_url` | `TEXT` | Sí | Ruta relativa `"/uploads/<archivo>"` o `NULL`. |
| `ejemplares_totales` | `INTEGER` | No | Total físico en inventario (`>= 1`). |
| `ejemplares_disponibles` | `INTEGER` | No | Copias disponibles actualmente (`0 <= disponibles <= totales`). |
| `created_at` | `TEXT` | No | Fecha y hora local de alta del registro. |

---

## 5. Reglas de Negocio Clave

1. **Invariante atómica de inventario:**
   - Jamás permitir `ejemplares_disponibles < 0` ni `ejemplares_disponibles > ejemplares_totales`.
   - Ejecutar la actualización de disponibilidad dentro de una transacción o sentencia atómica condicionada:
     - Decremento: `UPDATE books SET ejemplares_disponibles = ejemplares_disponibles - 1 WHERE id = ? AND ejemplares_disponibles > 0`
     - Incremento: `UPDATE books SET ejemplares_disponibles = ejemplares_disponibles + 1 WHERE id = ? AND ejemplares_disponibles < ejemplares_totales`
   - Si `changes === 0`, verificar si el libro no existe (`404`) o si se violaría el límite de ejemplares (`409`).

2. **Gestión limpia de archivos en `uploads/`:**
   - Garantizar al inicio del proceso que `path.join(__dirname, '..', 'uploads')` (o ruta equivalente `catalog-service/uploads`) exista mediante `fs.mkdirSync(uploadsDir, { recursive: true })`.
   - Generar nombres de archivo seguros sin espacios ni caracteres especiales: `${Date.now()}-${ safeOriginalName }`.
   - Si `POST /api/books` falla por validación de campos o `SKU` duplicado después de que `multer` escribió el archivo en disco, **eliminar el archivo recién subido** (`fs.unlinkSync`) para no dejar archivos huérfanos.

3. **CORS y carga de imágenes en local:**
   - Habilitar `app.use(cors())` para aceptar tráfico del API Gateway (`:8000`) y peticiones internas de `loans-service` (`:8002`).
   - No aplicar cabeceras `Cross-Origin-Resource-Policy: same-origin` sobre `/uploads`, asegurando que el navegador en `http://localhost:5173` pueda renderizar las portadas a través de `http://localhost:8000/uploads/...`.

4. **Formato uniforme de errores:**
   - Todo error controlado o inesperado (`500`) debe responder siempre en JSON con la clave `{ "error": "Descripción legible del problema" }`.
