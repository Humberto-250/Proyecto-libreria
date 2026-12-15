# Guía de Agente — Frontend (`Bibliotheque`)

Este documento es la especificación estricta y autocontenida para implementar y mantener el cliente web de **Bibliotheque**. Cualquier agente de IA que trabaje en este módulo debe respetar rigurosamente los contratos, el sistema de diseño editorial, las vistas y los límites definidos a continuación.

---

## 1. Stack y Configuración Local

- **Tecnologías:** React 18+ + Vite + Tailwind CSS (`darkMode: 'class'`).
- **Puerto de ejecución:** `5173` (`strictPort: true` en `vite.config.js`).
- **Punto único de conexión HTTP:** `http://localhost:8000` (API Gateway).
  - Definir constante centralizada:
    ```js
    export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    ```

---

## 2. Rol y Límites

### Qué SÍ hace este módulo
- Renderiza la interfaz gráfica completa de **Bibliotheque** con estética cálida de biblioteca clásica inspirada en **Goodreads** y navegación fluida tipo SPA entre las 3 vistas principales: `GENERAL`, `CATÁLOGO` y `SEPARADOS`.
- Mantiene un **Header global permanente de dos filas** con el título de la marca, interruptor de tema (Modo Claro / Modo Oscuro), barra de navegación centrada y el botón **"+ Agregar libro"**.
- Ejecuta validaciones de formulario en cliente (campos requeridos, formatos de fecha, bloqueo visual del botón **"SEPARAR"** cuando no hay stock).
- Consume la API REST y las imágenes de portadas exclusivamente a través del **API Gateway (`http://localhost:8000`)**.

### Qué NO debe tocar ni hacer
- **NO modificar archivos fuera de `/frontend`**. Tiene prohibido editar `/api-gateway`, `/catalog-service` o `/loans-service`.
- **NO conectarse directamente** a `http://localhost:8001` (`catalog-service`) ni a `http://localhost:8002` (`loans-service`).
- **NO llamar nunca** a `PATCH /api/books/:id/availability`; el ajuste de inventario ocurre únicamente en el backend cuando se crea o devuelve un préstamo.
- **NO almacenar estado crítico de dominio solo en memoria local (`localStorage`)**; la fuente de verdad de libros y préstamos siempre es el backend vía HTTP. (`localStorage` se utiliza **únicamente** para persistir la preferencia visual del tema `'light' | 'dark'` bajo la clave `bibliotheque-theme`).

---

## 3. Sistema de Diseño UI/UX (Estética Biblioteca Clásica / Goodreads)

### 3.1 Paleta de Colores Cálida Exclusiva
Toda la interfaz se construye utilizando exclusivamente estos tokens cromáticos configurados en `tailwind.config.js`:

| Nombre | Token Tailwind | Hex | Uso principal |
| :--- | :--- | :--- | :--- |
| **Olive Leaf** | `olive` | `#606C38` | Textos secundarios en modo claro, bordes en modo oscuro e insignias con stock disponible |
| **Black Forest** | `forest` (`deep` / `elevated`) | `#283618` (`#1E2912` / `#32421F`) | Texto principal en modo claro; fondo principal y tarjetas elevadas en modo oscuro |
| **Cornsilk** | `cornsilk` (`paper`) | `#FEFAE0` (`#FFFDF2`) | Fondo principal y tarjetas de papel en modo claro; texto principal en modo oscuro |
| **Light Caramel** | `caramel` | `#DDA15E` | Bordes suaves, separadores, etiquetas secundarias en modo oscuro e indicadores activos |
| **Copper** | `copper` (`dark`) | `#BC6C25` (`#A35B1D`) | Botones de acción primaria (`SEPARAR`, `+ Agregar libro`, `Marcar como devuelto`), alertas e insignias sin stock |

### 3.2 Sistema de Temas (`Modo Claro` / `Modo Oscuro`)
- **Interruptor en tiempo real:** Ubicado en la esquina superior derecha del `Header`, alterna la clase `dark` sobre `<html>` (`document.documentElement`) y persiste la elección en `localStorage` (`bibliotheque-theme`).
- **Modo Claro (*Papel*):**
  - Fondo general en *Cornsilk* (`#FEFAE0`) y tarjetas/modales en crema papel (`#FFFDF2`) con bordes sutiles en *Light Caramel* (`#DDA15E/40`).
  - Textos principales en *Black Forest* (`#283618`), textos secundarios/metadatos en *Olive Leaf* (`#606C38`) y botones primarios en *Copper* (`#BC6C25`) con texto *Cornsilk* (`#FEFAE0`).
- **Modo Oscuro (*Biblioteca Nocturna*):**
  - Fondo general en *Black Forest* (`#283618`), tarjetas/modales elevados en verde bosque (`#32421F`) e inputs/encabezados internos en `#1E2912`.
  - Textos principales en *Cornsilk* (`#FEFAE0`), detalles/etiquetas en *Light Caramel* (`#DDA15E`) y acciones destacadas en *Copper* (`#BC6C25`) u *Olive Leaf* (`#606C38`).

