# dili · Marketing con IA

App web que lleva un negocio desde la investigación de mercado hasta un calendario de publicaciones para Instagram, TikTok y WhatsApp.

## Iniciar en modo demo

1. Instalá Node.js 20.19+ o 22.12+.
2. Ejecutá `npm install`.
3. Ejecutá `npm run dev` y abrí la dirección local que muestra Vite (normalmente `http://localhost:5173`).
4. Ingresá cualquier correo y contraseña de al menos 6 caracteres. Sin variables de Supabase, se activa el modo local de demostración.
5. Elegí **Cargar datos de demo** para abrir Pupusería La Bendición con los tres pasos ya poblados, o creá un proyecto nuevo para recorrer el flujo.

En modo demo, los proyectos, estados y fechas se guardan en el navegador. Las generaciones usan contenido de ejemplo y el indicador del calendario muestra “Demo local”.

## Conectar Supabase

1. Creá un proyecto de Supabase y aplicá `supabase/schema.sql` desde el SQL Editor.
2. Copiá `.env.example` a `.env.local`. El cliente acepta `VITE_SUPABASE_PUBLISHABLE_KEY` (recomendado) o la variable legacy `VITE_SUPABASE_ANON_KEY`.
3. En Auth, desactivá la confirmación de correo si la demo necesita registro inmediato.
4. Instalá e iniciá sesión en Supabase CLI, enlazá el proyecto y cargá la clave de OpenAI como secreto:

   ```sh
   supabase login
   supabase link --project-ref TU_PROJECT_REF
   supabase secrets set OPENAI_API_KEY=TU_CLAVE
   supabase secrets set OPENAI_CHAT_MODEL=gpt-4o-mini
   ```

5. Publicá las funciones:

   ```sh
   supabase functions deploy research
   supabase functions deploy strategy
   supabase functions deploy content
   ```

La clave de OpenAI se guarda solo como secreto de Edge Functions. El frontend utiliza la URL y la clave pública publishable/anon de Supabase; no uses la service role o una secret key.

## Comandos

- `npm run dev` — servidor de desarrollo.
- `npm run build` — comprobación TypeScript y build de producción.
- `npm run preview` — servir el build localmente.

El modo oscuro viene activado por defecto. El control **Claro/Oscuro** alterna el tema y guarda la preferencia en el navegador.

Para Vercel, configurá `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (o la clave legacy `VITE_SUPABASE_ANON_KEY`). `vercel.json` incluye el rewrite para la aplicación de una sola página.
