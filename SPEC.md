# SPEC.md — Especificación de dili (Marketing con IA)

## 1. Flujo general
```
Login ──► Lista de proyectos ──► Dashboard del proyecto
                                   │
                     ┌─────────────┼──────────────┐
                     ▼             ▼              ▼
              1. Investigación ► 2. Estrategias ► 3. Calendario
                 (nicho)         (usa investigación) (usa estrategia)
```
- Un **proyecto** = un negocio/nicho.
- Cada paso guarda su resultado en su tabla y desbloquea el siguiente.
- `projects.current_step` recuerda en qué paso quedó el usuario.

## 2. Pantallas

### 2.1 Login (`/login`)
- Logo combinado de dili (`dili-combinado-1.svg`, ver `DESIGN.md` 1.1) + frase: "De tu nicho a un mes de contenido, en minutos."
- Formulario email + contraseña, con pestañas o enlace para alternar **Iniciar sesión / Crear cuenta**.
- Errores en español ("Correo o contraseña incorrectos").
- Si ya hay sesión → redirige al dashboard.

### 2.2 Proyectos (`/`)
- Lista de proyectos del usuario (tarjetas: nombre, nicho, paso actual, fecha).
- Formulario "Nuevo proyecto": nombre del negocio, nicho o producto, descripción opcional.
- Estado vacío: "Todavía no tenés proyectos. Creá el primero con tu nicho."

### 2.3 Dashboard del proyecto (`/proyecto/:id`)
- Encabezado: nombre del proyecto, nicho, botón cerrar sesión.
- **Stepper** horizontal con 3 pasos: `1 Investigación` · `2 Estrategias` · `3 Calendario`.
  - Estados visuales: completado (✓), activo (resaltado), bloqueado (candado, no clickeable).
  - Paso 2 bloqueado si no hay filas en `research` para el proyecto. Paso 3 bloqueado si no hay filas en `strategies`.
- Debajo del stepper, el panel del paso activo.

#### Paso 1 — Investigación de mercado
- Muestra el nicho del proyecto (editable) y botón **"Investigar"**.
- Mientras carga: skeleton + texto "Analizando tu mercado…".
- Resultado en 3 columnas/tarjetas:
  - **Tendencias** (título + descripción)
  - **Competidores** (nombre + qué hacen bien + oportunidad)
  - **Búsquedas populares** (lista tipo chips)
  - Debajo: **Insights clave** (3 viñetas).
- Insignias: "Reutilizado de una investigación anterior (similitud 92%)" si `from_cache`; "Datos de ejemplo" si `is_mock`.
- Botón **"Generar estrategia →"** (lleva al paso 2 y lanza la generación).

#### Paso 2 — Estrategias
- Resumen compacto de la investigación usada (colapsable).
- Botón **"Generar estrategia"** (si no se generó todavía).
- Resultado:
  - **Posicionamiento**: declaración + propuesta de valor + diferenciadores.
  - **Tono de voz**: descripción, palabras que sí / que no, frase de ejemplo.
  - **Canales recomendados**: tarjetas con canal, prioridad y por qué.
  - **Mensajes clave**.
- Botón **"Crear calendario →"**.

#### Paso 3 — Calendario de contenido
- Botón **"Generar contenido"** (selector: 2 o 4 semanas; por defecto 2 semanas).
- **Vista calendario mensual** (grid 7 columnas, lunes a domingo) con las piezas como chips de color por canal:
  - Instagram: rosado/morado · TikTok: negro/cian · WhatsApp: verde.
- **Vista lista** alternativa (toggle) ordenada por fecha, útil en celular.
- Al hacer clic en una pieza se abre un **panel lateral / modal** con:
  - Canal, formato, título, copy completo (botón **Copiar**), hashtags, llamada a la acción.
  - Selector de **estado**: Borrador / Aprobado / Publicado.
  - Campo de **fecha** editable.
  - **Imagen opcional**: subir archivo (png/jpg/webp ≤ 5 MB) al bucket `content-images`, ruta `<user_id>/<piece_id>.<ext>`; mostrar vista previa con URL firmada.
- **Realtime**: suscripción a cambios de `content_pieces` del proyecto; si otra pestaña o usuario cambia una pieza, se actualiza sola (mostrar un pequeño aviso "Actualizado en vivo").

## 3. Componentes base
```
src/components/
  layout/AppHeader.tsx        # nombre app, usuario, cerrar sesión
  auth/ProtectedRoute.tsx
  auth/LoginForm.tsx
  projects/ProjectCard.tsx
  projects/NewProjectForm.tsx
  stepper/Stepper.tsx         # 3 pasos con estados completado/activo/bloqueado
  research/ResearchPanel.tsx
  research/ResearchResults.tsx
  strategy/StrategyPanel.tsx
  strategy/StrategyResults.tsx
  content/ContentPanel.tsx
  content/CalendarMonth.tsx
  content/ContentList.tsx
  content/ContentCard.tsx     # chip en el calendario
  content/PieceDrawer.tsx     # detalle, estado, fecha, imagen
  ui/Button.tsx, Card.tsx, Badge.tsx, Spinner.tsx, EmptyState.tsx
```
Diseño: **seguí `DESIGN.md`** para todas las pantallas (marca y logos, paleta negro tinta + un acento rosa palo, tipografía, stepper, componentes, estados y microcopy). Resumen: limpio, elegante y minimalista como el logo monoline negro de dili, fondo blanco cálido, tarjetas con bordes finos y redondeados, responsive (el público puede abrir la demo desde el celular).

