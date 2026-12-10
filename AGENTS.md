# AGENTS.md — dili · Marketing con IA (Supabase Builder Day San Salvador, jue 10 dic 2026)

## Objetivo
Construir en **90 minutos** una app web llamada **dili** (en minúscula; tagline "dili · Marketing con IA"): un asistente que convierte el nicho de un pequeño negocio en un plan de marketing listo para publicar, en **3 pasos conectados**:

1. **Investigación de mercado** → la IA devuelve tendencias, competidores y búsquedas populares. Se guarda con su embedding (pgvector) para reutilizar resultados parecidos sin volver a llamar a la IA.
2. **Estrategias** → con la investigación como contexto, la IA genera posicionamiento, tono de voz y canales recomendados.
3. **Calendario de contenido** → con la estrategia como contexto, la IA escribe piezas para Instagram, TikTok y WhatsApp, que se muestran en un calendario con fecha y estado, actualizado en vivo (Realtime).

Cada paso alimenta al siguiente. El público vota la demo, así que el flujo completo tiene que funcionar de punta a punta y verse bien.

## Archivos de este paquete (leelos en este orden)
| Archivo | Para qué sirve |
|---|---|
| `AGENTS.md` | Estas instrucciones generales |
| `SPEC.md` | Pantallas, componentes, flujo de datos y estructura de carpetas |
| `DESIGN.md` | Diseño UX/UI de cada pantalla: marca y logos, paleta, tipografía, wireframes, estados y microcopy |
| `supabase/schema.sql` | Migración completa (tablas, RLS, pgvector, `match_research`, Realtime, Storage) |
| `PROMPTS.md` | Prompts exactos y esquemas JSON de las 3 Edge Functions |
| `edge-functions.md` | Esqueleto de referencia de las Edge Functions (Deno) |
| `CODEX-PROMPTS.md` | Mensajes por etapa que el usuario te irá pegando |
| `PLAN-90-MIN.md` | Plan cronometrado y checklist previo |
| `.env.example` | Variables de entorno |
| `assets/brand/` | Logos de dili (copialos a `public/brand/` en la app; ver `DESIGN.md` sección 1.1) |
| `.gitignore` | Lo que no se sube a git (`.env`, `.env.local`, `node_modules`, `dist`) |

## Stack
- **Frontend:** React + Vite + **TypeScript** + Tailwind CSS (v4 con `@tailwindcss/vite`, o v3 si ya está configurada).
- **Supabase:** Auth (email + contraseña), Postgres con **pgvector**, **Edge Functions** (Deno), **Storage** (bucket `content-images`), **Realtime** (`content_pieces`).
- **IA:** API de OpenAI (chat completions + embeddings `text-embedding-3-small`, 1536 dimensiones), llamada **solo desde las Edge Functions**.
- **Deploy:** Vercel (frontend). Las Edge Functions se publican en Supabase con el CLI.

## Reglas
1. **TypeScript** en todo el frontend. Tipá las filas de la base y las respuestas de IA (`src/types/db.ts`).
2. **Interfaz en español** (textos, botones, errores, estados vacíos). Usá voseo salvadoreño en los textos de la UI ("Ingresá", "Generá").
3. **Simple y rápido:** nada de librerías pesadas. Para el calendario usá CSS grid propio, no una librería. Sin router si alcanza con estado; si usás router, `react-router-dom` y listo.
4. **La clave de OpenAI nunca va al frontend.** Solo vive como secreto de las Edge Functions (`OPENAI_API_KEY`). El frontend solo usa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
5. **Fallback con datos de ejemplo (mock):** si OpenAI falla, tarda más de 25 s o no hay clave, la Edge Function devuelve datos de ejemplo realistas de `PROMPTS.md` con `is_mock: true`. La demo nunca se rompe. Mostrá una etiqueta discreta "Datos de ejemplo" cuando pase.
6. **Seguridad:** todas las tablas con RLS; cada usuario ve solo lo suyo. Las Edge Functions usan el JWT del usuario (no la service role key) para respetar RLS.
7. **No cambies el esquema SQL** salvo que sea imprescindible; si lo cambiás, explicá por qué.
8. Después de cada etapa: verificá que `npm run build` pasa y que el flujo anterior sigue funcionando.
9. **Diseño:** seguí `DESIGN.md` en toda la interfaz (logos y dónde va cada uno, paleta negro + un acento, tipografía, stepper, componentes, estados y microcopy). Usá Tailwind puro, sin librerías de componentes.
10. **Marca:** el nombre visible de la app es **dili** (minúscula). `<title>` de la pestaña: `dili`. Favicon: `public/brand/dili-simbolo.svg`.
11. **Git en cada etapa:** al terminar cada prompt/etapa:
    1. Si es rápido, corré `npm run build` (y `npm run lint` si existe).
    2. `git add -A`
    3. `git commit -m "<mensaje convencional claro>"` (por ejemplo `feat: investigación de mercado con caché pgvector`)
    4. `git push`
    **Nunca** subas `.env`, `.env.local` ni secretos. Si `git push` falla (sin remoto, sin permisos), avisame y dejá el commit hecho.

## Orden de construcción (90 min)
| Etapa | Minutos | Qué hacer |
|---|---|---|
| 0 | antes | Proyecto Vite + Tailwind + cliente Supabase ya creados (ver `PLAN-90-MIN.md`) |
| 1 | 0–10 | Ejecutar `supabase/schema.sql`; login con Supabase Auth; rutas protegidas |
| 2 | 10–35 | Paso 1: Edge Function `research` (embedding → `match_research` → OpenAI → guardar) + UI |
| 3 | 35–55 | Paso 2: Edge Function `strategy` + UI |
| 4 | 55–75 | Paso 3: Edge Function `content` + calendario + estados + Realtime + imagen en Storage |
| 5 | 75–85 | Deploy en Vercel, prueba completa con el negocio de la demo |
| 6 | 85–90 | Pitch (1 min) |

## Cómo saber que está terminado
- [ ] Un usuario puede registrarse, iniciar y cerrar sesión.
- [ ] Puede crear un proyecto escribiendo su nicho o producto.
- [ ] El dashboard muestra un **stepper de 3 pasos**; el paso 2 se habilita solo si hay investigación y el paso 3 solo si hay estrategia.
- [ ] Paso 1: muestra tendencias, competidores y búsquedas populares; al repetir un nicho parecido aparece "Resultado reutilizado de una investigación anterior" (caché con pgvector).
- [ ] Paso 2: muestra posicionamiento, tono de voz y canales, generados a partir de la investigación.
- [ ] Paso 3: calendario con piezas de Instagram, TikTok y WhatsApp; se puede cambiar el estado (borrador / aprobado / publicado) y la fecha; los cambios se ven en vivo en otra pestaña.
- [ ] Se puede subir una imagen opcional a una pieza (Storage) y verla.
- [ ] Si la IA falla, la app muestra datos de ejemplo en lugar de romperse.
- [ ] Otro usuario no ve los proyectos del primero (RLS).
- [ ] La app está publicada en Vercel y funciona en el celular.
