import type { ContentPiece, Research, ResearchResult, Strategy, StrategyResult, WorkspaceProject } from '../types/db';
import { id } from './store';
import { localDateISO } from './dates';

export function mockResearch(niche: string): ResearchResult {
  const isFood = /pupus|comida|caf[eé]|restaurante|postre|antoj/i.test(niche);
  return {
    summary: isFood
      ? 'Los negocios de comida local compiten con sabor auténtico, cercanía y rapidez. Los videos breves abren el apetito y WhatsApp facilita pedidos directos.'
      : `En ${niche || 'este nicho'}, las personas descubren marcas en redes sociales y valoran una propuesta clara, cercana y fácil de contactar.`,
    trends: [
      { title: 'Videos cortos que muestran el proceso', description: 'Reels y TikToks detrás de cámaras ayudan a presentar el producto de forma auténtica.' },
      { title: 'Pedidos y consultas por WhatsApp', description: 'La conversación directa reduce pasos entre el interés y la compra.' },
      { title: 'Contenido local y cercano', description: 'Referencias a la comunidad y sus rutinas hacen que la marca se sienta familiar.' },
    ],
    competitors: [
      { name: 'Negocios del barrio', strengths: 'Cercanía y clientela recurrente.', opportunity: 'Destacar una experiencia consistente y facilitar el contacto.' },
      { name: 'Marcas establecidas', strengths: 'Mayor reconocimiento y variedad.', opportunity: 'Competir con trato personalizado y contenido auténtico.' },
      { name: 'Tiendas en redes sociales', strengths: 'Publican con frecuencia y responden rápido.', opportunity: 'Diferenciarse con una propuesta más clara y una identidad propia.' },
    ],
    popular_searches: ['opciones cerca de mí', 'recomendaciones en San Salvador', 'precios y promociones', 'pedir por WhatsApp', 'mejor opción para hoy'],
    insights: ['Mostrá el producto y su preparación con videos breves.', 'Hacé visible cómo comprar o reservar en cada publicación.', 'Usá historias de clientes y referencias locales para generar confianza.'],
  };
}

export function mockStrategy(niche: string): StrategyResult {
  return {
    positioning: {
      statement: `${niche || 'Tu negocio'}: una opción cercana, confiable y hecha con dedicación para la comunidad salvadoreña.`,
      value_proposition: 'Una experiencia sencilla y personal, con atención directa y una propuesta que se adapta a lo que la gente busca.',
      differentiators: ['Atención cálida y directa por WhatsApp.', 'Contenido auténtico que muestra el trabajo detrás de cada producto.', 'Conocimiento de la comunidad y sus preferencias.'],
    },
    tone_of_voice: {
      description: 'Cercano, optimista y conversado. Hablamos como un negocio local que conoce a sus clientes.',
      do: ['Usar voseo salvadoreño y frases sencillas.', 'Contar historias reales del negocio.', 'Invitar a conversar sin presionar.'],
      dont: ['Prometer resultados que no podemos asegurar.', 'Usar lenguaje distante o demasiado técnico.', 'Llenar cada mensaje de promociones.'],
      example: '¡Qué gusto saludarte! Contanos qué se te antoja y te ayudamos a elegir. 💛',
    },
    channels: [
      { name: 'Instagram', priority: 'alta', reason: 'Ideal para mostrar el producto y cultivar una comunidad visual.', content_ideas: ['Reels detrás de cámaras', 'Historias con preguntas'] },
      { name: 'WhatsApp', priority: 'alta', reason: 'Canal directo para consultas, pedidos y seguimiento.', content_ideas: ['Estados con novedades', 'Respuestas rápidas'] },
      { name: 'TikTok', priority: 'media', reason: 'Permite descubrir el negocio con videos naturales y breves.', content_ideas: ['Proceso en 15 segundos', 'Un día en el negocio'] },
    ],
    key_messages: ['Hecho con dedicación y pensado para vos.', 'Estamos cerca y te atendemos directamente.', 'Escribinos: te ayudamos a encontrar justo lo que buscás.'],
  };
}

