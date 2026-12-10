# PLAN-90-MIN.md — Plan del Supabase Builder Day San Salvador

**Cuándo:** jueves 10 de diciembre de 2026, 4:00–8:00 pm (hora de El Salvador), Club Círculo Militar, km 5 carretera a Santa Tecla.
**Reto:** 90 minutos para construir. El público vota; los 3 mejores pasan a la final mundial.
**Proyecto:** dili (dili · Marketing con IA) — de tu nicho a un mes de contenido con IA, en 3 pasos.

---

## 1. Checklist: dejar listo ANTES del jueves
- [ ] **Cuentas creadas e iniciadas** en la laptop: GitHub, Supabase, OpenAI (API), Vercel, ChatGPT Pro / Codex.
- [ ] **Proyecto en Supabase** creado (región cercana). Copiar Project URL, anon key y project ref.
- [ ] **pgvector**: ejecutado `supabase/schema.sql` completo en el SQL Editor (o al menos `create extension vector`). Verificar: `select extname from pg_extension where extname = 'vector';`
- [ ] **Supabase CLI** instalado y con sesión iniciada (`supabase login`), proyecto enlazado (`supabase link --project-ref <ref>`).
- [ ] **Clave de OpenAI** creada y guardada como secreto: `supabase secrets set OPENAI_API_KEY=...`
- [ ] **Auth**: en Supabase → Authentication, desactivar "Confirm email" para que el registro en la demo sea inmediato.
- [ ] **Proyecto base**: React + Vite + TypeScript + Tailwind creado, con `src/lib/supabase.ts` conectado, corriendo en local y publicado en Vercel (deploy vacío que funcione).
- [ ] **Repositorio en GitHub** con el proyecto base y esta carpeta de archivos dentro, para que Codex la lea.
- [ ] **Repo de dili en GitHub creado antes de empezar:** `https://github.com/arte988/dili` vacío (o con `gh repo create`). El Mensaje 0 de `CODEX-PROMPTS.md` conecta el remoto, y cada etapa termina con commit y push.
- [ ] **Variables de entorno**: `.env.local` con los valores de `.env.example`; las mismas variables cargadas en Vercel.
- [ ] **Prompts probados** en ChatGPT: pegar los 3 prompts de `PROMPTS.md` con "pupusería en San Salvador" y ver que el JSON sale bien.
- [ ] **Negocio de la demo** elegido: *Pupusería La Bendición* (pupusas artesanales a domicilio en San Salvador). Alternativa: GhifSoluciones.
- [ ] **Usuario de prueba** creado en la app (para no registrarse en vivo).
- [ ] Laptop cargada, cargador, hotspot del celular por si falla el wifi.

## 2. Cronograma de los 90 minutos
| Tiempo | Etapa | Resultado esperado |
|---|---|---|
| 0–10 | Base de datos + login (Mensaje 1) | Esquema aplicado, login funciona, lista de proyectos y stepper visibles |
| 10–35 | Paso 1 Investigación (Mensaje 2) | Edge Function `research` publicada; resultados en pantalla; caché con pgvector |
| 35–55 | Paso 2 Estrategias (Mensaje 3) | Edge Function `strategy`; posicionamiento, tono y canales en pantalla |
| 55–75 | Paso 3 Calendario (Mensaje 4) | Edge Function `content`; calendario con estados, Realtime e imagen |
| 75–85 | Deploy y pulido (Mensaje 5) | App en Vercel, probada completa con la pupusería, en celular |
| 85–90 | Pitch (Mensaje 6) | Guion de 1 minuto ensayado |

**Reglas de tiempo**
- Si una etapa se pasa 10 minutos, seguí a la siguiente con datos de ejemplo (mock) y volvé al final si sobra tiempo.
- Minuto 70: congelar funciones nuevas.
- Lo más importante: que los **3 pasos funcionen conectados** en la demo.

## 3. Guion de la demo en vivo (dentro del pitch)
1. Iniciar sesión con el usuario de prueba.
2. Crear proyecto "Pupusería La Bendición", nicho "pupusas artesanales a domicilio en San Salvador".
3. Paso 1 → "Investigar": aparecen tendencias, competidores y búsquedas.
4. Repetir con "pupusería en Santa Tecla" → mostrar la insignia "Reutilizado" (pgvector).
5. Paso 2 → estrategia: posicionamiento, tono, canales.
6. Paso 3 → calendario: cambiar una pieza a "Aprobado" y mostrar que se actualiza en otra pestaña (Realtime).

## 4. Pitch de 1 minuto
> "Hola, soy Artemio. Los pequeños negocios de El Salvador quieren vender más en redes, pero no saben qué publicar ni a quién hablarle. Pagan agencias o improvisan.
>
> **dili** lo resuelve en 3 pasos. Escribo el nicho, por ejemplo *pupusería artesanal*, y la IA investiga el mercado: tendencias, competidores y lo que la gente busca. Con eso arma la estrategia: posicionamiento, tono de voz y canales. Y la baja a un calendario con las publicaciones ya escritas para Instagram, TikTok y WhatsApp.
>
> Todo corre sobre Supabase: inicio de sesión, base de datos con pgvector para no repetir investigaciones, Edge Functions que hablan con la IA, Realtime para ver los cambios en vivo y Storage para las imágenes.
>
> En menos de un minuto, un negocio tiene su plan de marketing del mes. Gracias."

(~150 palabras ≈ 60 segundos. Ensayalo 2 veces en voz alta.)

## 5. Plan B
- **OpenAI caído / sin clave:** las Edge Functions devuelven datos de ejemplo; decir en el pitch que es "modo demo".
- **Wifi malo:** usar hotspot; tener la app corriendo en local (`npm run dev`).
- **Falla el deploy en Vercel:** mostrar desde local.
- **Falla Realtime:** cambiar el estado y refrescar manualmente.
