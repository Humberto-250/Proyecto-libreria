# Guía de Agente — Frontend (`Bibliotheque`)

Este documento es la especificación estricta y autocontenida para implementar y mantener el cliente web de **Bibliotheque**. Cualquier agente de IA que trabaje en este módulo debe respetar rigurosamente los contratos, vistas y límites definidos a continuación.

---

## 1. Stack y Configuración Local

- **Tecnologías:** React 18+ + Vite + Tailwind CSS.
- **Puerto de ejecución:** `5173` (`strictPort: true` en `vite.config.js`).
- **Punto único de conexión HTTP:** `http://localhost:8000` (API Gateway).
  - Definir constante centralizada:
    ```js
    export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    ```

---

## 2. Rol y Límites

### Qué SÍ hace este módulo
- Renderiza la interfaz gráfica completa de **Bibliotheque** con navegación fluida tipo SPA entre las 3 vistas principales: `GENERAL`, `CATÁLOGO` y `SEPARADOS`.
- Mantiene un **Header global permanente** con selector de vistas y el botón **"Agregar libro"**.
- Ejecuta validaciones de formulario en cliente (campos requeridos, formatos de fecha, bloqueo visual del botón **"SEPARAR"** cuando no hay stock).
- Consume la API REST y las imágenes de portadas exclusivamente a través del **API Gateway (`http://localhost:8000`)**.

### Qué NO debe tocar ni hacer
- **NO modificar archivos fuera de `/frontend`**. Tiene prohibido editar `/api-gateway`, `/catalog-service` o `/loans-service`.
- **NO conectarse directamente** a `http://localhost:8001` (`catalog-service`) ni a `http://localhost:8002` (`loans-service`).
- **NO llamar nunca** a `PATCH /api/books/:id/availability`; el ajuste de inventario ocurre únicamente en el backend cuando se crea o devuelve un préstamo.
- **NO almacenar estado crítico solo en memoria local (`localStorage`)**; la fuente de verdad siempre es el backend vía HTTP.

---

## 3. Contratos de API Consumidos (vía API Gateway `:8000`)

Todas las rutas son relativas a `API_BASE_URL` (`http://localhost:8000`).

### 3.1 Listar / Buscar libros
- **Request:** `GET /api/books` (opcional: `GET /api/books?search=<termino>`)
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

### 3.2 Obtener ficha completa de un libro
- **Request:** `GET /api/books/:id`
- **Response `200 OK`:** Objeto individual del libro (misma estructura que en el listado).
- **Response `404 Not Found`:** `{ "error": "Libro no encontrado" }`

### 3.3 Agregar un nuevo libro (con imagen de portada)
- **Request:** `POST /api/books`
- **Content-Type:** `multipart/form-data` (usar `FormData` nativo; **no** forzar manualmente el header `Content-Type` en `fetch` para que el navegador incluya el `boundary` automáticamente).
- **Campos del `FormData`:**
  - `titulo` (`string`, obligatorio)
  - `autor` (`string`, obligatorio)
  - `fecha_publicacion` (`string` en formato `YYYY-MM-DD`, obligatorio)
  - `sku` (`string`, obligatorio, único)
  - `editorial` (`string`, obligatorio)
  - `numero_paginas` (`number` entero `> 0`, obligatorio)
  - `seccion` (`string`, obligatorio)
  - `ejemplares_totales` (`number` entero `>= 1`, obligatorio)
  - `portada` (`File` `image/jpeg | image/png | image/webp`, opcional o seleccionado desde `<input type="file" accept="image/*" />`)
- **Response `201 Created`:** Objeto del libro creado (con `ejemplares_disponibles` igual a `ejemplares_totales` y `portada_url` asignada).
- **Errores posibles:** `400 Bad Request` (validación) o `409 Conflict` (SKU duplicado), ambos con cuerpo `{ "error": "Mensaje descriptivo" }`.

### 3.4 Resolución de imágenes de portada
- Si `libro.portada_url` tiene valor (ej. `"/uploads/1734048000000-cien-anos.jpg"`), construir el atributo `src` como:
  ```js
  const imageSrc = libro.portada_url ? `${API_BASE_URL}${libro.portada_url}` : null;
  ```
