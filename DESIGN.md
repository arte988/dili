# DESIGN.md — Diseño UX/UI de todas las pantallas de dili (Marketing con IA)

Este archivo define **cómo se ve y se siente cada pantalla**. `SPEC.md` dice qué hace cada pantalla; `DESIGN.md` dice cómo se presenta. **Todo componente visual sigue este archivo.** Si algo choca con `SPEC.md` en contenido o flujo, manda `SPEC.md`; si choca en estilo, manda `DESIGN.md`.

**Objetivo visual:** que en la votación del público la app se vea moderna, limpia y "producto terminado" desde el primer segundo, sin gastar tiempo en detalles. Todo se hace con **Tailwind CSS puro** (sin librerías de componentes, sin shadcn, sin librerías de íconos: usá emojis/SVG inline de pocas líneas).

---

## Índice
1. [Sistema de diseño](#1-sistema-de-diseño)
2. [Elementos compartidos: encabezado, stepper, insignias, estados](#2-elementos-compartidos)
3. [Pantalla: Landing + Login / Registro (`/login`)](#3-pantalla-landing--login--registro-login)
4. [Pantalla: Lista de proyectos (`/`)](#4-pantalla-lista-de-proyectos-)
5. [Pantalla: Nuevo proyecto (modal del negocio)](#5-pantalla-nuevo-proyecto-modal-del-negocio)
6. [Pantalla: Dashboard del proyecto + Paso 1 Investigación (`/proyecto/:id`)](#6-pantalla-dashboard-del-proyecto--paso-1-investigación-proyectoid)
7. [Pantalla: Paso 2 Estrategias](#7-pantalla-paso-2-estrategias)
8. [Pantalla: Paso 3 Calendario de contenido](#8-pantalla-paso-3-calendario-de-contenido)
9. [Pantalla: Detalle del copy (panel lateral)](#9-pantalla-detalle-del-copy-panel-lateral)
10. [Estados de carga, error y vacío (resumen)](#10-estados-de-carga-error-y-vacío-resumen)
11. [Consejos de demo y pitch](#11-consejos-de-demo-y-pitch)
12. [Checklist visual antes de la demo](#12-checklist-visual-antes-de-la-demo)

Dentro de la sección 1: [1.1 Marca y logos](#11-marca-y-logos) · [1.2 Paleta de colores](#12-paleta-de-colores) · [1.8 Stepper de 3 pasos](#18-stepper-de-3-pasos) · [1.9 Insignias](#19-insignias-badges)

---

## 1. Sistema de diseño

### 1.1 Marca y logos
La app se llama **dili** (siempre en minúscula). Tagline de marca: **"dili · Marketing con IA"**. El logo es un **trazo negro continuo (monoline)** que dibuja un corazón y se une con la palabra "dili" en cursiva. Toda la interfaz sale de ahí: **elegante, minimalista, mucho espacio en blanco, negro como color principal y un solo color de acento**.

Los archivos del logo vienen en este paquete en `assets/brand/`. **Codex los copia a `public/brand/`** en la app (Vite sirve `public/` en la raíz, así que se usan como `/brand/<archivo>`).

| Archivo en `assets/brand/` | Versión | Dónde se usa |
|---|---|---|
| `dili-horizontal-opcion1.svg` | negra | **Encabezado / navbar** de la app (lista de proyectos, dashboard), sobre fondo claro. Alto ~32 px desktop, ~28 px celular. |
| `dili-horizontal-opcion1-blanco.svg` | blanca | Mismo encabezado si el fondo es oscuro (pie oscuro, modo oscuro, sección negra). |
| `dili-combinado-1.svg` | negra | **Hero del login / landing** (`/login`): logo grande arriba del título. Ancho ~280–360 px desktop, ~220 px celular. |
| `dili-combinado-1-blanco.svg` | blanca | Hero o pantalla de carga si el fondo es negro/oscuro. |
| `dili-simbolo.svg` | negra (solo el corazón con el lazo) | **Favicon** de la pestaña y **ícono de la app**. También como marca pequeña en estados vacíos o de carga. |
| `dili-horizontal-opcion1.png` | negra, fondo transparente | Respaldo para lugares que no aceptan SVG (imagen de vista previa al compartir, diapositivas del pitch). |

Reglas del logo:
- **No** cambiar colores, proporciones ni grosor del trazo; **no** agregar sombras ni efectos.
- Dejar aire alrededor: mínimo la altura del corazón del símbolo.
- Usar la versión blanca **solo** sobre fondos oscuros (`#111111` o más oscuros).
- En el encabezado el logo es clickeable y lleva a la lista de proyectos.
- `<title>` de la pestaña: **dili**. Favicon: `public/brand/dili-simbolo.svg` (`<link rel="icon" type="image/svg+xml" href="/brand/dili-simbolo.svg" />`).

### 1.2 Paleta de colores
Base: **negro tinta del logo (`#111111`)** sobre **blanco cálido**. Un solo acento: **rosa palo / terracota suave (`#C9737A`)**, que recuerda al corazón del logo sin competir con el trazo negro. El modo oscuro es **opcional** (solo si sobra tiempo después del minuto 75).

| Uso | Claro (por defecto) | Oscuro (opcional) | Tailwind sugerido |
|---|---|---|---|
| Tinta / principal (botones, texto fuerte, stepper completado) | `#111111` | `#F5F2EE` | `bg-[#111111]` / `text-[#111111]` |
| Tinta hover | `#2B2B2B` | `#FFFFFF` | `hover:bg-[#2B2B2B]` |
| **Acento** (detalles de IA, paso activo, foco, enlaces) | `#C9737A` | `#E39AA0` | `bg-[#C9737A]` |
| Acento hover | `#B35F67` | `#EBB0B5` | — |
| Acento suave (fondos de insignias, hover de tarjetas) | `#F8ECEC` | `#3A2426` | `bg-[#F8ECEC]` |
| Acento texto sobre fondo suave | `#8E4149` | `#F3C9CC` | `text-[#8E4149]` |
| Fondo de la app | `#FAF9F7` (blanco cálido) | `#111111` | `bg-[#FAF9F7]` |
| Superficie (tarjetas, modales) | `#FFFFFF` | `#1A1A1A` | `bg-white` |
| Borde | `#E7E3DE` | `#2C2C2C` | `border-[#E7E3DE]` |
| Texto principal | `#111111` | `#F5F2EE` | `text-[#111111]` |
| Texto secundario | `#6B6661` | `#A8A29E` | `text-[#6B6661]` |

**Colores de estado** (solo para comunicar estado, no son colores de marca):

| Uso | Claro | Oscuro |
|---|---|---|
| Éxito | `#2F7D4F` | `#5FBF84` |
| Advertencia / "Datos de ejemplo" | `#B7791F` | `#E0B15A` |
| Error | `#C0392B` | `#F08080` |
| Info / "Reutilizado" (caché) | `#3B6E8F` | `#7FB3D5` |

**Canales (chips del calendario y etiquetas):** versiones apagadas para que combinen con el logo negro.

| Canal | Fondo chip | Texto chip | Ícono |
|---|---|---|---|
| Instagram | `#F6E6EA` | `#8E3B57` | 📸 |
| TikTok | `#111111` | `#FFFFFF` (detalle cian `#7FDDE6` opcional) | 🎵 |
| WhatsApp | `#E4EFE6` | `#2F6B45` | 💬 |

**Sin degradados de marca.** El estilo es de línea: bordes finos, mucho aire, negro y blanco. Si se quiere un toque en el hero, usar una línea fina curva en el color acento (como el trazo del logo) dibujada con un SVG simple; si no da tiempo, omitir.

**Configurar colores en Tailwind** (opcional, ahorra repetir hex):
- Tailwind v4 en `src/index.css`:
```css
@import "tailwindcss";
@theme {
  --color-ink: #111111;
  --color-accent: #C9737A;
  --color-accent-soft: #F8ECEC;
  --color-paper: #FAF9F7;
  --color-line: #E7E3DE;
}
```
Así se usan `bg-ink`, `text-accent`, `bg-accent-soft`, `bg-paper`, `border-line`. Si no funciona a la primera, usar los valores arbitrarios `bg-[#111111]`, `text-[#C9737A]`, etc.

### 1.3 Tipografía
- **Fuente:** `Inter` (Google Fonts) con fallback `system-ui, -apple-system, "Segoe UI", sans-serif`. Si no hay internet para cargarla, quedate con `system-ui`: se ve bien igual.
- **El nombre "dili" no se escribe con fuente:** siempre se usa el archivo del logo (1.1). Si en algún texto aparece la marca, va en minúscula: "dili".
- Escala (mobile → desktop):

| Elemento | Tamaño | Peso |
|---|---|---|
| Título hero (landing/login) | `text-4xl` → `text-6xl` | `font-bold tracking-tight` |
| Título de página | `text-2xl` → `text-3xl` | `font-bold` |
| Título de tarjeta/sección | `text-lg` | `font-semibold` |
| Texto normal | `text-base` | `font-normal` |
| Texto secundario, ayudas | `text-sm` | `text-[#6B6661]` |
| Insignias y etiquetas | `text-xs` | `font-medium` |

### 1.4 Espaciado, radios y sombras
- **Grilla de 4 px:** usar `gap-2`, `gap-4`, `gap-6`, `p-4`, `p-6`. Dentro de tarjetas: `p-4` en celular, `p-6` en desktop.
- **Radios:** botones e inputs `rounded-xl`; tarjetas y paneles `rounded-2xl`; modales `rounded-3xl` (en celular `rounded-t-3xl` abajo pegado); insignias y chips `rounded-full`.
- **Sombras:** mínimas, estilo línea. Tarjetas `border border-[#E7E3DE]` (sin sombra o `shadow-sm` muy suave); al pasar el mouse `hover:shadow-md transition`; modales `shadow-xl`.
- **Estética monoline:** preferir bordes finos de 1 px y espacio en blanco antes que sombras o degradados.
- **Ancho máximo de contenido:** `max-w-6xl mx-auto px-4 md:px-6`.

### 1.5 Botones
| Tipo | Estilo Tailwind |
|---|---|
| **Principal** (1 por pantalla) | `bg-[#111111] hover:bg-[#2B2B2B] text-white font-semibold rounded-xl px-5 py-3 transition active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed` |
| **Principal "IA"** (Investigar, Generar…) | igual que principal (negro) + ícono ✨ a la izquierda; opcional: un punto o subrayado fino en acento `#C9737A` |
| **Secundario** | `bg-white border border-[#111111] text-[#111111] hover:bg-[#F8ECEC] rounded-xl px-4 py-2.5` |
| **Fantasma / enlace** | `text-[#111111] underline-offset-4 hover:underline decoration-[#C9737A] decoration-2` |
| **Peligro** (solo confirmar regenerar) | `bg-red-600 text-white rounded-xl` |

- Altura mínima táctil **44 px** (`py-3`).
- Mientras carga: deshabilitado + spinner pequeño + texto que cambia (ej. "Investigando…").

### 1.6 Tarjetas
- `bg-white rounded-2xl border border-[#E7E3DE] p-4 md:p-6`.
- Encabezado de tarjeta: ícono en círculo suave + título. Ej.: `📈 Tendencias`, `🏆 Competidores`, `🔎 Búsquedas populares`, `💡 Insights clave`, `🎯 Posicionamiento`, `🗣 Tono de voz`, `📣 Canales recomendados`, `💬 Mensajes clave`.
- **Tarjeta destacada** (resultado principal, ej. posicionamiento): borde negro fino `border border-[#111111] rounded-2xl bg-white` y una línea corta de acento arriba del título (`h-[2px] w-10 bg-[#C9737A]`). Sin degradados.

### 1.7 Campos de formulario
- `w-full rounded-xl border border-[#D6D1CB] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#C9737A]/40 focus:border-[#111111]`.
- Etiqueta arriba (`text-sm font-medium`), texto de ayuda debajo (`text-xs text-slate-500`).
- Error: borde `border-red-400` + mensaje `text-sm text-red-600` debajo del campo.

### 1.8 Stepper de 3 pasos
```
Desktop:   ( ✓ )━━━━━━━━( 2 )━━━━━━━━( 🔒 )
        Investigación    Estrategias    Calendario

Celular:  ( ✓ )━━( 2 )━━( 🔒 )          ← solo círculos; debajo del activo: "Paso 2 de 3 · Estrategias"
```
| Estado | Círculo | Línea que llega | Texto |
|---|---|---|---|
| **Completado** | `bg-[#111111] text-white` con ✓ | `bg-[#111111]` | `text-[#111111]` |
| **Activo** | `bg-white border-2 border-[#C9737A] text-[#C9737A]` + anillo `ring-4 ring-[#F8ECEC]` | gris | `font-semibold text-[#111111]` |
| **Bloqueado** | `bg-[#F1EEEA] text-[#A8A29E]` con 🔒 | `bg-[#E7E3DE]` | `text-[#A8A29E]`, no clickeable |

- Los pasos completados y el activo **se pueden clickear** para navegar; los bloqueados no (tooltip o aviso: "Primero generá la investigación").
- Transición suave al cambiar de paso: `transition-all duration-300`.
- En celular, la línea conectora puede ser más corta; que no se corte el texto.

### 1.9 Insignias (badges)
| Insignia | Estilo | Cuándo |
|---|---|---|
| ⚡ "Reutilizado de una investigación anterior (similitud 92%)" | `bg-sky-50 text-sky-700 border border-sky-200 rounded-full px-3 py-1 text-xs` | `from_cache = true` |
| ⚠️ "Datos de ejemplo" | `bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-3 py-1 text-xs` | `is_mock = true` |
| "Borrador" | `bg-slate-100 text-slate-600` | estado de pieza |
| "Aprobado" | `bg-blue-50 text-blue-700` | estado de pieza |
| "Publicado" | `bg-[#E4EFE6] text-[#2F6B45]` | estado de pieza |
| "● En vivo" | `bg-white border border-[#E7E3DE] text-[#111111]` con puntito en acento `bg-[#C9737A] animate-pulse` | Realtime conectado |

### 1.10 Responsive (mobile-first)
- Diseñá primero para **celular (360–430 px)** y después ampliá con `md:` (≥ 768 px) y `lg:` (≥ 1024 px).
- Tarjetas de resultados: 1 columna en celular, 2 en `md:`, 3 en `lg:`.
- Calendario mensual: solo en `md:` o más; en celular se muestra por defecto la **vista lista**.
- Panel de detalle: en celular es una **hoja desde abajo** (bottom sheet) a pantalla completa; en desktop es un **panel lateral derecho** de ~420 px.
- Botones principales: ancho completo en celular (`w-full`), automático en desktop.

### 1.11 Movimiento
- Poco y rápido: `transition` de 150–300 ms en hover y cambios de estado.
- Aparición de resultados: `animate-fade-in` (si no hay, basta con que aparezcan sin animación).
- Skeletons con `animate-pulse`.
- Respetar `motion-reduce:` si es fácil; si no, no perder tiempo.

### 1.12 Íconos
Emojis o SVG inline pequeños. No instalar librerías de íconos (ahorra tiempo y peso).

---

## 2. Elementos compartidos

### 2.1 Encabezado de la app (`AppHeader`)
```
┌──────────────────────────────────────────────────────────────┐
│ [logo horizontal dili]    Pupusería La Bendición  [Salir]    │
└──────────────────────────────────────────────────────────────┘
```
- Sticky arriba (`sticky top-0 backdrop-blur bg-white/80 border-b border-[#E7E3DE] z-20`).
- Izquierda: **logo horizontal** `dili-horizontal-opcion1.svg` (alto ~32 px; en celular ~28 px), click → lista de proyectos. En los wireframes aparece como "✦ dili" o "[logo horizontal dili]" solo para ubicarlo.
- Derecha: correo del usuario (oculto en celular) + botón "Cerrar sesión" secundario pequeño.

### 2.2 Skeletons
- Bloques `bg-slate-200/70 rounded-lg animate-pulse` con la forma del contenido real (título, 3 líneas, chips), no un spinner solo en el centro.
- Siempre acompañados de un texto que explique qué pasa: "Analizando tu mercado…".

### 2.3 Toasts (avisos breves)
- Abajo al centro en celular, abajo a la derecha en desktop.
- `bg-slate-900 text-white rounded-xl px-4 py-2 shadow-lg`, desaparecen en 2–3 s.
- Usos: "Copiado ✓", "Actualizado en vivo", "Imagen subida".

---

## 3. Pantalla: Landing + Login / Registro (`/login`)

**Propósito:** primera impresión para el público que vota y entrada a la app. Combina un **hero** con la promesa del producto y el formulario de acceso en la misma pantalla. (No hace falta una ruta landing separada.)

**Wireframe desktop:**
```
┌────────────────────────────────────┬──────────────────────────────┐
│ [logo combinado dili]              │                              │
│                                    │  ┌────────────────────────┐  │
│                                    │  │ Iniciar sesión | Crear │  │
│ De tu nicho a un mes de            │  │        cuenta          │  │
│ contenido, en minutos.             │  │ Correo                 │  │
│                                    │  │ [____________________] │  │
│ Investigá tu mercado, armá tu      │  │ Contraseña             │  │
│ estrategia y publicá en Instagram, │  │ [____________________] │  │
│ TikTok y WhatsApp con IA.          │  │ [    Ingresar  →    ]  │  │
│                                    │  └────────────────────────┘  │
│                                    │                              │
│ (1) Investigación → (2)            │                              │
│ Estrategias → (3) Calendario       │  Hecho con Supabase          │
│                                    │                              │
│  [vista previa difuminada del      │                              │
│   calendario con chips de color]   │                              │
└────────────────────────────────────┴──────────────────────────────┘
Fondo: blanco cálido `#FAF9F7` liso; como mucho, una línea curva fina en acento `#C9737A` (como el trazo del logo).
```

**Wireframe celular:**
```
┌─────────────────────────┐
│    [logo combinado]     │
│                         │
│ De tu nicho a un mes    │
│ de contenido, en        │
│ minutos.                │
│                         │
│ (1)→(2)→(3)             │
│                         │
│ ┌─────────────────────┐ │
│ │ Iniciar | Crear cta │ │
│ │ Correo [_________]  │ │
│ │ Contraseña [_____]  │ │
│ │ [    Ingresar    ]  │ │
│ └─────────────────────┘ │
└─────────────────────────┘
```

**Componentes clave:**
- **Logo combinado** `dili-combinado-1.svg` grande arriba del título (en celular también arriba, centrado).
- Hero: título grande + subtítulo + mini stepper de 3 pasos con íconos (🔎 Investigación · 🎯 Estrategias · 📅 Calendario).
- Vista previa decorativa del calendario (opcional, solo si sobra tiempo): tarjetas flotantes con chips de Instagram/TikTok/WhatsApp.
- Tarjeta del formulario: pestañas **Iniciar sesión / Crear cuenta**, campos correo y contraseña, botón principal.
- Pie: "Hecho con Supabase · Supabase Builder Day San Salvador" (ayuda al pitch).

**CTA principal:** "Ingresar" (o "Crear cuenta" en la otra pestaña).

**Estados:**
- Cargando (enviando): botón deshabilitado con spinner "Ingresando…".
- Error: mensaje debajo del botón.
- Si ya hay sesión: redirige a la lista de proyectos (spinner pequeño de pantalla completa mientras se verifica).

**Microcopy:**
- Título: **"De tu nicho a un mes de contenido, en minutos."**
- Subtítulo: "Investigá tu mercado, armá tu estrategia y publicá en Instagram, TikTok y WhatsApp con IA."
- Pestañas: "Iniciar sesión" · "Crear cuenta"
- Botones: "Ingresar" / "Crear mi cuenta"
- Errores: "Correo o contraseña incorrectos." · "La contraseña debe tener al menos 6 caracteres." · "Ese correo ya tiene una cuenta. Iniciá sesión."
- Ayuda debajo de contraseña (registro): "Mínimo 6 caracteres."

---

## 4. Pantalla: Lista de proyectos (`/`)

**Propósito:** ver los negocios/proyectos del usuario, abrir uno o crear uno nuevo.

**Wireframe desktop:**
```
┌──────────────────────────────────────────────────────────────┐
│ ✦ dili                                     👤 Cerrar sesión  │
├──────────────────────────────────────────────────────────────┤
│  Mis proyectos                         [ + Nuevo proyecto ]  │
│  Elegí un negocio o creá uno nuevo.                          │
│                                                              │
│  ┌────────────────┐ ┌────────────────┐ ╭╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╮    │
│  │ 🌮 Pupusería   │ │ 💻 GhifSol.    │ ╎                ╎    │
│  │ La Bendición   │ │                │ ╎                ╎    │
│  │ pupusas ...    │ │ software ...   │ ╎      +         ╎    │
│  │ ●●○ Paso 2/3   │ │ ●●● Paso 3/3   │ ╎    Nuevo       ╎    │
│  │ 10 dic 2026    │ │ 9 dic 2026     │ ╎   proyecto     ╎    │
│  └────────────────┘ └────────────────┘ ╰╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╯    │
└──────────────────────────────────────────────────────────────┘
```

**Wireframe celular:**
```
┌─────────────────────────┐
│ ✦ dili       👤         │
├─────────────────────────┤
│ Mis proyectos           │
│ ┌─────────────────────┐ │
│ │ 🌮 Pupusería La     │ │
│ │    Bendición        │ │
│ │ ●●○ Paso 2 de 3  →  │ │
│ └─────────────────────┘ │
│ ┌─────────────────────┐ │
│ │ 💻 GhifSoluciones   │ │
│ │ ●●● Paso 3 de 3  →  │ │
│ └─────────────────────┘ │
│                         │
│ [ + Nuevo proyecto ]    │  ← fijo abajo, ancho completo
└─────────────────────────┘
```

**Componentes clave:**
- Título "Mis proyectos" + botón principal "+ Nuevo proyecto".
- Grilla de tarjetas `ProjectCard`: inicial del negocio en círculo negro con letra blanca (o fondo acento suave con letra negra), nombre, nicho (1 línea, truncado), **mini progreso de 3 puntos** (●●○) + texto "Paso X de 3", fecha.
- La tarjeta completa es clickeable (`hover:-translate-y-0.5 hover:shadow-md transition cursor-pointer`).
- Tarjeta punteada "+ Nuevo proyecto" al final de la grilla (desktop).

**CTA principal:** "+ Nuevo proyecto".

**Estados:**
- Cargando: 3 tarjetas skeleton.
- Vacío: ilustración simple (emoji 🚀 grande) + texto + botón.
- Error al cargar: tarjeta de error con "Reintentar".

**Microcopy:**
- Subtítulo: "Elegí un negocio o creá uno nuevo."
- Vacío: **"Todavía no tenés proyectos. Creá el primero con tu nicho."** + botón "Crear mi primer proyecto".
- Error: "No pudimos cargar tus proyectos." + "Reintentar".
- Progreso: "Paso 1 de 3 · Investigación", "Paso 2 de 3 · Estrategias", "Paso 3 de 3 · Calendario".

---

## 5. Pantalla: Nuevo proyecto (modal del negocio)

**Propósito:** capturar los datos del negocio (nombre, nicho o producto, descripción) para crear el proyecto y pasar directo al paso 1. Es un **modal** abierto desde la lista de proyectos (no una ruta aparte). Un solo paso, rápido para la demo.

**Wireframe desktop:**
```
            ▒▒▒▒▒▒▒ fondo oscurecido (bg-slate-900/50 backdrop-blur-sm) ▒▒▒▒▒▒
            ┌────────────────────────────────────────────┐
            │  Nuevo proyecto                        ✕   │
            │  Contanos de tu negocio y la IA hace       │
            │  el resto.                                 │
            │                                            │
            │  Nombre del negocio                        │
            │  [ Pupusería La Bendición              ]   │
            │                                            │
            │  Nicho o producto                          │
            │  [ pupusas artesanales a domicilio en  ]   │
            │  [ San Salvador                        ]   │
            │  Entre más específico, mejor el resultado. │
            │                                            │
            │  Descripción (opcional)                    │
            │  [                                      ]  │
            │                                            │
            │  Probar con: [🌮 Pupusería] [💻 Software]  │
            │                                            │
            │           [ Cancelar ] [ Crear proyecto → ]│
            └────────────────────────────────────────────┘
```

**Wireframe celular (hoja desde abajo):**
```
┌─────────────────────────┐
│         ─────           │  ← manija
│ Nuevo proyecto      ✕   │
│ Nombre del negocio      │
│ [___________________]   │
│ Nicho o producto        │
│ [___________________]   │
│ Descripción (opcional)  │
│ [___________________]   │
│ Probar con: [🌮] [💻]   │
│ [ Crear proyecto → ]    │
└─────────────────────────┘
```

**Componentes clave:**
- Modal `rounded-3xl max-w-lg`; en celular bottom sheet.
- 3 campos según `SPEC.md`: nombre del negocio, nicho o producto, descripción opcional.
- **Chips de ejemplo** ("Probar con:"): al clickear rellenan los campos con el negocio de demo. Muy útil para la votación.
- Cerrar con ✕, con "Cancelar" o con la tecla Esc.

**CTA principal:** "Crear proyecto →" (crea y navega al dashboard del proyecto, paso 1).

**Estados:**
- Guardando: botón deshabilitado "Creando…".
- Validación: nombre y nicho obligatorios.
- Error al guardar: mensaje debajo de los botones.

**Microcopy:**
- Subtítulo: "Contanos de tu negocio y la IA hace el resto."
- Placeholder nombre: "Ej. Pupusería La Bendición"
- Placeholder nicho: "Ej. pupusas artesanales a domicilio en San Salvador"
- Ayuda nicho: "Entre más específico, mejor el resultado."
- Validación: "Escribí el nombre de tu negocio." · "Contanos tu nicho o producto."
- Error: "No pudimos crear el proyecto. Intentá de nuevo."

---

## 6. Pantalla: Dashboard del proyecto + Paso 1 Investigación (`/proyecto/:id`)

**Propósito:** es la pantalla central. Arriba, el encabezado del proyecto y el **stepper de 3 pasos**; abajo, el panel del paso activo. Esta sección describe el **Paso 1: Investigación de mercado**.

**Wireframe desktop:**
```
┌──────────────────────────────────────────────────────────────┐
│ ✦ dili                      ← Proyectos  👤 Cerrar sesión    │
├──────────────────────────────────────────────────────────────┤
│  🌮 Pupusería La Bendición                                   │
│  pupusas artesanales a domicilio en San Salvador             │
│                                                              │
│       ( 1 )━━━━━━━━━━━━( 🔒 )━━━━━━━━━━━━( 🔒 )              │
│    Investigación        Estrategias        Calendario        │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ Nicho: [ pupusas artesanales a domicilio en SS  ]      │  │
│  │                               [ ✨ Investigar ]        │  │
│  └────────────────────────────────────────────────────────┘  │
│                                                              │
│  ⚡ Reutilizado de una investigación anterior (similitud 92%)│
│  Resumen: …texto corto…                                      │
│                                                              │
│  ┌────────────────┐ ┌────────────────┐ ┌────────────────┐    │
│  │ 📈 Tendencias  │ │ 🏆 Competidores│ │ 🔎 Búsquedas   │    │
│  │ • …            │ │ • nombre       │ │   populares    │    │
│  │   …            │ │   bien: …      │ │ [chip] [chip]  │    │
│  │ • …            │ │   oport.: …    │ │ [chip] [chip]  │    │
│  └────────────────┘ └────────────────┘ └────────────────┘    │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ 💡 Insights clave   • …   • …   • …                    │  │
│  └────────────────────────────────────────────────────────┘  │
│                                  [ Generar estrategia → ]    │
└──────────────────────────────────────────────────────────────┘
```

**Wireframe celular:**
```
┌─────────────────────────┐
│ ✦ dili         ←   👤   │
│ 🌮 Pupusería La         │
│    Bendición            │
│  ( 1 )━━( 🔒 )━━( 🔒 )  │
│  Paso 1 de 3 ·          │
│  Investigación          │
│ ┌─────────────────────┐ │
│ │ Nicho [__________]  │ │
│ │ [ ✨ Investigar ]   │ │
│ └─────────────────────┘ │
│ ⚡ Reutilizado (92%)    │
│ ┌─────────────────────┐ │
│ │ 📈 Tendencias       │ │
│ └─────────────────────┘ │
│ ┌─────────────────────┐ │
│ │ 🏆 Competidores     │ │
│ └─────────────────────┘ │
│ ┌─────────────────────┐ │
│ │ 🔎 Búsquedas        │ │
│ │ [chip] [chip] [chip]│ │
│ └─────────────────────┘ │
│ ┌─────────────────────┐ │
│ │ 💡 Insights clave   │ │
│ └─────────────────────┘ │
│ [ Generar estrategia →] │
└─────────────────────────┘
```

**Componentes clave:**
- Encabezado del proyecto: emoji del negocio, nombre (`text-2xl font-bold`), nicho en secundario, enlace "← Proyectos".
- `Stepper` (ver 1.8).
- Barra de nicho editable + botón "✨ Investigar" (principal IA).
- **Insignia de caché** ("⚡ Reutilizado de una investigación anterior (similitud XX%)") e insignia "⚠️ Datos de ejemplo". Si vienen las dos, mostrar ambas una al lado de la otra.
- Resumen de la investigación (párrafo) arriba de las tarjetas.
- Tarjetas: 📈 Tendencias (título en negrita + descripción), 🏆 Competidores (nombre + "Qué hace bien" + "Oportunidad" con etiquetas pequeñas), 🔎 Búsquedas populares (chips `rounded-full bg-slate-100`), 💡 Insights clave (3 viñetas con ✓ verde) a lo ancho.

**Indicador de caché (importante para el pitch):**
- Mostrarlo **arriba de los resultados**, visible sin hacer scroll.
- Agregar a la derecha, en secundario: "Respuesta instantánea sin volver a llamar a la IA · pgvector".
- Animación sutil de aparición para que el público lo note.

**CTA principal:**
- Antes de investigar: "✨ Investigar".
- Con resultados: **"Generar estrategia →"** (lleva al paso 2 y lanza la generación).
- Secundario pequeño: "Volver a investigar" (enlace).

**Estados:**
- **Inicial (sin investigación):** tarjeta centrada con emoji 🔎, texto y botón.
- **Cargando:** la barra de nicho se deshabilita; **skeleton de 3 tarjetas** + texto rotativo: "Analizando tu mercado…" → "Buscando tendencias…" → "Revisando competidores…".
- **Con resultados:** tarjetas + insignias.
- **Error:** tarjeta roja suave con "Reintentar".

**Microcopy:**
- Inicial: "Empezá investigando tu mercado." / "La IA busca tendencias, competidores y lo que la gente busca sobre tu nicho."
- Carga: "Analizando tu mercado…"
- Caché: **"⚡ Reutilizado de una investigación anterior (similitud 92%)"**
- Mock: "⚠️ Datos de ejemplo"
- Error: "No pudimos completar la investigación." + "Reintentar"
- Botones: "✨ Investigar" · "Investigando…" · "Generar estrategia →"

---

## 7. Pantalla: Paso 2 Estrategias

**Propósito:** mostrar la estrategia generada a partir de la investigación: posicionamiento, tono de voz, canales recomendados y mensajes clave.

**Wireframe desktop:**
```
┌──────────────────────────────────────────────────────────────┐
│  🌮 Pupusería La Bendición                                   │
│       ( ✓ )━━━━━━━━━━━━( 2 )━━━━━━━━━━━━( 🔒 )               │
│    Investigación        Estrategias        Calendario        │
│                                                              │
│  ▸ Investigación usada (ver resumen)                         │
│                                                              │
│  ┌════════════════════════════════════════════════════════┐  │
│  ║ 🎯 Posicionamiento                          (destacada)║  │
│  ║ "La pupusería artesanal que llega calientita a tu casa"║  │
│  ║ Propuesta de valor: …                                  ║  │
│  ║ Diferenciadores: [chip] [chip] [chip]                  ║  │
│  └════════════════════════════════════════════════════════┘  │
│  ┌──────────────────────────┐ ┌──────────────────────────┐   │
│  │ 🗣 Tono de voz            │ │ 📣 Canales recomendados  │   │
│  │ Cercano, salvadoreño…    │ │ 📸 Instagram  ● Alta     │   │
│  │ ✓ Sí: "casero"           │ │    por qué…              │   │
│  │ ✗ No: "producto"         │ │ 💬 WhatsApp   ● Alta     │   │
│  │ Ejemplo: "…"             │ │ 🎵 TikTok     ● Media    │   │
│  └──────────────────────────┘ └──────────────────────────┘   │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ 💬 Mensajes clave  "…"   "…"   "…"                     │  │
│  └────────────────────────────────────────────────────────┘  │
│                                     [ Crear calendario → ]   │
└──────────────────────────────────────────────────────────────┘
```

**Wireframe celular:**
```
┌─────────────────────────┐
│  ( ✓ )━━( 2 )━━( 🔒 )   │
│  Paso 2 de 3 ·          │
│  Estrategias            │
│ ▸ Investigación usada   │
│ ┌─────────────────────┐ │
│ │ 🎯 Posicionamiento  │ │
│ └─────────────────────┘ │
│ ┌─────────────────────┐ │
│ │ 🗣 Tono de voz       │ │
│ └─────────────────────┘ │
│ ┌─────────────────────┐ │
│ │ 📣 Canales          │ │
│ └─────────────────────┘ │
│ ┌─────────────────────┐ │
│ │ 💬 Mensajes clave   │ │
│ └─────────────────────┘ │
│ [ Crear calendario → ]  │
└─────────────────────────┘
```

**Componentes clave:**
- **Resumen colapsable** de la investigación usada: `<details>` nativo estilizado, cerrado por defecto, con ícono ▸/▾. Muestra tendencias e insights en pocas líneas. Refuerza la idea de "pasos conectados".
- **Posicionamiento** como **tarjeta destacada** con borde negro fino y línea corta de acento (1.6) y la declaración en `text-xl md:text-2xl font-semibold` entre comillas.
- **Tono de voz:** descripción + dos listas "Sí decimos" (✓ verde) y "No decimos" (✗ rojo) + frase de ejemplo en cursiva dentro de un bloque `bg-slate-50 rounded-xl p-3` tipo cita.
- **Canales recomendados:** una mini tarjeta por canal con ícono y color del canal (1.2) + insignia de prioridad (Alta = negro, Media = acento `#C9737A`, Baja = gris) + por qué + ideas de contenido como chips.
- **Mensajes clave:** frases en tarjetitas o como comillas grandes.

**CTA principal:**
- Sin estrategia: "✨ Generar estrategia".
- Con estrategia: **"Crear calendario →"**.

**Estados:**
- **Sin estrategia** (se llegó sin autogenerar): tarjeta centrada 🎯 + botón.
- **Cargando:** skeleton de la tarjeta destacada + 2 tarjetas + "Diseñando tu estrategia con base en la investigación…".
- **Con resultados.**
- **Error:** "Primero generá la investigación" (si el backend responde 400) o error genérico con "Reintentar".

**Microcopy:**
- Colapsable: "▸ Investigación usada (ver resumen)"
- Carga: "Diseñando tu estrategia con base en la investigación…"
- Error 400: "Primero generá la investigación." + botón "Ir a Investigación"
- Error genérico: "No pudimos generar la estrategia." + "Reintentar"
- Etiquetas tono: "Sí decimos" · "No decimos" · "Así sonaría:"
- Botones: "✨ Generar estrategia" · "Generando…" · "Crear calendario →"

---

## 8. Pantalla: Paso 3 Calendario de contenido

**Propósito:** mostrar las piezas de contenido para Instagram, TikTok y WhatsApp en un calendario con fecha y estado, actualizado en vivo (Realtime).

**Wireframe desktop (vista calendario):**
```
┌────────────────────────────────────────────────────────────────────┐
│       ( ✓ )━━━━━━━━━━━━( ✓ )━━━━━━━━━━━━( 3 )                      │
│    Investigación        Estrategias        Calendario              │
│                                                                    │
│ Semanas: ( 2 ) ( 4 )    [ ✨ Generar contenido ]   ● En vivo       │
│ ( Calendario | Lista )         ◀ Diciembre 2026 ▶                  │
│                                                                    │
│  ┌──────┬──────┬──────┬──────┬──────┬──────┬──────┐                │
│  │ Lun  │ Mar  │ Mié  │ Jue  │ Vie  │ Sáb  │ Dom  │                │
│  ├──────┼──────┼──────┼──────┼──────┼──────┼──────┤                │
│  │      │  1   │  2   │  3   │  4   │  5   │  6   │                │
│  │      │      │      │      │      │      │      │                │
│  ├──────┼──────┼──────┼──────┼──────┼──────┼──────┤                │
│  │  7   │  8   │  9   │ 10   │ 11   │ 12   │ 13   │                │
│  │[📸IG]│      │[💬WA]│[🎵TT]│      │[📸IG]│      │                │
│  ├──────┼──────┼──────┼──────┼──────┼──────┼──────┤                │
│  │ 14 … │      │      │      │      │      │      │                │
│  └──────┴──────┴──────┴──────┴──────┴──────┴──────┘                │
│  Leyenda: [📸 Instagram] [🎵 TikTok] [💬 WhatsApp]                 │
└────────────────────────────────────────────────────────────────────┘
```

**Wireframe celular (vista lista por defecto):**
```
┌─────────────────────────┐
│  ( ✓ )━━( ✓ )━━( 3 )    │
│  Paso 3 de 3 ·          │
│  Calendario             │
│ Semanas (2)(4)          │
│ [ ✨ Generar contenido ]│
│ ● En vivo               │
│ ── Lunes 7 dic ───────  │
│ ┌─────────────────────┐ │
│ │ 📸 Instagram · Post │ │
│ │ Pupusas recién…     │ │
│ │ ● Borrador       →  │ │
│ └─────────────────────┘ │
│ ── Miércoles 9 dic ───  │
│ ┌─────────────────────┐ │
│ │ 💬 WhatsApp · Estado│ │
│ │ ● Aprobado       →  │ │
│ └─────────────────────┘ │
└─────────────────────────┘
```

**Componentes clave:**
- Barra de acciones: selector segmentado **2 / 4 semanas**, botón "✨ Generar contenido", insignia "● En vivo" (Realtime), toggle **Calendario | Lista**.
- Navegación de mes: "◀ Diciembre 2026 ▶".
- **Calendario mensual** propio con CSS grid de 7 columnas (lunes a domingo). Celdas con borde fino `border-slate-100`, día de hoy con círculo `bg-[#111111] text-white` en el número, días de otro mes en `text-slate-300`.
- **Chip de pieza (`ContentCard`):** color del canal + ícono + título corto truncado. Punto o borde izquierdo según estado (borrador gris, aprobado azul, publicado esmeralda). Hover: leve elevación. Click → abre detalle.
- Si hay más de 2 piezas en un día: mostrar 2 y "+1 más".
- **Vista lista:** agrupada por día con encabezado de fecha; tarjetas con canal, formato, título, insignia de estado y flecha →.

**CTA principal:**
- Sin piezas: "✨ Generar contenido".
- Con piezas: secundario "Regenerar" (pide confirmación si hay piezas aprobadas o publicadas).

**Estados:**
- **Vacío:** tarjeta centrada 📅 + texto + selector de semanas + botón.
- **Cargando:** skeleton del calendario (celdas con chips grises pulsando) + "Escribiendo tus publicaciones para Instagram, TikTok y WhatsApp…".
- **Con piezas.**
- **Aviso Realtime:** toast "Actualizado en vivo" cuando llega un cambio de otra pestaña.
- **Error:** mensaje + "Reintentar".

**Microcopy:**
- Vacío: "Todavía no hay contenido." / "Generá tu calendario con publicaciones listas para Instagram, TikTok y WhatsApp."
- Carga: "Escribiendo tus publicaciones para Instagram, TikTok y WhatsApp…"
- Confirmación regenerar: "Tenés piezas aprobadas o publicadas. ¿Querés generar contenido nuevo?" · botones "Cancelar" / "Sí, regenerar"
- Realtime: "● En vivo" · toast "Actualizado en vivo"
- Toggle: "Calendario" · "Lista"
- Error: "No pudimos generar el contenido." + "Reintentar"

---

## 9. Pantalla: Detalle del copy (panel lateral)

**Propósito:** ver y usar una pieza: leer el copy, **copiarlo al portapapeles** (con botón por plataforma), ver hashtags y llamada a la acción, cambiar estado y fecha, subir imagen.

**Wireframe desktop (panel lateral derecho):**
```
                                   ┌──────────────────────────────────┐
                                   │ ✕                                │
                                   │ 📸 Instagram · Post              │
                                   │ Pupusas recién hechas,           │
                                   │ directo a tu puerta              │
                                   │                                  │
                                   │ Estado: [ Borrador ▾ ]           │
                                   │ Fecha:  [ 07/12/2026 📅 ]        │
                                   │                                  │
                                   │ Copy               [📋 Copiar]   │
                                   │ ┌──────────────────────────────┐ │
                                   │ │ ¿Antojo de pupusas? 🫓       │ │
                                   │ │ Pedí las tuyas por WhatsApp… │ │
                                   │ └──────────────────────────────┘ │
                                   │ Copiar para:                     │
                                   │ [📸 Instagram] [🎵 TikTok]       │
                                   │ [💬 WhatsApp]                    │
                                   │                                  │
                                   │ Hashtags           [📋 Copiar]   │
                                   │ [#pupusas] [#sivar] [#delivery]  │
                                   │                                  │
                                   │ Llamada a la acción              │
                                   │ "Escribinos al WhatsApp"         │
                                   │                                  │
                                   │ Imagen (opcional)                │
                                   │ ┌────────────┐                   │
                                   │ │  vista     │ [ Subir imagen ]  │
                                   │ │  previa    │                   │
                                   │ └────────────┘                   │
                                   └──────────────────────────────────┘
```

**Wireframe celular (hoja desde abajo, pantalla completa):**
```
┌─────────────────────────┐
│ ─────              ✕    │
│ 📸 Instagram · Post     │
│ Pupusas recién hechas…  │
│ Estado [ Borrador ▾ ]   │
│ Fecha  [ 07/12/2026 ]   │
│ Copy        [📋 Copiar] │
│ ┌─────────────────────┐ │
│ │ ¿Antojo de …?       │ │
│ └─────────────────────┘ │
│ Copiar para:            │
│ [📸 IG] [🎵 TT] [💬 WA] │
│ Hashtags    [📋 Copiar] │
│ Imagen [ Subir imagen ] │
└─────────────────────────┘
```

**Componentes clave:**
- `PieceDrawer`: desktop panel derecho `w-[420px] shadow-2xl` con fondo oscurecido detrás; celular bottom sheet a pantalla completa. Cerrar con ✕, clic afuera o Esc.
- Encabezado con ícono y color del canal + formato + título.
- **Estado:** selector segmentado de 3 opciones (Borrador / Aprobado / Publicado) mejor que un `<select>`; colores de 1.9.
- **Fecha:** `<input type="date">` estilizado.
- **Copy:** bloque `bg-slate-50 rounded-xl p-4 whitespace-pre-wrap` con botón **"📋 Copiar"** arriba a la derecha.
- **Copiar por plataforma:** fila "Copiar para:" con 3 botones del color de cada canal. Cada uno copia el copy **adaptado a esa plataforma** con una regla simple en el frontend (sin llamar a la IA):
  - **Instagram:** copy + línea en blanco + hashtags.
  - **TikTok:** copy (máx. ~150 caracteres si es muy largo, cortar en punto) + hasta 5 hashtags.
  - **WhatsApp:** copy sin hashtags, con la llamada a la acción al final y saltos de línea claros.
  - Si el recorte complica, que los 3 copien el copy tal cual + el formato de hashtags de arriba; no perder tiempo.
- **Hashtags:** chips + botón "Copiar" (copia separados por espacio).
- **Imagen:** zona de subida con borde punteado ("Arrastrá o elegí una imagen") y vista previa con URL firmada; límite png/jpg/webp ≤ 5 MB.
- Guardado de estado/fecha: automático al cambiar, con toast "Guardado ✓".

**CTA principal:** "📋 Copiar" (del copy). Los botones por plataforma son secundarios del color del canal.

**Estados:**
- Copiado: el botón cambia a "✓ Copiado" por 2 s + toast "Copiado ✓".
- Guardando estado/fecha: pequeño spinner junto al control.
- Subiendo imagen: barra o spinner en la zona de subida.
- Error al subir: "La imagen debe ser png, jpg o webp y pesar menos de 5 MB."

**Microcopy:**
- Botones: "📋 Copiar" · "✓ Copiado" · "Copiar para:" · "Subir imagen" · "Cambiar imagen"
- Toast: "Copiado ✓" · "Guardado ✓" · "Imagen subida ✓"
- Imagen ayuda: "png, jpg o webp · máx. 5 MB"
- Secciones: "Copy" · "Hashtags" · "Llamada a la acción" · "Imagen (opcional)"

---

## 10. Estados de carga, error y vacío (resumen)

| Situación | Qué mostrar | Microcopy |
|---|---|---|
| Carga general / verificando sesión | Spinner centrado pequeño + logo | "Cargando…" |
| Carga lista de proyectos | 3 tarjetas skeleton | — |
| Generando investigación | Skeleton 3 tarjetas + texto rotativo | "Analizando tu mercado…" |
| Generando estrategia | Skeleton tarjeta destacada + 2 tarjetas | "Diseñando tu estrategia con base en la investigación…" |
| Generando contenido | Skeleton calendario | "Escribiendo tus publicaciones para Instagram, TikTok y WhatsApp…" |
| Vacío proyectos | Emoji 🚀 + texto + botón | "Todavía no tenés proyectos. Creá el primero con tu nicho." |
| Vacío paso 1 | Emoji 🔎 + texto + botón | "Empezá investigando tu mercado." |
| Vacío calendario | Emoji 📅 + texto + botón | "Todavía no hay contenido." |
| Error de IA / red | Tarjeta `bg-red-50 border-red-200 rounded-2xl` con ícono ⚠️ + botón "Reintentar" | "Algo salió mal. Intentá de nuevo." |
| Paso previo faltante | Tarjeta informativa + botón para ir al paso anterior | "Primero generá la investigación." |
| Paso bloqueado (click en stepper) | Toast | "Primero completá el paso anterior." |
| Mock | Insignia ámbar | "⚠️ Datos de ejemplo" |
| Caché | Insignia celeste | "⚡ Reutilizado de una investigación anterior (similitud XX%)" |

**Regla:** nunca dejar una pantalla en blanco. Siempre hay skeleton, estado vacío o mensaje de error con acción.

---

## 11. Consejos de demo y pitch

- **Botón "Datos de demo"** (secundario, discreto en la lista de proyectos y en el modal de nuevo proyecto): crea o rellena el proyecto "Pupusería La Bendición" con nicho "pupusas artesanales a domicilio en San Salvador". Ahorra escribir en vivo.
- **Skeletons en vez de spinners:** se ven más profesionales y hacen que la espera de la IA parezca más corta. Texto rotativo que cuenta qué está haciendo la IA.
- **Mostrar la caché de pgvector:** la insignia "⚡ Reutilizado" bien visible y, si se puede, el tiempo de respuesta ("en 0.3 s"). Es el momento "wow" técnico del pitch.
- **Realtime en dos pestañas:** la insignia "● En vivo" y el toast "Actualizado en vivo" hacen visible el cambio.
- **Logo en todas partes:** el logo combinado grande en el login y el horizontal en el encabezado dan identidad de marca desde el primer segundo. Si mostrás una sección oscura, usá la versión blanca.
- **Stepper siempre visible:** el público entiende en 2 segundos que son 3 pasos conectados.
- **Consistencia:** mismo radio, mismos colores de canal, mismos botones en todas las pantallas. Se ve "producto terminado".
- **Celular:** el público puede abrir la demo desde su teléfono; revisá las pantallas a 390 px de ancho.
- **Modo oscuro opcional:** solo si sobra tiempo después del deploy. Si se hace, usar clases `dark:` con la columna oscura de la paleta y respetar `prefers-color-scheme`.
- No agregar animaciones pesadas, librerías de UI ni imágenes grandes: cuestan tiempo y pueden fallar en el wifi del evento.

---

## 12. Checklist visual antes de la demo
- [ ] Logo combinado en el login/hero, logo horizontal en el encabezado, favicon con el símbolo y pestaña con el título "dili".
- [ ] Login con hero y frase "De tu nicho a un mes de contenido, en minutos."
- [ ] Lista de proyectos con tarjetas y progreso de 3 puntos; estado vacío bonito.
- [ ] Modal de nuevo proyecto con chips de ejemplo.
- [ ] Stepper de 3 pasos con estados completado / activo / bloqueado.
- [ ] Paso 1 con insignia "⚡ Reutilizado" visible arriba de los resultados.
- [ ] Paso 2 con posicionamiento destacado y resumen colapsable de la investigación.
- [ ] Paso 3 con chips de color por canal y vista lista en celular.
- [ ] Detalle con botón "Copiar" y botones de copiar por plataforma.
- [ ] Skeletons en cada generación, errores con "Reintentar", toasts "Copiado ✓".
- [ ] Todo en español con voseo.
- [ ] Revisado en celular (390 px).
