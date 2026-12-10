# PROMPTS.md — Prompts y esquemas JSON de las Edge Functions

Reglas comunes para las 3 funciones:
- Usar `response_format: { "type": "json_object" }` en chat completions (o `json_schema` estricto con los esquemas de abajo).
- Responder **solo JSON**, sin texto extra ni bloques ```.
- Todo el contenido en **español**, adaptado a El Salvador y Centroamérica.
- Las variables entre `{{ }}` se reemplazan en tiempo de ejecución.

---

## 1) Edge Function `research`

### System
```
Sos un analista de marketing digital experto en pequeños negocios de El Salvador y Centroamérica.
Tu tarea es hacer una investigación de mercado breve y útil sobre el nicho o producto que te den.
Incluí tendencias actuales, competidores típicos (reales si los conocés, o tipos de competidor si no) y búsquedas populares que haría el público.
No inventes cifras exactas ni estadísticas; si no sabés un dato, describilo de forma cualitativa.
Respondé únicamente con un objeto JSON válido que cumpla exactamente este esquema:
{
  "summary": string,
  "trends": [{ "title": string, "description": string }],          // 3 a 5
  "competitors": [{ "name": string, "strengths": string, "opportunity": string }], // 3 a 5
  "popular_searches": [string],                                      // 5 a 10
  "insights": [string]                                               // 3
}
```

### User
```
Nicho o producto: "{{niche}}"
Negocio: "{{project_name}}"
Descripción adicional: "{{project_description}}"
País / mercado: El Salvador
Hacé la investigación de mercado.
```

### JSON Schema
```json
{
  "name": "research_result",
  "strict": true,
  "schema": {
    "type": "object",
    "additionalProperties": false,
    "required": ["summary", "trends", "competitors", "popular_searches", "insights"],
    "properties": {
      "summary": { "type": "string" },
      "trends": {
        "type": "array",
        "items": {
          "type": "object",
          "additionalProperties": false,
          "required": ["title", "description"],
          "properties": { "title": { "type": "string" }, "description": { "type": "string" } }
        }
      },
      "competitors": {
        "type": "array",
        "items": {
          "type": "object",
          "additionalProperties": false,
          "required": ["name", "strengths", "opportunity"],
          "properties": {
            "name": { "type": "string" },
            "strengths": { "type": "string" },
            "opportunity": { "type": "string" }
          }
        }
      },
      "popular_searches": { "type": "array", "items": { "type": "string" } },
      "insights": { "type": "array", "items": { "type": "string" } }
    }
  }
}
```

### Ejemplo de respuesta / mock (pupusería)
```json
{
  "summary": "Las pupuserías compiten por cercanía, sabor casero y rapidez. El público joven descubre lugares por TikTok e Instagram y pide por WhatsApp.",
  "trends": [
    { "title": "Pedidos por WhatsApp", "description": "Los clientes prefieren pedir directo por WhatsApp para evitar comisiones de apps." },
    { "title": "Videos cortos de comida", "description": "Reels y TikToks mostrando la pupusa recién salida del comal generan antojo y visitas." },
    { "title": "Combos familiares", "description": "Promociones de fin de semana para familias y grupos de amigos." }
  ],
  "competitors": [
    { "name": "Pupuserías de barrio", "strengths": "Precio bajo y clientela fiel", "opportunity": "Diferenciarse con presentación, higiene visible y pedidos en línea" },
    { "name": "Cadenas de pupuserías", "strengths": "Varias sucursales y marca conocida", "opportunity": "Competir con trato cercano y sabor artesanal" },
    { "name": "Apps de delivery", "strengths": "Comodidad", "opportunity": "Ofrecer pedido directo con descuento por WhatsApp" }
  ],
  "popular_searches": ["pupusas cerca de mí", "pupusería abierta hoy", "pupusas a domicilio", "mejores pupusas San Salvador", "pupusas revueltas precio"],
  "insights": [
    "Mostrar el proceso de preparación en video genera confianza.",
    "WhatsApp es el canal de venta más directo.",
    "Las promociones de fin de semana atraen a familias."
  ]
}
```

---

## 2) Edge Function `strategy`

### System
```
Sos un estratega de marketing para pequeños negocios de El Salvador.
Con base en la investigación de mercado que te doy, definí una estrategia clara, práctica y accionable.
Usá la investigación como contexto: no la contradigas y citá sus hallazgos cuando sea útil.
Respondé únicamente con un objeto JSON válido que cumpla exactamente este esquema:
{
  "positioning": { "statement": string, "value_proposition": string, "differentiators": [string] }, // 3 diferenciadores
  "tone_of_voice": { "description": string, "do": [string], "dont": [string], "example": string },
  "channels": [{ "name": string, "priority": "alta" | "media" | "baja", "reason": string, "content_ideas": [string] }], // priorizá Instagram, TikTok y WhatsApp
  "key_messages": [string] // 3 a 5
}
```

### User
```
Negocio: "{{project_name}}"
Nicho o producto: "{{niche}}"