### 3.3 Tipografía Editorial (Google Fonts)
Importadas en `index.html` y declaradas en `tailwind.config.js`:
- **Títulos y marca (`font-serif` — `'Lora'`, pesos 500, 600, 700 e itálica):** Usada en el logotipo **"Bibliotheque"**, encabezados de vistas y modales, y títulos de libros.
- **Interfaz y datos (`font-sans` — `'Plus Jakarta Sans'`, pesos 400, 500, 600, 700):** Usada en metadatos bibliográficos, buscador, tablas, formularios, insignias y botones.

---

## 4. Contratos de API Consumidos (vía API Gateway `:8000`)

Todas las rutas son relativas a `API_BASE_URL` (`http://localhost:8000`).

### 4.1 Listar / Buscar libros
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

### 4.2 Obtener ficha completa de un libro
- **Request:** `GET /api/books/:id`
- **Response `200 OK`:** Objeto individual del libro (misma estructura que en el listado).
- **Response `404 Not Found`:** `{ "error": "Libro no encontrado" }`

### 4.3 Agregar un nuevo libro (con imagen de portada)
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

### 4.4 Resolución de imágenes de portada (`BookCover.jsx`)
- Si `libro.portada_url` tiene valor (ej. `"/uploads/1734048000000-cien-anos.jpg"`), construir el atributo `src` como:
  ```js
  const imageSrc = libro.portada_url ? `${API_BASE_URL}${libro.portada_url}` : null;
  ```
- Si `portada_url` es `null` o la imagen dispara `onError`, renderizar un contenedor placeholder editorial con acabado de lomo de libro clásico, ícono y título en `Lora` itálica.

### 4.5 Separar un libro (Crear préstamo)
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
- **Response `201 Created`:** Objeto del préstamo creado con `"estado": "ACTIVO"`.
- **Errores posibles:** `400` (campos faltantes o fechas inválidas), `404` (libro inexistente), `409` (sin ejemplares disponibles), `503` (servicio de catálogo caído).

### 4.6 Listar libros separados (Préstamos activos)
- **Request:** `GET /api/loans`
- **Response `200 OK`:** Arreglo de préstamos con `estado: "ACTIVO"`.

### 4.7 Obtener detalle de un préstamo separado
- **Request:** `GET /api/loans/:id`
- **Response `200 OK`:** Objeto completo del préstamo.
- **Response `404 Not Found`:** `{ "error": "Préstamo no encontrado" }`

### 4.8 Listar préstamos próximos a vencer o vencidos (Vista `GENERAL`)
- **Request:** `GET /api/loans/upcoming`
- **Response `200 OK`:** Arreglo de préstamos activos cuya `fecha_devolucion` es en los próximos 2 días o anterior a hoy, ordenados por `fecha_devolucion` ascendente, incluyendo `dias_restantes`.

### 4.9 Marcar préstamo como devuelto
- **Request:** `PATCH /api/loans/:id/return` (sin body requerido)
- **Response `200 OK`:** Objeto del préstamo actualizado con `"estado": "DEVUELTO"` y `"fecha_devolucion_real": "YYYY-MM-DD"`.
- **Errores posibles:** `404` (no encontrado), `409` (ya devuelto previamente).

---

## 5. Modelo de Vistas y Componentes

Estructura dentro de `frontend/src/`:

```text
src/
├── api/
│   └── client.js              # Funciones fetch centralizadas hacia API_BASE_URL
├── components/
│   ├── Header.jsx             # Encabezado de 2 filas: Marca + Toggle de tema | Nav centrada + "+ Agregar libro"
│   ├── BookCover.jsx          # Portada vertical con sombra/lomo de libro físico y fallback editorial
│   ├── AddBookModal.jsx       # Ficha editorial modal (multipart) para alta de libro
│   ├── BookDetailModal.jsx    # Ficha bibliográfica completa del libro + botón "SEPARAR"
│   ├── SeparateBookModal.jsx  # Formulario obligatorio de separación (préstamo)
│   └── LoanDetailModal.jsx    # Ficha completa del préstamo + botón "Marcar como devuelto"
├── views/
│   ├── GeneralView.jsx        # Alertas de préstamos activos que vencen en <= 2 días o vencidos
│   ├── CatalogView.jsx        # Buscador en tiempo real + lista vertical detallada estilo Goodreads
│   └── SeparatedView.jsx      # Lista editorial de préstamos activos (título, nombre, teléfono)
├── App.jsx                    # Estado de tema ('light' | 'dark'), vista activa y sincronización HTTP
├── index.css                  # Directivas Tailwind, color-scheme y tipografía base
└── main.jsx
```

### Especificación por Vista y Componente