- Si `portada_url` es `null` o la imagen dispara `onError`, renderizar un contenedor placeholder limpio con el título/ícono de libro.

### 3.5 Separar un libro (Crear préstamo)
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
- **Response `201 Created`:**
  ```json
  {
    "id": 10,
    "libro_id": 1,
    "libro_titulo": "Cien años de soledad",
    "libro_sku": "BIB-LIT-001",
    "libro_portada_url": "/uploads/1734048000000-cien-anos.jpg",
    "matricula": "A01234567",
    "nombre_solicitante": "María Fernanda López",
    "telefono": "5512345678",
    "fecha_entrega": "2026-12-12",
    "fecha_devolucion": "2026-12-14",
    "estado": "ACTIVO",
    "fecha_devolucion_real": null,
    "created_at": "2026-12-12 18:30:00"
  }
  ```
- **Errores posibles:** `400` (campos faltantes o fechas inválidas), `404` (libro inexistente), `409` (sin ejemplares disponibles), `503` (servicio de catálogo caído).

### 3.6 Listar libros separados (Préstamos activos)
- **Request:** `GET /api/loans`
- **Response `200 OK`:** Arreglo de préstamos con `estado: "ACTIVO"` (estructura idéntica al objeto devuelto en `POST /api/loans`).

### 3.7 Obtener detalle de un préstamo separado
- **Request:** `GET /api/loans/:id`
- **Response `200 OK`:** Objeto completo del préstamo.
- **Response `404 Not Found`:** `{ "error": "Préstamo no encontrado" }`

### 3.8 Listar préstamos próximos a vencer o vencidos (Vista `GENERAL`)
- **Request:** `GET /api/loans/upcoming`
- **Response `200 OK`:** Arreglo de préstamos activos cuya `fecha_devolucion` es en los próximos 2 días o anterior a hoy, ordenados por `fecha_devolucion` ascendente, incluyendo el campo calculado `dias_restantes`:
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

### 3.9 Marcar préstamo como devuelto
- **Request:** `PATCH /api/loans/:id/return` (sin body requerido)
- **Response `200 OK`:** Objeto del préstamo actualizado con `"estado": "DEVUELTO"` y `"fecha_devolucion_real": "YYYY-MM-DD"`.
- **Errores posibles:** `404` (no encontrado), `409` (ya devuelto previamente).

---

## 4. Modelo de Vistas y Componentes

Estructura recomendada dentro de `frontend/src/`:

```text
src/
├── api/
│   └── client.js              # Funciones fetch centralizadas hacia API_BASE_URL
├── components/
│   ├── Header.jsx             # Barra superior fija: GENERAL | CATÁLOGO | SEPARADOS + botón "Agregar libro"
│   ├── AddBookModal.jsx       # Modal global con formulario multipart para alta de libro
│   ├── BookDetailModal.jsx    # Ficha técnica completa del libro + botón "SEPARAR"
│   ├── SeparateBookModal.jsx  # Formulario obligatorio de separación (préstamo)
│   └── LoanDetailModal.jsx    # Detalle completo del préstamo + botón "Marcar como devuelto"
├── views/
│   ├── GeneralView.jsx        # Préstamos activos que vencen en <= 2 días o vencidos
│   ├── CatalogView.jsx        # Buscador en tiempo real + listado/grid de libros
│   └── SeparatedView.jsx      # Lista de préstamos activos (título, nombre, teléfono)
├── App.jsx                    # Estado de vista activa ('GENERAL' | 'CATALOGO' | 'SEPARADOS') y sincronización
└── main.jsx
```

### Especificación por Vista y Componente

1. **`Header` (Global y permanente):**
   - Muestra el nombre de la aplicación (**Bibliotheque**).
   - Incluye navegación clara entre las 3 vistas: `GENERAL`, `CATÁLOGO` y `SEPARADOS`, resaltando la vista activa.
   - Incluye siempre visible el botón primario **"Agregar libro"**, que abre `AddBookModal` sin importar en qué vista se encuentre el usuario.