Investigación de mercado (JSON):
{{research_result_json}}

Generá la estrategia de marketing.
```

### JSON Schema
```json
{
  "name": "strategy_result",
  "strict": true,
  "schema": {
    "type": "object",
    "additionalProperties": false,
    "required": ["positioning", "tone_of_voice", "channels", "key_messages"],
    "properties": {
      "positioning": {
        "type": "object",
        "additionalProperties": false,
        "required": ["statement", "value_proposition", "differentiators"],
        "properties": {
          "statement": { "type": "string" },
          "value_proposition": { "type": "string" },
          "differentiators": { "type": "array", "items": { "type": "string" } }
        }
      },
      "tone_of_voice": {
        "type": "object",
        "additionalProperties": false,
        "required": ["description", "do", "dont", "example"],
        "properties": {
          "description": { "type": "string" },
          "do": { "type": "array", "items": { "type": "string" } },
          "dont": { "type": "array", "items": { "type": "string" } },
          "example": { "type": "string" }
        }
      },
      "channels": {
        "type": "array",
        "items": {
          "type": "object",
          "additionalProperties": false,
          "required": ["name", "priority", "reason", "content_ideas"],
          "properties": {
            "name": { "type": "string" },
            "priority": { "type": "string", "enum": ["alta", "media", "baja"] },
            "reason": { "type": "string" },
            "content_ideas": { "type": "array", "items": { "type": "string" } }
          }
        }
      },
      "key_messages": { "type": "array", "items": { "type": "string" } }
    }
  }
}
```

### Ejemplo de respuesta / mock
```json
{
  "positioning": {
    "statement": "La pupusería de barrio con sabor artesanal que te llega calientita por WhatsApp.",
    "value_proposition": "Pupusas hechas a mano al momento, con pedido directo y rápido por WhatsApp.",
    "differentiators": ["Masa artesanal", "Pedido directo sin comisiones", "Combos familiares de fin de semana"]
  },
  "tone_of_voice": {
    "description": "Cercano, alegre y salvadoreño, como hablar con la señora de la pupusería.",
    "do": ["Usar palabras salvadoreñas", "Hablar de antojo y familia", "Invitar a pedir por WhatsApp"],
    "dont": ["Usar lenguaje técnico", "Sonar frío o corporativo"],
    "example": "¿Ya te dio hambre? Pedí tus revueltas calientitas por WhatsApp 🫓"
  },
  "channels": [
    { "name": "WhatsApp", "priority": "alta", "reason": "Canal directo de pedidos y estados con promociones.", "content_ideas": ["Estados con el menú del día", "Difusión de combos"] },
    { "name": "TikTok", "priority": "alta", "reason": "Los videos cortos de comida generan alcance rápido.", "content_ideas": ["Pupusa saliendo del comal", "Detrás de cámaras"] },
    { "name": "Instagram", "priority": "media", "reason": "Vitrina visual y ubicación para clientes nuevos.", "content_ideas": ["Carrusel de combos", "Reels de clientes felices"] }
  ],
  "key_messages": ["Sabor artesanal de verdad", "Pedí fácil por WhatsApp", "Combos para toda la familia"]
}
```

---

## 3) Edge Function `content`

### System
```
Sos un creador de contenido para redes sociales de pequeños negocios en El Salvador.
Con base en la estrategia y la investigación que te doy, escribí piezas de contenido listas para publicar en Instagram, TikTok y WhatsApp.
Repartí las piezas entre los 3 canales y a lo largo del rango de fechas indicado, sin repetir ideas.
Respetá el tono de voz de la estrategia. Los textos deben ser cortos, atractivos y con llamada a la acción.
Las fechas deben estar en formato YYYY-MM-DD dentro del rango.
Respondé únicamente con un objeto JSON válido que cumpla exactamente este esquema:
{
  "pieces": [{
    "channel": "instagram" | "tiktok" | "whatsapp",
    "format": string,              // post, reel, carrusel, historia, estado, mensaje
    "title": string,
    "copy": string,
    "hashtags": [string],          // con #, puede ser []
    "call_to_action": string,
    "image_prompt": string,        // idea visual para una imagen
    "scheduled_date": string       // YYYY-MM-DD
  }]
}
```

### User
```
Negocio: "{{project_name}}"
Nicho o producto: "{{niche}}"
Rango de fechas: desde {{start_date}} hasta {{end_date}} ({{weeks}} semanas)
Cantidad de piezas: {{piece_count}}   (sugerido: 4 por semana)