export function mockPieces(project: WorkspaceProject, weeks: number): ContentPiece[] {
  const start = new Date();
  const ideas = [
    ['instagram', 'reel', 'Así se prepara nuestro favorito', 'Mirá de cerca todo el cuidado que ponemos en cada detalle. ✨', ['#hecholocal', '#elsalvador'], 'Escribinos por WhatsApp'],
    ['whatsapp', 'estado', 'Novedades de la semana', '¡Hola! Ya estamos preparando cosas bonitas para vos. Escribinos y te contamos qué hay disponible hoy. 💬', [], 'Respondé este estado'],
    ['tiktok', 'video', 'Un vistazo detrás de cámaras', 'Un poquito de lo que pasa antes de que llegue a tus manos. ¿Qué te gustaría ver después? 👀', ['#negociolocal', '#sv'], 'Dejanos tu comentario'],
    ['instagram', 'carrusel', 'Tres razones para elegirnos', 'Cercanía, dedicación y una atención hecha a tu medida. Deslizá para conocernos mejor. 💛', ['#emprendimiento', '#san salvador'], 'Guardá esta publicación'],
    ['whatsapp', 'mensaje', 'Una invitación especial', 'Gracias por acompañar a este negocio local. Si tenés una pregunta, aquí estamos para ayudarte. 😊', [], 'Escribinos cuando querás'],
    ['tiktok', 'reel', 'Lo que más nos preguntan', 'Respondemos una de las preguntas que nos hacen seguido. ¿Tenés otra? Dejala aquí abajo. 🙌', ['#preguntas', '#elsalvador'], 'Comentá tu pregunta'],
    ['instagram', 'historia', 'Queremos leerte', '¿Qué te gustaría ver más por aquí? Votá y ayudanos a crear contenido para vos. 🗳️', ['#comunidad'], 'Respondé la encuesta'],
    ['whatsapp', 'estado', 'Un recordatorio para hoy', 'Un saludo de parte de todo el equipo. Estamos disponibles para atenderte y compartirte más información. ☀️', [], 'Mandanos un mensaje'],
  ] as const;
  return ideas.slice(0, weeks * 4).map((idea, index) => {
    const date = new Date(start); date.setDate(start.getDate() + index * 2 + 1);
    return {
      id: id(), project_id: project.id, channel: idea[0] as ContentPiece['channel'], format: idea[1], title: idea[2], copy: idea[3],
      hashtags: [...idea[4]], call_to_action: idea[5], image_prompt: 'Una escena auténtica y luminosa del negocio, con estilo editorial local.',
      scheduled_date: localDateISO(date), status: 'borrador', created_at: new Date().toISOString(),
    };
  });
}

export function makeDemoProject(): WorkspaceProject {
  const now = new Date().toISOString();
  const project: WorkspaceProject = {
    id: id(), name: 'Pupusería La Bendición', niche: 'Pupusas artesanales a domicilio en San Salvador',
    description: 'Pupusas hechas a mano, con ingredientes frescos y entrega a domicilio.', current_step: 3, created_at: now,
    research: null, strategy: null, pieces: [],
  };
  project.research = { id: id(), project_id: project.id, query: project.niche, result: mockResearch(project.niche), from_cache: false, is_mock: true, created_at: now };
  project.strategy = { id: id(), project_id: project.id, result: mockStrategy(project.niche), is_mock: true, created_at: now };
  project.pieces = mockPieces(project, 2);
  return project;
}

export function mockResearchRow(project: WorkspaceProject): Research {
  return { id: id(), project_id: project.id, query: project.niche, result: mockResearch(project.niche), from_cache: false, is_mock: true, created_at: new Date().toISOString() };
}
export function mockStrategyRow(project: WorkspaceProject): Strategy {
  return { id: id(), project_id: project.id, result: mockStrategy(project.niche), is_mock: true, created_at: new Date().toISOString() };
}