2. **`GeneralView` (Vista `GENERAL`):**
   - Al montarse (y tras crear o devolver préstamos), consulta `GET /api/loans/upcoming`.
   - Muestra tarjetas o filas con los libros prestados cuya devolución vence en los próximos 2 días o ya venció.
   - Muestra etiquetas semánticas según `dias_restantes`:
     - `< 0`: **Vencido** (rojo).
     - `=== 0`: **Vence hoy** (naranja/ámbar).
     - `1` o `2`: **Próximo a vencer** (`En 1 día` / `En 2 días`, amarillo).
   - Si no hay préstamos urgentes, muestra un estado vacío informativo ("No hay préstamos vencidos ni por vencer en los próximos 2 días").

3. **`CatalogView` + `BookDetailModal` + `SeparateBookModal` (Vista `CATÁLOGO`):**
   - Incluye un **buscador en tiempo real** en la parte superior que filtra instantáneamente los libros al escribir (por título, autor, SKU, editorial o sección).
   - Al hacer clic sobre cualquier libro del listado, abre `BookDetailModal` mostrando **obligatoriamente todos los campos de su ficha completa**:
     - Portada (`portada_url`)
     - Título (`titulo`)
     - Autor (`autor`)
     - Fecha de publicación (`fecha_publicacion`)
     - SKU (`sku`)
     - Editorial (`editorial`)
     - Número de páginas (`numero_paginas`)
     - Sección (`seccion`)
     - Ejemplares totales (`ejemplares_totales`)
     - Ejemplares disponibles (`ejemplares_disponibles`)
   - Incluye el botón **"SEPARAR"**:
     - Activo solo cuando `ejemplares_disponibles > 0`.
     - Deshabilitado (`disabled`) con estilo inactivo cuando `ejemplares_disponibles === 0`.
   - Al pulsar **"SEPARAR"**, despliega el formulario de registro exigiendo los **5 datos obligatorios**:
     1. Matrícula (`matricula`)
     2. Nombre del solicitante (`nombre_solicitante`)
     3. Teléfono (`telefono`)
     4. Fecha de entrega (`fecha_entrega`)
     5. Fecha de devolución (`fecha_devolucion`)

4. **`SeparatedView` + `LoanDetailModal` (Vista `SEPARADOS`):**
   - Consulta `GET /api/loans`.
   - Renderiza la lista de libros prestados mostrando de forma concisa en cada elemento:
     - **Título del libro** (`libro_titulo`)
     - **Nombre del solicitante** (`nombre_solicitante`)
     - **Teléfono del solicitante** (`telefono`)
   - Al hacer clic en un registro de la lista, abre `LoanDetailModal` mostrando **todos los datos capturados al separar el libro** (`libro_titulo`, `libro_sku`, `matricula`, `nombre_solicitante`, `telefono`, `fecha_entrega`, `fecha_devolucion`, `estado`).
   - Dentro del detalle (y/o en la acción del registro) incluye el botón **"Marcar como devuelto"**, que invoca `PATCH /api/loans/:id/return`, cierra el detalle y actualiza la lista.

---

## 5. Reglas de Negocio Clave y Manejo de Errores

- **Validación de disponibilidad en UI:** Nunca permitir el envío del formulario de separación si `ejemplares_disponibles <= 0`. Tras completar un `POST /api/loans` o un `PATCH /api/loans/:id/return`, volver a consultar los datos del backend para reflejar el stock actualizado inmediatamente.
- **Validación de fechas en cliente:** En el formulario **"SEPARAR"**, prellenar `fecha_entrega` con la fecha local de hoy (`YYYY-MM-DD`) y validar que `fecha_devolucion >= fecha_entrega` antes de enviar la petición.
- **Prevención de envíos duplicados:** Deshabilitar los botones de envío (`Agregar libro`, `SEPARAR`, `Marcar como devuelto`) mientras una petición HTTP esté en curso (`isSubmitting`).
- **Manejo de errores HTTP y CORS:**
  - Todas las respuestas de error del backend siguen el formato `{ "error": "Mensaje" }`. Extraer y mostrar este mensaje en alertas visibles dentro del modal o vista correspondiente.
  - Si `fetch` lanza un error de red (`TypeError: Failed to fetch`), mostrar un aviso claro indicando que no se pudo conectar con el API Gateway en `http://localhost:8000`.