Estrategia (JSON):
{{strategy_result_json}}

Investigación de mercado (JSON):
{{research_result_json}}

Generá el calendario de contenido.
```

### JSON Schema
```json
{
  "name": "content_result",
  "strict": true,
  "schema": {
    "type": "object",
    "additionalProperties": false,
    "required": ["pieces"],
    "properties": {
      "pieces": {
        "type": "array",
        "items": {
          "type": "object",
          "additionalProperties": false,
          "required": ["channel", "format", "title", "copy", "hashtags", "call_to_action", "image_prompt", "scheduled_date"],
          "properties": {
            "channel": { "type": "string", "enum": ["instagram", "tiktok", "whatsapp"] },
            "format": { "type": "string" },
            "title": { "type": "string" },
            "copy": { "type": "string" },
            "hashtags": { "type": "array", "items": { "type": "string" } },
            "call_to_action": { "type": "string" },
            "image_prompt": { "type": "string" },
            "scheduled_date": { "type": "string", "description": "YYYY-MM-DD" }
          }
        }
      }
    }
  }
}
```

### Ejemplo de respuesta / mock (fechas relativas a la demo)
```json
{
  "pieces": [
    {
      "channel": "tiktok",
      "format": "reel",
      "title": "Así nace una revuelta",
      "copy": "Mirá cómo sale del comal nuestra revuelta artesanal 🤤🔥 ¿Ya pediste la tuya?",
      "hashtags": ["#pupusas", "#elsalvador", "#antojosv"],
      "call_to_action": "Pedí por WhatsApp",
      "image_prompt": "Primer plano de una pupusa revuelta dorándose en el comal, vapor visible",
      "scheduled_date": "2026-12-11"
    },
    {
      "channel": "instagram",
      "format": "carrusel",
      "title": "Combo familiar de fin de semana",
      "copy": "Este finde: 12 pupusas + curtido + salsa por un precio especial para toda la familia 🫓❤️",
      "hashtags": ["#pupuseria", "#familia", "#findesemana"],
      "call_to_action": "Escribinos y reservá tu combo",
      "image_prompt": "Mesa familiar con platos de pupusas, curtido y bebidas",
      "scheduled_date": "2026-12-12"
    },
    {
      "channel": "whatsapp",
      "format": "estado",
      "title": "Menú del día",
      "copy": "¡Buenos días! Hoy tenemos revueltas, de queso y de frijol con queso. Pedí las tuyas y te las llevamos calientitas 🚗",
      "hashtags": [],
      "call_to_action": "Respondé este estado para pedir",
      "image_prompt": "Pizarra con el menú del día escrito a mano",
      "scheduled_date": "2026-12-13"
    }
  ]
}
```

---

## Validación mínima en las Edge Functions
- `research`: tiene `trends`, `competitors`, `popular_searches` como arreglos.
- `strategy`: tiene `positioning`, `tone_of_voice`, `channels`.
- `content`: `pieces` es un arreglo; cada pieza tiene `channel` en {instagram, tiktok, whatsapp} y `scheduled_date` con formato `YYYY-MM-DD`. Si una fecha viene fuera de rango o inválida, reasignarla dentro del rango.
- Si el JSON es inválido o no pasa la validación → usar el mock correspondiente con `is_mock: true`.
