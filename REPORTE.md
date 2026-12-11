# Reporte de inicio del proyecto dili

**Fecha:** 10 de diciembre de 2026  
**Estado:** aplicación iniciada en modo demostración local

## Resumen

Se creó desde cero la aplicación web **dili · Marketing con IA** a partir de las especificaciones y los recursos incluidos en esta carpeta. El flujo guía al usuario desde la investigación de mercado hasta una estrategia y un calendario de contenido para Instagram, TikTok y WhatsApp.

La aplicación está disponible en [http://localhost:5173](http://localhost:5173). Sin credenciales configuradas, funciona en modo demo local y conserva los proyectos en el navegador.

## Alcance implementado

- Interfaz adaptable a celular y escritorio, en español, con los logos y la identidad visual de dili.
- Modo oscuro predeterminado, con alternador claro/oscuro y preferencia guardada en el navegador.
- Pantalla de acceso y registro; en modo local permite entrar con cualquier correo y contraseña de seis o más caracteres.
- Creación de proyectos y carga del ejemplo «Pupusería La Bendición».
- Flujo de tres pasos: investigación, estrategia y calendario.
- Datos de ejemplo para las generaciones, con etiquetas visibles en la interfaz.
- Calendario en lista o vista mensual; edición de fecha y estado de cada pieza.
- Copia del texto para Instagram, TikTok y WhatsApp; carga de imágenes opcional.
- Cliente Supabase y funciones Edge de `research`, `strategy` y `content`, con fallback a datos de ejemplo.
- Esquema SQL proporcionado, logos en `public/brand/` y rewrite SPA para Vercel.

## Stack

React, TypeScript, Vite, Tailwind CSS v4 y Supabase. Las funciones Edge usan OpenAI en el servidor; la clave de OpenAI no se expone al frontend.

## Ejecución local

```sh
npm install
npm run dev
```

Abrí `http://localhost:5173`. Para compilar la versión de producción:

```sh
npm run build
```

## Verificación realizada

- `npm install`: completado; se instalaron 92 paquetes y npm reportó cero vulnerabilidades.
- `npm run build`: completado; TypeScript y Vite generaron `dist/` correctamente.
- Solicitud HTTP a `http://127.0.0.1:5173/`: respondió **200** y sirvió la página con título `dili`.
- Vite muestra una advertencia informativa porque el bundle JavaScript principal supera 500 kB sin comprimir; el build termina correctamente.

## Para conectar Supabase y OpenAI

El `.env.example` publicado incluye la URL y la clave publishable de Supabase para el cliente; Supabase indica que esta clave es pública y está diseñada para exponerse en frontend, con RLS habilitado. `OPENAI_API_KEY` continúa como marcador de ejemplo. No se creó ni se incluyó un `.env.local`, una `service_role` ni una clave secreta de Supabase. El cliente ahora acepta tanto `VITE_SUPABASE_PUBLISHABLE_KEY` como la variable legacy `VITE_SUPABASE_ANON_KEY`. Para habilitar el backend conectado:

1. Aplicar `supabase/schema.sql` en el proyecto Supabase.
2. Crear `.env.local` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
3. Configurar `OPENAI_API_KEY` como secreto de Supabase y publicar las tres funciones Edge.
4. Ajustar Auth según la configuración de registro que se quiera usar.

Los pasos detallados están en [README.md](README.md).

## Git y publicación

La carpeta tiene un repositorio Git aislado, con el remoto `https://github.com/arte988/dili.git`. El commit inicial de la aplicación es `2581d6e` (`feat: inicia dili con flujo de marketing completo`); el reporte se agregó después.

La rama `main` se publicó correctamente en `origin/main`. Git estaba usando una credencial distinta a la cuenta activa `arte988`; se configuró el helper de GitHub CLI únicamente en este repositorio para completar la subida. No se modificó ni publicó nada en otros repositorios.
