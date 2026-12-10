# CODEX-PROMPTS.md — Mensajes para pegarle a Codex (en orden)

Subí a Codex todos los archivos de este paquete al empezar (incluye `DESIGN.md` y la carpeta `assets/brand/` con los logos de **dili**). Pegá **un mensaje por etapa** y esperá a que termine y funcione antes de pasar al siguiente. Si algo falla, usá el mensaje de "Arreglo rápido" del final.

**Antes del Mensaje 0:** creá el repositorio vacío en GitHub: `https://github.com/arte988/dili` (sin README, sin .gitignore). Si tenés el CLI de GitHub con sesión iniciada, podés usar `gh repo create arte988/dili --private --source=. --remote=origin`.

**Git:** cada mensaje termina pidiendo commit y push. Nunca se suben `.env`, `.env.local` ni secretos.

---

## Mensaje 0 — Contexto y git (al iniciar, antes o al arrancar el cronómetro)
```
Estos son los archivos de especificación de "dili" (dili · Marketing con IA) para el Supabase Builder Day. Leé completos AGENTS.md, SPEC.md, DESIGN.md, PROMPTS.md, edge-functions.md y supabase/schema.sql antes de escribir código.
La marca visible de la app es "dili" (minúscula). Los logos están en assets/brand/: copialos a public/brand/. Poné el favicon con public/brand/dili-simbolo.svg y el <title> de la pestaña en "dili" (ver DESIGN.md sección 1.1).
Git: inicializá el repositorio si no existe y conectalo a GitHub:
  git init -b main
  git remote add origin https://github.com/arte988/dili.git   (si ya existe el remoto: git remote set-url origin https://github.com/arte988/dili.git)
Verificá que .gitignore incluya .env, .env.local, node_modules y dist.
No construyas nada más todavía: confirmame en 5 líneas que entendiste el flujo de 3 pasos, el stack, el diseño de DESIGN.md y el orden de etapas, y decime si falta algo en el proyecto base (React + Vite + TypeScript + Tailwind + cliente de Supabase).

Al terminar: git add -A && git commit -m "chore: configuración inicial, logos de dili y conexión a GitHub" && git push -u origin main
```

## Mensaje 1 — Base de datos + login (minutos 0–10)
```
Etapa 1: base de datos y login.
1. Revisá supabase/schema.sql y decime si hay algo que ajustar; yo lo ejecuto en el SQL Editor de Supabase.
2. Configurá el cliente de Supabase en src/lib/supabase.ts usando VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.
3. Aplicá el sistema de diseño de DESIGN.md (sección 1: marca y logos, paleta, tipografía, botones, tarjetas, campos) y el encabezado de la app (sección 2.1) con el logo horizontal dili-horizontal-opcion1.svg.
4. Creá la pantalla de login/registro con Supabase Auth (email + contraseña), en español, con el hero y el logo combinado dili-combinado-1.svg (DESIGN.md sección 3), y protegé las rutas.
5. Creá la página de proyectos: listar, crear (nombre, nicho, descripción) y abrir un proyecto (DESIGN.md secciones 4 y 5).
6. Creá el dashboard del proyecto con el stepper de 3 pasos (Investigación, Estrategias, Calendario), con los pasos 2 y 3 bloqueados hasta que exista el resultado anterior (DESIGN.md secciones 1.8 y 6).

Al terminar: verificá que npm run build pasa, después git add -A && git commit -m "feat: login, lista de proyectos y stepper con diseño de dili" && git push
```

## Mensaje 2 — Paso 1: Investigación (minutos 10–35)
```
Etapa 2: paso 1, Investigación de mercado.
1. Creá la Edge Function supabase/functions/research siguiendo edge-functions.md: validar JWT, embedding del nicho con text-embedding-3-small, llamar a rpc match_research (umbral 0.85); si hay coincidencia, reutilizar ese resultado con from_cache = true; si no, llamar a OpenAI con los prompts de PROMPTS.md, validar el JSON y guardar result + embedding.
2. Si OpenAI falla o no hay clave, devolver el mock de PROMPTS.md con is_mock = true.
3. En el frontend, el panel del paso 1: botón "Investigar", carga con skeletons, y resultados en tarjetas (Tendencias, Competidores, Búsquedas populares, Insights), con insignias de "Reutilizado" (caché) y "Datos de ejemplo" (DESIGN.md sección 6).
4. Botón "Generar estrategia →" que pasa al paso 2.
Dame los comandos exactos para publicar la función y configurar el secreto OPENAI_API_KEY.

Al terminar: verificá build, después git add -A && git commit -m "feat: investigación de mercado con caché pgvector" && git push
```