## 4. Flujo de datos

### Paso 1 — `research`
1. Frontend → `supabase.functions.invoke('research', { body: { project_id, niche } })`.
2. Edge Function valida el JWT y que el proyecto sea del usuario.
3. Calcula embedding del nicho con `text-embedding-3-small`.
4. Llama `rpc('match_research', { query_embedding, match_threshold: 0.85, match_count: 1 })`.
5. Si hay coincidencia → copia ese `result` en una nueva fila de `research` del proyecto con `from_cache = true` (sin llamar al chat).
6. Si no → llama al chat de OpenAI con los prompts de `PROMPTS.md`, valida el JSON y guarda `result` + `embedding`.
7. Actualiza `projects.current_step = 1` si estaba antes.
8. Responde `{ research, from_cache, is_mock }`.

### Paso 2 — `strategy`
1. Frontend → `invoke('strategy', { body: { project_id } })`.
2. La función carga la **última** investigación del proyecto; si no hay → 400 "Primero generá la investigación".
3. Llama a OpenAI con la investigación como contexto → JSON de estrategia.
4. Guarda en `strategies` (con `research_id`) y pone `projects.current_step = 2`.

### Paso 3 — `content`
1. Frontend → `invoke('content', { body: { project_id, weeks: 2, start_date: 'YYYY-MM-DD' } })`.
2. Carga la última estrategia y la última investigación del proyecto; si no hay estrategia → 400.
3. OpenAI genera entre 6 y 12 piezas repartidas en Instagram, TikTok y WhatsApp con fechas dentro del rango.
4. Inserta las piezas en `content_pieces` con `status = 'borrador'` y `strategy_id`.
5. Pone `projects.current_step = 3`. Responde `{ pieces, is_mock }`.
6. Cambios de estado/fecha/imagen desde el frontend van directo a la tabla con `supabase.from('content_pieces').update(...)` (RLS protege).

## 5. Detalles de UX
- Botones de generación deshabilitados mientras cargan, con spinner.
- Errores amigables en español con botón "Reintentar".
- Si la respuesta trae `is_mock: true`, mostrar insignia "Datos de ejemplo".
- Confirmación antes de regenerar contenido si ya hay piezas aprobadas/publicadas.
- Copiar copy al portapapeles con aviso "Copiado".
- Todo en español.

## 6. Estructura de carpetas
```
marketing-ia/
├── AGENTS.md, SPEC.md, DESIGN.md, PROMPTS.md, edge-functions.md, CODEX-PROMPTS.md, PLAN-90-MIN.md
├── assets/brand/               # logos de dili → copiar a public/brand/
├── .env.example
├── .env.local                  # no se sube a git
├── .gitignore
├── index.html
├── package.json
├── vite.config.ts
├── vercel.json                 # rewrite SPA → /index.html
├── src/
│   ├── main.tsx
│   ├── App.tsx                 # rutas
│   ├── index.css               # @import "tailwindcss";
│   ├── lib/
│   │   ├── supabase.ts         # createClient con VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
│   │   └── api.ts              # wrappers de invoke('research'|'strategy'|'content')
│   ├── types/
│   │   └── db.ts               # Project, Research, Strategy, ContentPiece + JSON de IA
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useProject.ts
│   │   └── useContentRealtime.ts
│   ├── components/ ...         # ver sección 3
│   └── pages/
│       ├── LoginPage.tsx
│       ├── ProjectsPage.tsx
│       └── ProjectDashboardPage.tsx
└── supabase/
    ├── schema.sql
    └── functions/
        ├── _shared/
        │   ├── cors.ts
        │   └── openai.ts
        ├── research/index.ts
        ├── strategy/index.ts
        └── content/index.ts
```

## 7. Tipos TypeScript sugeridos (`src/types/db.ts`)
```ts
export type Channel = 'instagram' | 'tiktok' | 'whatsapp';
export type PieceStatus = 'borrador' | 'aprobado' | 'publicado';

export interface Project {
  id: string; user_id: string; name: string; niche: string;
  description: string | null; current_step: 1 | 2 | 3;
  created_at: string; updated_at: string;
}

export interface ResearchResult {
  summary: string;
  trends: { title: string; description: string }[];
  competitors: { name: string; strengths: string; opportunity: string }[];
  popular_searches: string[];
  insights: string[];
}

export interface StrategyResult {
  positioning: { statement: string; value_proposition: string; differentiators: string[] };
  tone_of_voice: { description: string; do: string[]; dont: string[]; example: string };
  channels: { name: string; priority: 'alta' | 'media' | 'baja'; reason: string; content_ideas: string[] }[];
  key_messages: string[];
}

export interface ContentPiece {
  id: string; project_id: string; strategy_id: string | null; user_id: string;
  channel: Channel; format: string | null; title: string | null; copy: string;
  hashtags: string[]; call_to_action: string | null; image_prompt: string | null;
  image_path: string | null; scheduled_date: string; status: PieceStatus;
  created_at: string; updated_at: string;
}
```
