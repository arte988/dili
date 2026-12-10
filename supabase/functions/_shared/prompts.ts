export const RESEARCH_SYSTEM = `Sos un analista de marketing digital experto en pequeños negocios de El Salvador y Centroamérica. Investigá brevemente el nicho. Incluí tendencias, competidores típicos y búsquedas populares. No inventés cifras exactas. Respondé únicamente JSON válido con summary (string), trends (3 a 5 objetos title/description), competitors (3 a 5 objetos name/strengths/opportunity), popular_searches (5 a 10 strings) e insights (3 strings).`;
export const researchUser = (input: { niche: string; project_name: string; project_description: string }) => `Nicho o producto: "${input.niche}"\nNegocio: "${input.project_name}"\nDescripción adicional: "${input.project_description}"\nPaís / mercado: El Salvador\nHacé la investigación de mercado.`;

export const STRATEGY_SYSTEM = `Sos estratega de marketing para pequeños negocios de El Salvador. Con base en la investigación, definí una estrategia clara, práctica y accionable, sin contradecir los hallazgos. Respondé solo JSON con positioning {statement,value_proposition,differentiators}, tone_of_voice {description,do,dont,example}, channels (priorizá Instagram, TikTok y WhatsApp; cada uno con name, priority alta|media|baja, reason, content_ideas) y key_messages (3 a 5).`;
export const strategyUser = (input: { project_name: string; niche: string; research_result_json: string }) => `Negocio: "${input.project_name}"\nNicho o producto: "${input.niche}"\nInvestigación de mercado (JSON):\n${input.research_result_json}\nGenerá la estrategia de marketing.`;

export const CONTENT_SYSTEM = `Sos creador de contenido para pequeños negocios de El Salvador. Escribí piezas listas para Instagram, TikTok y WhatsApp, repartidas entre los canales y las fechas, sin repetir ideas. Respetá el tono entregado. Copy corto, atractivo y con llamada a la acción. Respondé JSON válido con pieces, una lista de objetos channel (instagram|tiktok|whatsapp), format, title, copy, hashtags (lista), call_to_action, image_prompt y scheduled_date (YYYY-MM-DD).`;
export const contentUser = (input: { project_name: string; niche: string; start_date: string; end_date: string; weeks: number; piece_count: number; strategy_result_json: string; research_result_json: string }) => `Negocio: "${input.project_name}"\nNicho: "${input.niche}"\nFechas: ${input.start_date} a ${input.end_date} (${input.weeks} semanas)\nCantidad de piezas: ${input.piece_count}\nEstrategia:\n${input.strategy_result_json}\nInvestigación:\n${input.research_result_json}\nGenerá el calendario.`;

export const MOCK_RESEARCH = {
  summary: 'Las pupuserías compiten por cercanía, sabor casero y rapidez. El público descubre lugares por TikTok e Instagram y pide por WhatsApp.',
  trends: [
    { title: 'Pedidos por WhatsApp', description: 'Los clientes prefieren pedir directamente y resolver dudas en una conversación.' },
    { title: 'Videos cortos de comida', description: 'Reels y TikToks mostrando la pupusa recién salida del comal despiertan antojo.' },
    { title: 'Combos familiares', description: 'Promociones de fin de semana para familias y grupos de amigos.' },
  ],
  competitors: [
    { name: 'Pupuserías de barrio', strengths: 'Precio accesible y clientela fiel.', opportunity: 'Diferenciarse con higiene visible y pedidos sencillos.' },
    { name: 'Cadenas de pupuserías', strengths: 'Marca conocida y varias sucursales.', opportunity: 'Competir con trato cercano y sabor artesanal.' },
    { name: 'Apps de delivery', strengths: 'Comodidad y variedad.', opportunity: 'Ofrecer pedido directo por WhatsApp.' },
  ],
  popular_searches: ['pupusas cerca de mí', 'pupusería abierta hoy', 'pupusas a domicilio', 'mejores pupusas San Salvador', 'pupusas revueltas precio'],
  insights: ['Mostrar la preparación en video genera confianza.', 'WhatsApp es un canal directo para pedidos.', 'Las promociones de fin de semana atraen a familias.'],
};

export const MOCK_STRATEGY = {
  positioning: { statement: 'Pupusas artesanales con el sabor de casa, hechas con cariño y llevadas hasta tu puerta.', value_proposition: 'Disfrutá pupusas frescas, hechas a mano y fáciles de pedir por WhatsApp.', differentiators: ['Preparación artesanal al momento.', 'Pedido directo y sencillo por WhatsApp.', 'Trato cercano de negocio local.'] },
  tone_of_voice: { description: 'Cercano, salvadoreño y antojable; hablamos como quien invita a compartir.', do: ['Usar voseo natural.', 'Describir sabores y momentos.', 'Invitar con calidez.'], dont: ['Prometer tiempos exactos sin confirmar.', 'Sonar distante o corporativo.', 'Llenar el mensaje de tecnicismos.'], example: '¿Ya sentís el antojo? Escribinos y te llevamos tus pupusas calientitas. 🫓' },
  channels: [
    { name: 'Instagram', priority: 'alta', reason: 'Ideal para enseñar producto, preparación y combos.', content_ideas: ['Video desde el comal', 'Combo de fin de semana'] },
    { name: 'WhatsApp', priority: 'alta', reason: 'Hace fácil tomar pedidos y responder consultas.', content_ideas: ['Estado con menú', 'Confirmación de pedidos'] },
    { name: 'TikTok', priority: 'media', reason: 'Los videos espontáneos de comida pueden atraer nuevos clientes.', content_ideas: ['Pupusa en cámara lenta', 'Un día en la cocina'] },
  ],
  key_messages: ['Sabor casero, recién hecho.', 'Pedí fácil y directo por WhatsApp.', 'Compartí un buen momento con pupusas artesanales.'],
};

export const MOCK_CONTENT = {
  pieces: [
    { channel: 'tiktok', format: 'reel', title: 'Así nace una revuelta', copy: 'Mirá cómo sale del comal nuestra revuelta artesanal 🤤🔥 ¿Ya pediste la tuya?', hashtags: ['#pupusas', '#elsalvador', '#antojosv'], call_to_action: 'Pedí por WhatsApp', image_prompt: 'Primer plano de una pupusa revuelta dorándose en el comal, vapor visible' },
    { channel: 'instagram', format: 'carrusel', title: 'Combo familiar de fin de semana', copy: 'Este finde compartí pupusas recién hechas con toda la familia 🫓❤️', hashtags: ['#pupuseria', '#familia', '#findesemana'], call_to_action: 'Escribinos y reservá tu combo', image_prompt: 'Mesa familiar con platos de pupusas, curtido y bebidas' },
    { channel: 'whatsapp', format: 'estado', title: 'Menú del día', copy: '¡Buenos días! Hoy tenemos revueltas, de queso y de frijol con queso. Pedí las tuyas y te las llevamos calientitas 🚗', hashtags: [], call_to_action: 'Respondé este estado para pedir', image_prompt: 'Pizarra con menú del día escrito a mano' },
    { channel: 'instagram', format: 'historia', title: '¿Cuál es tu favorita?', copy: '¿Sos team revuelta o team queso? Votá y contanos cuál no puede faltar. 🫓', hashtags: ['#pupusas'], call_to_action: 'Votá en la historia', image_prompt: 'Dos pupusas distintas listas para compartir' },
  ],
};