## Mensaje 3 — Paso 2: Estrategias (minutos 35–55)
```
Etapa 3: paso 2, Estrategias.
1. Creá la Edge Function supabase/functions/strategy: carga la última investigación del proyecto (si no hay, error 400 "Primero generá la investigación"), llama a OpenAI con la investigación como contexto usando los prompts de PROMPTS.md, guarda en strategies y actualiza projects.current_step = 2. Mock si falla la IA.
2. En el frontend, el panel del paso 2: resumen colapsable de la investigación, botón "Generar estrategia", y resultados: Posicionamiento, Tono de voz, Canales recomendados y Mensajes clave (DESIGN.md sección 7).
3. Botón "Crear calendario →".
Verificá que el paso 1 sigue funcionando.

Al terminar: verificá que el build pasa, después git add -A && git commit -m "feat: estrategias a partir de la investigación" && git push
```

## Mensaje 4 — Paso 3: Calendario (minutos 55–75)
```
Etapa 4: paso 3, Calendario de contenido.
1. Creá la Edge Function supabase/functions/content: carga la última estrategia (si no hay, error 400), pide a OpenAI piezas para Instagram, TikTok y WhatsApp en un rango de 2 o 4 semanas, valida canales y fechas, inserta en content_pieces con status 'borrador' y actualiza projects.current_step = 3. Mock si falla la IA.
2. En el frontend: calendario mensual propio con CSS grid (sin librerías) con chips de color por canal, y una vista de lista para celular (DESIGN.md sección 8).
3. Panel de detalle de la pieza: copy con botón Copiar y botones de copiar por plataforma, hashtags, selector de estado (Borrador / Aprobado / Publicado), fecha editable e imagen opcional en el bucket content-images (ruta <user_id>/<piece_id>.<ext>, vista previa con URL firmada) (DESIGN.md sección 9).
4. Realtime: suscripción a content_pieces filtrada por project_id para que los cambios se vean en vivo.
Verificá el flujo completo de los 3 pasos.

Al terminar: verificá que el build pasa, después git add -A && git commit -m "feat: calendario de contenido con Realtime, estados e imagen" && git push
```

## Mensaje 5 — Deploy y pulido (minutos 75–85)
```
Etapa 5: deploy y pulido.
1. Agregá vercel.json con rewrite de SPA a /index.html.
2. Revisá que ninguna clave secreta esté en el frontend y que .env.local no se suba a git.
3. Revisá responsive en celular, textos en español, estados de carga, error y vacío, y el botón "Datos de demo" (DESIGN.md secciones 10 y 11).
4. Revisá la marca: logo combinado en el login, logo horizontal en el encabezado, favicon con el símbolo y <title> "dili".
5. Dame los pasos para publicar en Vercel y las variables de entorno que tengo que poner allá.
6. Pasame una checklist de prueba de 5 puntos para la demo con el negocio "Pupusería La Bendición".

Al terminar: git add -A && git commit -m "chore: deploy en Vercel y pulido de diseño" && git push
```

## Mensaje 6 — Cierre (minutos 85–90)
```
Etapa 6: no agregues funciones nuevas. Revisá que los 3 pasos funcionen conectados, arreglá solo errores que rompan la demo y dame un resumen de 5 líneas de qué partes de Supabase usamos (Auth, pgvector, Edge Functions, Realtime, Storage) para mencionarlo en el pitch.

Al terminar: git add -A && git commit -m "fix: ajustes finales para la demo" && git push
```

---

## Arreglo rápido (si algo falla)
```
Hay un error en [paso/pantalla]: [pegá el mensaje de error o describí qué pasa].
Arreglalo con el cambio más pequeño posible, sin rehacer otras partes. Si es de una Edge Function, revisá también los logs. Si la IA falla, asegurate de que el fallback con datos de ejemplo funcione. Si es visual, seguí DESIGN.md.

Al terminar: git add -A && git commit -m "fix: [paso/pantalla] [descripción corta]" && git push
```

## Si se acaba el tiempo (recorte)
```
Quedan pocos minutos. Dejá el calendario como una lista simple ordenada por fecha si el calendario mensual no está listo, pero asegurate de que los 3 pasos funcionen conectados y que la app esté publicada.

Al terminar: git add -A && git commit -m "chore: recorte de alcance, calendario en lista" && git push
```