1. **`Header` (Global, permanente y de 2 filas):**
   - **Fila superior:** A la izquierda, título **"Bibliotheque"** en `Lora` grande (`text-3xl sm:text-4xl font-bold`) con emblema de libro abierto y subtítulo discreto. A la derecha, el interruptor en tiempo real de **Modo Claro (`Modo Papel`) / Modo Oscuro (`Modo Nocturno`)**.
   - **Fila inferior:** Barra de navegación **centrada** (`justify-center`) con los botones `GENERAL`, `CATÁLOGO` y `SEPARADOS` (con indicador activo en *Copper* `#BC6C25` / *Light Caramel* `#DDA15E`) junto al botón primario destacado **"+ Agregar libro"** en *Copper*.

2. **`GeneralView` (Vista `GENERAL`):**
   - Consulta `GET /api/loans/upcoming` al montarse y tras crear o devolver préstamos.
   - Muestra tarjetas cálidas con etiquetas semánticas según `dias_restantes` dentro de la paleta:
     - `< 0`: **Vencido** (acento *Copper* `#BC6C25`).
     - `=== 0`: **Vence hoy** (acento *Light Caramel* `#DDA15E`).
     - `1` o `2`: **Próximo a vencer** (`En 1 día` / `En 2 días`, acento *Olive Leaf* `#606C38`).
   - Estado vacío informativo cuando no hay alertas: `"No hay préstamos vencidos ni por vencer en los próximos 2 días"`.

3. **`CatalogView` + `BookDetailModal` + `SeparateBookModal` (Vista `CATÁLOGO` estilo Goodreads):**
   - **Buscador en tiempo real** en la parte superior que filtra instantáneamente por título, autor, SKU, editorial o sección.
   - **Lista vertical detallada de filas horizontales (3 columnas):**
     - **Columna izquierda:** Portada vertical clásica (`aspect-[2/3]`, sombra tipo libro físico y clicable).
     - **Columna central:** Título del libro en `Lora` grande y clicable, Autor destacado debajo, fila limpia con metadatos clave (`Sección`, `Editorial`, `Páginas`, `Publicación` y `SKU`) y enlace para abrir la ficha técnica completa.
     - **Columna derecha:** Insignia `X de Y disponibles` (en *Olive Leaf* `#606C38` cuando hay stock y *Copper* `#BC6C25` cuando está agotado) y botón **"SEPARAR"** en *Copper* debajo (deshabilitado cuando `ejemplares_disponibles === 0`).
   - Al hacer clic en la portada, título o *"Ver ficha técnica completa"*, abre `BookDetailModal` mostrando todos los 10 campos bibliográficos (`portada_url`, `titulo`, `autor`, `fecha_publicacion`, `sku`, `editorial`, `numero_paginas`, `seccion`, `ejemplares_totales`, `ejemplares_disponibles`).
   - Al pulsar **"SEPARAR"** (desde la fila del catálogo o desde `BookDetailModal`), abre `SeparateBookModal` exigiendo los **5 datos obligatorios**: `matricula`, `nombre_solicitante`, `telefono`, `fecha_entrega` y `fecha_devolucion`.

4. **`SeparatedView` + `LoanDetailModal` (Vista `SEPARADOS`):**
   - Consulta `GET /api/loans` y muestra los préstamos activos con `libro_titulo` (en `Lora`), `nombre_solicitante`, `telefono` y acción **"Marcar como devuelto"** en *Copper*.
   - Al hacer clic en cualquier registro, abre `LoanDetailModal` con todos los datos del préstamo y el botón **"Marcar como devuelto"** (`PATCH /api/loans/:id/return`).

---

## 6. Reglas de Negocio Clave y Manejo de Errores

- **Validación de disponibilidad en UI:** Nunca permitir el envío del formulario de separación si `ejemplares_disponibles <= 0`. Tras completar un `POST /api/loans` o un `PATCH /api/loans/:id/return`, volver a consultar los datos del backend para reflejar el stock actualizado inmediatamente.
- **Validación de fechas en cliente:** En el formulario **"SEPARAR"**, prellenar `fecha_entrega` con la fecha local de hoy (`YYYY-MM-DD`) y validar que `fecha_devolucion >= fecha_entrega` antes de enviar la petición.
- **Prevención de envíos duplicados:** Deshabilitar los botones de envío (`Agregar libro`, `SEPARAR`, `Marcar como devuelto`) mientras una petición HTTP esté en curso (`isSubmitting`).
- **Manejo de errores HTTP y CORS:**
  - Todas las respuestas de error del backend siguen el formato `{ "error": "Mensaje" }`. Extraer y mostrar este mensaje en alertas visibles dentro del modal o vista correspondiente.
  - Si `fetch` lanza un error de red (`TypeError: Failed to fetch`), mostrar un aviso claro indicando que no se pudo conectar con el API Gateway en `http://localhost:8000`.
