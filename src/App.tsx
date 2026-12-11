import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import type { ContentPiece, PieceStatus, Research, Strategy, WorkspaceProject } from './types/db';
import { supabase, supabaseConfigured } from './lib/supabase';
import { id, readProjects, writeProjects } from './lib/store';
import { localDateISO } from './lib/dates';
import { makeDemoProject, mockPieces, mockResearchRow, mockStrategyRow } from './lib/mock';
import { runContent, runResearch, runStrategy } from './lib/api';

const logoHorizontal = '/brand/dili-horizontal-opcion1.svg';
const channels = {
  instagram: { name: 'Instagram', icon: '📸', classes: 'bg-[#F6E6EA] text-[#8E3B57]' },
  tiktok: { name: 'TikTok', icon: '🎵', classes: 'bg-[#111111] text-white' },
  whatsapp: { name: 'WhatsApp', icon: '💬', classes: 'bg-[#E4EFE6] text-[#2F6B45]' },
};
const dateLabel = (date: string, options?: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-SV', options ?? { day: 'numeric', month: 'long' }).format(new Date(`${date}T12:00:00`));

async function fetchRemoteProjects(userId: string): Promise<WorkspaceProject[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('projects').select('*').eq('user_id', userId).order('created_at', { ascending: false });
  if (error) throw error;
  return Promise.all((data ?? []).map(async (project) => {
    const [researchRes, strategyRes, piecesRes] = await Promise.all([
      supabase!.from('research').select('*').eq('project_id', project.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      supabase!.from('strategies').select('*').eq('project_id', project.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      supabase!.from('content_pieces').select('*').eq('project_id', project.id).order('scheduled_date', { ascending: true }),
    ]);
    return { ...project, research: researchRes.data as Research | null, strategy: strategyRes.data as Strategy | null, pieces: (piecesRes.data ?? []) as ContentPiece[] };
  }));
}

function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => localStorage.getItem('dili-theme') === 'light' ? 'light' : 'dark');
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const [projects, setProjects] = useState<WorkspaceProject[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [toast, setToast] = useState('');
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [drawerPiece, setDrawerPiece] = useState<ContentPiece | null>(null);
  const activeProject = projects.find((project) => project.id === activeId) ?? null;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('dili-theme', theme);
  }, [theme]);

  const refreshRemote = useCallback(async (userId: string) => {
    if (!supabase) return;
    try { setProjects(await fetchRemoteProjects(userId)); }
    catch (error) { console.error(error); setToast('No pudimos cargar tus proyectos.'); }
  }, []);

  useEffect(() => {
    if (!supabase) {
      const remembered = localStorage.getItem('dili-demo-session');
      if (remembered) {
        const sessionUser = JSON.parse(remembered) as { id: string; email: string };
        setUser(sessionUser); setProjects(readProjects());
      }
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(async ({ data }) => {
      const session = data.session;
      if (session?.user) {
        const nextUser = { id: session.user.id, email: session.user.email ?? '' };
        setUser(nextUser); await refreshRemote(nextUser.id);
      }
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const nextUser = { id: session.user.id, email: session.user.email ?? '' };
        setUser(nextUser); window.setTimeout(() => void refreshRemote(nextUser.id), 0);
      } else setUser(null);
    });
    return () => subscription.unsubscribe();
  }, [refreshRemote]);

  useEffect(() => {
    if (!supabase && user) writeProjects(projects);
  }, [projects, user]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const client = supabase;
    if (!client || !activeProject || !user) return;
    const channel = client.channel(`content-${activeProject.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'content_pieces', filter: `project_id=eq.${activeProject.id}` }, async () => {
        const { data } = await supabase!.from('content_pieces').select('*').eq('project_id', activeProject.id).order('scheduled_date', { ascending: true });
        setProjects((current) => current.map((project) => project.id === activeProject.id ? { ...project, pieces: (data ?? []) as ContentPiece[] } : project));
        setToast('Actualizado en vivo');
      }).subscribe();
    return () => { void client.removeChannel(channel); };
  }, [activeProject?.id, user]);

  function replaceProject(idToUpdate: string, updater: (project: WorkspaceProject) => WorkspaceProject) {
    setProjects((current) => current.map((project) => project.id === idToUpdate ? updater(project) : project));
  }

  async function handleAuth(event: FormEvent<HTMLFormElement>, mode: 'login' | 'signup') {
    event.preventDefault(); setAuthError(''); setAuthBusy(true);
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    try {
      if (!supabase) {
        const demoUser = { id: 'demo-local', email: email || 'demo@dili.app' };
        localStorage.setItem('dili-demo-session', JSON.stringify(demoUser));
        setProjects(readProjects()); setUser(demoUser); return;
      }
      const result = mode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
      if (result.error) throw result.error;
      if (mode === 'signup' && !result.data.session) setAuthError('Revisá tu correo para confirmar la cuenta y después iniciá sesión.');
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      setAuthError(mode === 'login' ? 'Correo o contraseña incorrectos.' : message || 'No pudimos crear la cuenta. Intentá de nuevo.');
    } finally { setAuthBusy(false); }
  }

  async function logout() {
    if (supabase) await supabase.auth.signOut();
    else localStorage.removeItem('dili-demo-session');
    setUser(null); setProjects([]); setActiveId(null);
  }

  async function createProject(name: string, niche: string, description: string) {
    const now = new Date().toISOString();
    let project: WorkspaceProject;
    if (supabase) {
      const { data, error } = await supabase.from('projects').insert({ name, niche, description: description || null }).select().single();
      if (error) throw error;
      project = { ...data, research: null, strategy: null, pieces: [] } as WorkspaceProject;
    } else {
      project = { id: id(), name, niche, description: description || null, current_step: 1, created_at: now, research: null, strategy: null, pieces: [] };
    }
    setProjects((current) => [project, ...current]); setNewProjectOpen(false); setActiveId(project.id); setStep(1);
  }

  async function addDemoProject() {
    const demo = makeDemoProject();
    if (supabase && user) {
      const { data: projectRow, error: projectError } = await supabase.from('projects').insert({ name: demo.name, niche: demo.niche, description: demo.description, current_step: 3 }).select().single();
      if (projectError) throw projectError;
      const project = { ...demo, id: projectRow.id };
      const { data: researchRow, error: researchError } = await supabase.from('research').insert({ project_id: project.id, query: demo.niche, result: demo.research!.result, is_mock: true }).select().single();
      if (researchError) throw researchError;
      const { data: strategyRow, error: strategyError } = await supabase.from('strategies').insert({ project_id: project.id, research_id: researchRow.id, result: demo.strategy!.result, is_mock: true }).select().single();
      if (strategyError) throw strategyError;
      const { data: pieceRows, error: piecesError } = await supabase.from('content_pieces').insert(demo.pieces.map(({ id: _id, created_at: _created, ...piece }) => ({ ...piece, project_id: project.id, strategy_id: strategyRow.id }))).select();
      if (piecesError) throw piecesError;
      const complete = { ...project, research: researchRow as Research, strategy: strategyRow as Strategy, pieces: (pieceRows ?? []) as ContentPiece[] };
      setProjects((current) => [complete, ...current]); setActiveId(complete.id); setStep(1);
      return;
    }
    setProjects((current) => [demo, ...current]); setActiveId(demo.id); setStep(1);
  }

  async function generateResearch() {
    if (!activeProject) return;
    setAuthBusy(true);
    try {
      let research: Research;
      if (supabase) {
        try {
          const response = await runResearch(activeProject.id, activeProject.niche);
          research = { ...response.research, from_cache: response.from_cache, is_mock: response.is_mock, similarity: response.similarity };
        } catch {
          const fallback = mockResearchRow(activeProject);
          const { data, error } = await supabase.from('research').insert({ project_id: activeProject.id, query: fallback.query, result: fallback.result, is_mock: true }).select().single();
          if (error) throw error;
          research = data as Research;
        }
      } else research = mockResearchRow(activeProject);
      replaceProject(activeProject.id, (project) => ({ ...project, research, strategy: null, pieces: [], current_step: 1 }));
      setStep(1); setToast(research.from_cache ? 'Investigación reutilizada ✓' : 'Investigación lista ✓');
    } catch { setToast('No pudimos guardar la investigación. Revisá la conexión.'); }
    finally { setAuthBusy(false); }
  }

  async function generateStrategy() {
    if (!activeProject?.research) return;
    setAuthBusy(true);
    try {
      let strategy: Strategy;
      if (supabase) {
        try { strategy = (await runStrategy(activeProject.id)).strategy; }
        catch {
          const fallback = mockStrategyRow(activeProject);
          const { data, error } = await supabase.from('strategies').insert({ project_id: activeProject.id, research_id: activeProject.research.id, result: fallback.result, is_mock: true }).select().single();
          if (error) throw error;
          strategy = data as Strategy;
        }
        await supabase.from('projects').update({ current_step: 2 }).eq('id', activeProject.id);
      } else strategy = mockStrategyRow(activeProject);
      replaceProject(activeProject.id, (project) => ({ ...project, strategy, pieces: [], current_step: 2 }));
      setStep(2); setToast('Estrategia lista ✓');
    } catch { setToast('No pudimos guardar la estrategia. Revisá la conexión.'); }
    finally { setAuthBusy(false); }
  }

  async function generateContent(weeks: number) {
    if (!activeProject?.strategy) return;
    setAuthBusy(true);
    try {
      let pieces: ContentPiece[];
      if (supabase) {
        try { pieces = (await runContent(activeProject.id, weeks)).pieces; }
        catch {
          const fallback = mockPieces(activeProject, weeks);
          const rows = fallback.map(({ id: _id, created_at: _created, ...piece }) => ({ ...piece, strategy_id: activeProject.strategy!.id }));
          const { data, error } = await supabase.from('content_pieces').insert(rows).select();
          if (error) throw error;
          pieces = (data ?? []) as ContentPiece[];
        }
        await supabase.from('projects').update({ current_step: 3 }).eq('id', activeProject.id);
      } else pieces = mockPieces(activeProject, weeks);
      replaceProject(activeProject.id, (project) => ({ ...project, pieces: [...project.pieces, ...pieces], current_step: 3 }));
      setStep(3); setToast('Tu calendario está listo ✓');
    } catch { setToast('No pudimos guardar el contenido. Revisá la conexión.'); }
    finally { setAuthBusy(false); }
  }

  async function updatePiece(pieceId: string, updates: Partial<ContentPiece>) {
    if (!activeProject) return;
    if (supabase) {
      const { error } = await supabase.from('content_pieces').update(updates).eq('id', pieceId);
      if (error) { setToast('No se pudo guardar el cambio.'); return; }
    }
    replaceProject(activeProject.id, (project) => ({ ...project, pieces: project.pieces.map((piece) => piece.id === pieceId ? { ...piece, ...updates } : piece) }));
    const latest = activeProject.pieces.find((piece) => piece.id === pieceId);
    if (latest && drawerPiece?.id === pieceId) setDrawerPiece({ ...latest, ...updates });
    setToast('Guardado ✓');
  }

  async function uploadImage(piece: ContentPiece, file: File) {
    if (!activeProject || !user) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) throw new Error('La imagen debe ser png, jpg o webp y pesar menos de 5 MB.');
    if (supabase) {
      const extension = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
      const path = `${user.id}/${piece.id}.${extension}`;
      const { error } = await supabase.storage.from('content-images').upload(path, file, { upsert: true });
      if (error) throw error;
      await updatePiece(piece.id, { image_path: path });
    } else {
      const imageData = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('No pudimos leer la imagen.')); reader.readAsDataURL(file);
      });
      await updatePiece(piece.id, { image_path: imageData });
    }
    setToast('Imagen subida ✓');
  }

  if (loading) return <div className="min-h-screen grid place-items-center text-sm text-[#6B6661]">Cargando…</div>;
  if (!user) return <Login theme={theme} onToggleTheme={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')} onSubmit={handleAuth} busy={authBusy} error={authError} />;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Header email={user.email} theme={theme} onToggleTheme={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')} onHome={() => { setActiveId(null); setDrawerPiece(null); }} onLogout={() => void logout()} />
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 md:px-6 md:pt-12">
        {!activeProject ? (
          <ProjectsPage projects={projects} onOpen={(project) => { setActiveId(project.id); setStep(1); }} onNew={() => setNewProjectOpen(true)} onDemo={() => void addDemoProject().catch(() => setToast('No pudimos cargar los datos de demo.'))} />
        ) : (
          <ProjectDashboard project={activeProject} step={step} setStep={setStep} busy={authBusy} onBack={() => setActiveId(null)} onResearch={() => void generateResearch()} onStrategy={() => void generateStrategy()} onContent={generateContent} onPiece={setDrawerPiece} />
        )}
      </main>
      {newProjectOpen && <NewProjectModal onClose={() => setNewProjectOpen(false)} onCreate={createProject} />}
      {drawerPiece && activeProject && <PieceDrawer piece={drawerPiece} userId={user.id} onClose={() => setDrawerPiece(null)} onUpdate={(updates) => void updatePiece(drawerPiece.id, updates)} onUpload={(file) => uploadImage(drawerPiece, file)} onToast={setToast} />}
      {toast && <div role="status" className="fixed bottom-5 left-1/2 z-[80] -translate-x-1/2 rounded-xl bg-[#111] px-4 py-3 text-sm text-white shadow-xl md:left-auto md:right-6 md:translate-x-0">{toast}</div>}
    </div>
  );
}

function Login({ theme, onToggleTheme, onSubmit, busy, error }: { theme: 'dark' | 'light'; onToggleTheme: () => void; onSubmit: (event: FormEvent<HTMLFormElement>, mode: 'login' | 'signup') => void; busy: boolean; error: string }) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  return (
    <main className="relative min-h-screen bg-paper px-5 py-8 text-ink md:flex md:items-center md:justify-center md:px-10">
      <button onClick={onToggleTheme} className="absolute right-5 top-5 min-h-10 rounded-xl border border-line bg-white px-3 py-2 text-xs font-medium text-ink transition hover:bg-paper" aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}>{theme === 'dark' ? '☀️ Modo claro' : '🌙 Modo oscuro'}</button>
      <div className="mx-auto grid w-full max-w-6xl gap-10 md:grid-cols-[1.15fr_.85fr] md:items-center md:gap-16">
        <section className="flex flex-col items-center text-center md:items-start md:text-left">
          <img src={theme === 'dark' ? '/brand/dili-combinado-1-blanco.svg' : '/brand/dili-combinado-1.svg'} alt="dili · Marketing con IA" className="mb-9 w-64 md:mb-12 md:w-[330px]" />
          <p className="mb-3 text-xs font-semibold uppercase tracking-[.22em] text-[#8E4149]">Marketing claro para negocios reales</p>
          <h1 className="max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight md:text-6xl">De tu nicho a un mes de contenido, en minutos.</h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-[#6B6661] md:text-lg">Investigá tu mercado, armá tu estrategia y publicá en Instagram, TikTok y WhatsApp con IA.</p>
          <div className="mt-8 flex items-center gap-2 text-sm font-medium text-[#6B6661] sm:gap-4">
            <span>🔎 Investigación</span><span className="text-[#C9737A]">→</span><span>🎯 Estrategia</span><span className="text-[#C9737A]">→</span><span>📅 Calendario</span>
          </div>
          <div className="mt-10 hidden w-full max-w-lg rounded-3xl border border-line bg-white p-5 md:block">
            <div className="mb-4 flex items-center justify-between"><div><p className="text-xs text-[#6B6661]">Calendario · vista previa</p><p className="mt-1 font-semibold">Una semana con intención</p></div><span className="rounded-full bg-accent-soft px-3 py-1 text-xs text-[#8E4149]">3 canales</span></div>
            <div className="grid grid-cols-3 gap-2"><PreviewChip label="Instagram · Reel" icon="📸"/><PreviewChip label="TikTok · Video" icon="🎵"/><PreviewChip label="WhatsApp · Estado" icon="💬"/></div>
          </div>
        </section>
        <section className="mx-auto w-full max-w-md rounded-3xl border border-line bg-white p-6 shadow-sm md:p-8">
          <div className="mb-6 grid grid-cols-2 rounded-xl bg-[#F4F1ED] p-1 text-sm">
            <button onClick={() => setMode('login')} className={`rounded-lg py-3 font-medium transition ${mode === 'login' ? 'bg-white shadow-sm' : 'text-[#6B6661]'}`}>Iniciar sesión</button>
            <button onClick={() => setMode('signup')} className={`rounded-lg py-3 font-medium transition ${mode === 'signup' ? 'bg-white shadow-sm' : 'text-[#6B6661]'}`}>Crear cuenta</button>
          </div>
          <h2 className="text-2xl font-semibold">{mode === 'login' ? 'Qué bueno verte' : 'Empezá con dili'}</h2>
          <p className="mt-2 text-sm leading-6 text-[#6B6661]">{supabaseConfigured ? 'Ingresá con tu correo y contraseña.' : 'Probá el flujo completo en modo demostración local.'}</p>
          <form className="mt-6 space-y-4" onSubmit={(event) => onSubmit(event, mode)}>
            <label className="block text-sm font-medium">Correo<input required type="email" name="email" placeholder="vos@negocio.com" className="mt-2 w-full rounded-xl border border-[#D6D1CB] bg-white px-4 py-3 outline-none transition focus:border-ink focus:ring-2 focus:ring-accent/30" /></label>
            <label className="block text-sm font-medium">Contraseña<input required minLength={6} type="password" name="password" placeholder="Mínimo 6 caracteres" className="mt-2 w-full rounded-xl border border-[#D6D1CB] bg-white px-4 py-3 outline-none transition focus:border-ink focus:ring-2 focus:ring-accent/30" /></label>
            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button disabled={busy} className="w-full rounded-xl bg-ink px-5 py-3.5 font-semibold text-white transition hover:bg-[#2B2B2B] disabled:opacity-50">{busy ? 'Ingresando…' : mode === 'login' ? 'Ingresar →' : 'Crear mi cuenta →'}</button>
          </form>
          {!supabaseConfigured && <p className="mt-4 text-center text-xs leading-5 text-[#8A827B]">Las generaciones usan datos de ejemplo mientras conectás Supabase.</p>}
          <div className="mt-7 border-t border-line pt-5 text-center text-xs text-[#8A827B]">Hecho con Supabase · Supabase Builder Day San Salvador</div>
        </section>
      </div>
    </main>
  );
}

function PreviewChip({ label, icon }: { label: string; icon: string }) { return <div className="rounded-xl border border-line bg-paper p-3"><p className="text-lg">{icon}</p><p className="mt-2 text-xs font-medium">{label}</p><div className="mt-3 h-1.5 rounded-full bg-[#E7E3DE]"><div className="h-full w-2/3 rounded-full bg-[#C9737A]" /></div></div>; }

function Header({ email, theme, onToggleTheme, onHome, onLogout }: { email: string; theme: 'dark' | 'light'; onToggleTheme: () => void; onHome: () => void; onLogout: () => void }) {
  return <header className="sticky top-0 z-20 border-b border-line bg-white/85 backdrop-blur"><div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-4 md:px-6"><button onClick={onHome} aria-label="Volver a mis proyectos"><img src={theme === 'dark' ? '/brand/dili-horizontal-opcion1-blanco.svg' : logoHorizontal} alt="dili" className="w-[94px] md:w-[108px]" /></button><div className="flex items-center gap-2 sm:gap-3"><span className="hidden max-w-48 truncate text-sm text-[#6B6661] lg:block">{email}</span><button onClick={onToggleTheme} className="min-h-10 rounded-xl border border-line bg-white px-3 text-xs font-medium transition hover:bg-paper sm:text-sm" aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}>{theme === 'dark' ? '☀️ Claro' : '🌙 Oscuro'}</button><button onClick={onLogout} className="min-h-10 rounded-xl border border-line bg-white px-3 text-xs font-medium transition hover:bg-paper sm:text-sm">Cerrar sesión</button></div></div></header>;
}

function ProjectsPage({ projects, onOpen, onNew, onDemo }: { projects: WorkspaceProject[]; onOpen: (project: WorkspaceProject) => void; onNew: () => void; onDemo: () => void }) {
  return <section className="fade-in">
    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-sm font-medium text-[#8E4149]">Tu espacio de trabajo</p><h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Mis proyectos</h1><p className="mt-2 text-[#6B6661]">Elegí un negocio o creá uno nuevo.</p></div><button onClick={onNew} className="min-h-12 rounded-xl bg-ink px-5 py-3 font-semibold text-white transition hover:bg-[#2B2B2B]">+ Nuevo proyecto</button></div>
    {projects.length === 0 ? <div className="mt-10 rounded-3xl border border-dashed border-[#CFC8C0] bg-white px-6 py-14 text-center"><span className="text-4xl">🚀</span><h2 className="mt-4 text-xl font-semibold">Todavía no tenés proyectos</h2><p className="mt-2 text-sm text-[#6B6661]">Creá el primero con tu nicho y empezá a preparar contenido.</p><div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row"><button onClick={onNew} className="min-h-11 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white">Crear proyecto</button><button onClick={onDemo} className="min-h-11 rounded-xl border border-line px-5 py-3 text-sm font-semibold hover:bg-paper">Cargar datos de demo</button></div></div>
      : <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{projects.map((project) => <button key={project.id} onClick={() => onOpen(project)} className="group rounded-2xl border border-line bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-[#CFC8C0] hover:shadow-md"><div className="flex items-start justify-between"><span className="grid h-11 w-11 place-items-center rounded-xl bg-accent-soft text-xl">{/pupus|comida|restaurante/i.test(project.niche) ? '🌮' : '✦'}</span><span className="text-sm text-[#8A827B]">↗</span></div><h2 className="mt-4 text-lg font-semibold">{project.name}</h2><p className="mt-1 line-clamp-2 min-h-10 text-sm text-[#6B6661]">{project.niche}</p><div className="mt-5 flex items-center justify-between border-t border-line pt-4"><span className="flex items-center gap-1.5 text-xs font-medium text-[#6B6661]">{[1,2,3].map((n) => <span key={n} className={`h-2 w-2 rounded-full ${n <= project.current_step ? 'bg-ink' : 'bg-[#E7E3DE]'}`} />)} Paso {project.current_step} de 3</span><span className="text-xs text-[#8A827B]">{dateLabel(project.created_at.slice(0,10), { day: 'numeric', month: 'short', year: 'numeric' })}</span></div></button>)}<button onClick={onDemo} className="min-h-48 rounded-2xl border border-dashed border-[#CFC8C0] bg-white/50 p-5 text-center text-sm font-medium text-[#6B6661] transition hover:bg-white"><span className="mb-2 block text-2xl">✦</span>Agregar datos de demo</button></div>}
  </section>;
}

function NewProjectModal({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string, niche: string, description: string) => Promise<void> }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setBusy(true); setError(''); const form = new FormData(event.currentTarget); try { await onCreate(String(form.get('name')), String(form.get('niche')), String(form.get('description') ?? '')); } catch (reason) { setError(reason instanceof Error ? reason.message : 'No pudimos crear el proyecto.'); } finally { setBusy(false); } }
  return <div className="fixed inset-0 z-40 grid place-items-end bg-black/35 p-0 backdrop-blur-[2px] sm:place-items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section role="dialog" aria-modal="true" aria-labelledby="new-project-title" className="w-full max-w-lg rounded-t-3xl border border-line bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-8"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-[#8E4149]">Un buen plan empieza aquí</p><h2 id="new-project-title" className="mt-1 text-2xl font-semibold">Nuevo proyecto</h2></div><button onClick={onClose} aria-label="Cerrar" className="grid h-10 w-10 place-items-center rounded-full hover:bg-paper">✕</button></div><form onSubmit={(event) => void submit(event)} className="mt-6 space-y-4"><label className="block text-sm font-medium">Nombre del negocio<input name="name" required maxLength={70} placeholder="Ej. Pupusería La Bendición" className="mt-2 w-full rounded-xl border border-[#D6D1CB] px-4 py-3 outline-none focus:border-ink focus:ring-2 focus:ring-accent/30" /></label><label className="block text-sm font-medium">¿Qué ofrecés?<input name="niche" required maxLength={140} placeholder="Ej. pupusas artesanales a domicilio en San Salvador" className="mt-2 w-full rounded-xl border border-[#D6D1CB] px-4 py-3 outline-none focus:border-ink focus:ring-2 focus:ring-accent/30" /></label><label className="block text-sm font-medium">Descripción <span className="font-normal text-[#8A827B]">(opcional)</span><textarea name="description" rows={3} maxLength={400} placeholder="Contanos qué hace especial a tu negocio…" className="mt-2 w-full resize-y rounded-xl border border-[#D6D1CB] px-4 py-3 outline-none focus:border-ink focus:ring-2 focus:ring-accent/30" /></label>{error && <p className="text-sm text-red-700">{error}</p>}<div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end"><button type="button" onClick={onClose} className="min-h-11 rounded-xl border border-line px-5 py-3 text-sm font-semibold">Cancelar</button><button disabled={busy} className="min-h-11 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Creando…' : 'Crear proyecto'}</button></div></form></section></div>;
}

function ProjectDashboard({ project, step, setStep, busy, onBack, onResearch, onStrategy, onContent, onPiece }: { project: WorkspaceProject; step: 1 | 2 | 3; setStep: (step: 1 | 2 | 3) => void; busy: boolean; onBack: () => void; onResearch: () => void; onStrategy: () => void; onContent: (weeks: number) => void; onPiece: (piece: ContentPiece) => void }) {
  return <section className="fade-in"><button onClick={onBack} className="mb-6 text-sm font-medium text-[#6B6661] hover:text-ink">← Mis proyectos</button><div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm text-[#6B6661]">{project.niche}</p><h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">{project.name}</h1></div><span className="mt-2 w-fit rounded-full bg-white px-3 py-1.5 text-xs text-[#6B6661] ring-1 ring-line">Creado el {dateLabel(project.created_at.slice(0,10), { day: 'numeric', month: 'long', year: 'numeric' })}</span></div>
    <Stepper step={step} hasResearch={!!project.research} hasStrategy={!!project.strategy} setStep={setStep} />
    <div className="mt-8">{step === 1 ? <ResearchPanel project={project} busy={busy} onResearch={onResearch} onStrategy={() => setStep(2)} /> : step === 2 ? <StrategyPanel project={project} busy={busy} onStrategy={onStrategy} onContent={() => setStep(3)} onResearch={() => setStep(1)} /> : <ContentPanel project={project} busy={busy} onGenerate={onContent} onPiece={onPiece} />}</div>
  </section>;
}

function Stepper({ step, hasResearch, hasStrategy, setStep }: { step: 1 | 2 | 3; hasResearch: boolean; hasStrategy: boolean; setStep: (step: 1 | 2 | 3) => void }) {
  const labels = ['Investigación', 'Estrategia', 'Calendario']; const unlocked = [true, hasResearch, hasStrategy];
  return <div className="mt-7 rounded-2xl border border-line bg-white px-4 py-5 md:px-7"><div className="flex items-start justify-between">{labels.map((label, index) => { const number = (index + 1) as 1 | 2 | 3; const complete = number < step || (number === 1 && hasResearch && step !== 1) || (number === 2 && hasStrategy && step === 3); const active = number === step; return <div key={label} className="relative flex flex-1 flex-col items-center"><button disabled={!unlocked[index]} onClick={() => setStep(number)} className="group relative z-10 flex flex-col items-center disabled:cursor-not-allowed" aria-current={active ? 'step' : undefined}><span className={`grid h-10 w-10 place-items-center rounded-full text-sm font-semibold transition-all ${complete ? 'bg-ink text-white' : active ? 'border-2 border-accent bg-white text-[#8E4149] ring-4 ring-accent-soft' : 'bg-[#F1EEEA] text-[#A8A29E]'}`}>{complete ? '✓' : unlocked[index] ? number : '🔒'}</span><span className={`mt-2 hidden text-xs font-medium md:block ${active || complete ? 'text-ink' : 'text-[#A8A29E]'}`}>{label}</span></button>{index < 2 && <span className={`absolute left-[calc(50%+26px)] right-[calc(-50%+26px)] top-5 h-px ${complete ? 'bg-ink' : 'bg-line'}`} />}</div>; })}</div><p className="mt-2 text-center text-sm font-medium md:hidden">Paso {step} de 3 · {labels[step - 1]}</p></div>;
}

function ResearchPanel({ project, busy, onResearch, onStrategy }: { project: WorkspaceProject; busy: boolean; onResearch: () => void; onStrategy: () => void }) {
  const research = project.research;
  return <div className="space-y-5"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-sm font-medium text-[#8E4149]">Paso 1 · Investigación de mercado</p><h2 className="mt-1 text-2xl font-semibold">Conocé el terreno</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-[#6B6661]">Analizamos tendencias, competidores y lo que tu público busca para construir una estrategia con contexto.</p></div><button disabled={busy} onClick={onResearch} className="min-h-12 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#2B2B2B] disabled:opacity-50">{busy ? 'Analizando…' : research ? '✨ Volver a investigar' : '✨ Investigar mi mercado'}</button></div>
    {busy ? <LoadingCards message="Analizando tu mercado…" /> : research ? <div className="space-y-5"><div className="flex flex-wrap gap-2">{research.is_mock && <Badge tone="amber">⚠ Datos de ejemplo</Badge>}{research.from_cache && <Badge tone="blue">⚡ Reutilizado de una investigación anterior ({Math.round((research.similarity ?? .92) * 100)}%)</Badge>}</div><p className="rounded-2xl border border-line bg-white p-5 leading-7 text-[#514C47]">{research.result.summary}</p><div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"><InfoCard icon="📈" title="Tendencias">{research.result.trends.map((item) => <div key={item.title} className="mb-4 last:mb-0"><h3 className="font-semibold">{item.title}</h3><p className="mt-1 text-sm leading-6 text-[#6B6661]">{item.description}</p></div>)}</InfoCard><InfoCard icon="🏆" title="Competidores">{research.result.competitors.map((item) => <div key={item.name} className="mb-4 last:mb-0"><h3 className="font-semibold">{item.name}</h3><p className="mt-1 text-sm leading-5 text-[#6B6661]">{item.strengths}</p><p className="mt-1 text-sm leading-5"><span className="font-medium">Oportunidad:</span> {item.opportunity}</p></div>)}</InfoCard><InfoCard icon="🔎" title="Búsquedas populares"><div className="flex flex-wrap gap-2">{research.result.popular_searches.map((term) => <span key={term} className="rounded-full bg-paper px-3 py-2 text-xs text-[#514C47]">{term}</span>)}</div></InfoCard></div><InfoCard icon="💡" title="Insights clave"><ul className="grid gap-3 sm:grid-cols-3">{research.result.insights.map((insight) => <li key={insight} className="flex gap-2 text-sm leading-6 text-[#514C47]"><span className="text-[#C9737A]">✦</span>{insight}</li>)}</ul></InfoCard><div className="flex justify-end"><button onClick={onStrategy} className="min-h-12 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white">Generar estrategia →</button></div></div> : <EmptyCard icon="🔎" title="Empezá investigando tu mercado" body={`Vamos a buscar oportunidades para “${project.niche}”.`} action="✨ Investigar" onAction={onResearch} />}
  </div>;
}

function StrategyPanel({ project, busy, onStrategy, onContent, onResearch }: { project: WorkspaceProject; busy: boolean; onStrategy: () => void; onContent: () => void; onResearch: () => void }) {
  const strategy = project.strategy; const research = project.research;
  return <div className="space-y-5"><div><p className="text-sm font-medium text-[#8E4149]">Paso 2 · Estrategia</p><div className="mt-1 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><h2 className="text-2xl font-semibold">Una dirección clara para crecer</h2><p className="mt-2 text-sm text-[#6B6661]">Convertimos los hallazgos del mercado en decisiones prácticas para tu marca.</p></div>{!strategy && research && <button disabled={busy} onClick={onStrategy} className="min-h-12 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Diseñando…' : '✨ Generar estrategia'}</button>}</div></div>
    {!research ? <EmptyCard icon="🧭" title="Primero generá la investigación" body="La estrategia necesita conocer el contexto de tu mercado." action="Ir a Investigación" onAction={onResearch} /> : busy ? <LoadingCards message="Diseñando tu estrategia con base en la investigación…" /> : !strategy ? <EmptyCard icon="🎯" title="Tu estrategia empieza con un clic" body="Usaremos los hallazgos de investigación para definir posicionamiento, tono y canales." action="✨ Generar estrategia" onAction={onStrategy} /> : <div className="space-y-5"><div className="flex gap-2">{strategy.is_mock && <Badge tone="amber">⚠ Datos de ejemplo</Badge>}{project.research?.is_mock && <Badge tone="amber">Investigación de ejemplo</Badge>}</div><details className="group rounded-2xl border border-line bg-white"><summary className="cursor-pointer list-none px-5 py-4 text-sm font-semibold">▸ Investigación usada <span className="font-normal text-[#6B6661]">(ver resumen)</span></summary><p className="border-t border-line px-5 py-4 text-sm leading-6 text-[#6B6661]">{research.result.summary}</p></details><div className="rounded-2xl border border-ink bg-white p-5 md:p-7"><div className="mb-4 h-0.5 w-10 bg-accent"/><p className="text-xs font-semibold uppercase tracking-[.14em] text-[#8E4149]">🎯 Posicionamiento</p><blockquote className="mt-3 text-xl font-semibold leading-8 md:text-2xl">“{strategy.result.positioning.statement}”</blockquote><p className="mt-4 max-w-3xl text-sm leading-6 text-[#6B6661]">{strategy.result.positioning.value_proposition}</p><div className="mt-5 flex flex-wrap gap-2">{strategy.result.positioning.differentiators.map((item) => <span key={item} className="rounded-full bg-accent-soft px-3 py-2 text-xs text-[#8E4149]">{item}</span>)}</div></div><div className="grid gap-4 md:grid-cols-2"><InfoCard icon="🗣" title="Tono de voz"><p className="text-sm leading-6 text-[#6B6661]">{strategy.result.tone_of_voice.description}</p><div className="mt-4 grid grid-cols-2 gap-3"><div><p className="text-xs font-semibold text-[#2F7D4F]">✓ Sí decimos</p>{strategy.result.tone_of_voice.do.map((item) => <p key={item} className="mt-2 text-xs leading-5 text-[#514C47]">{item}</p>)}</div><div><p className="text-xs font-semibold text-[#C0392B]">✕ No decimos</p>{strategy.result.tone_of_voice.dont.map((item) => <p key={item} className="mt-2 text-xs leading-5 text-[#514C47]">{item}</p>)}</div></div><p className="mt-4 rounded-xl bg-paper p-3 text-sm italic leading-6 text-[#514C47]">“{strategy.result.tone_of_voice.example}”</p></InfoCard><InfoCard icon="📣" title="Canales recomendados">{strategy.result.channels.map((channel) => <div key={channel.name} className="mb-4 last:mb-0"><div className="flex items-center justify-between"><h3 className="font-semibold">{channelIcon(channel.name)} {channel.name}</h3><span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-[#8E4149]">Prioridad {channel.priority}</span></div><p className="mt-1 text-sm leading-5 text-[#6B6661]">{channel.reason}</p><div className="mt-2 flex flex-wrap gap-1.5">{channel.content_ideas.map((idea) => <span key={idea} className="rounded-full border border-line px-2.5 py-1 text-[11px]">{idea}</span>)}</div></div>)}</InfoCard></div><InfoCard icon="💬" title="Mensajes clave"><div className="grid gap-3 md:grid-cols-3">{strategy.result.key_messages.map((message) => <p key={message} className="rounded-xl bg-paper p-4 text-sm font-medium leading-6">“{message}”</p>)}</div></InfoCard><div className="flex justify-end"><button onClick={onContent} className="min-h-12 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white">Crear calendario →</button></div></div>}
  </div>;
}

function ContentPanel({ project, busy, onGenerate, onPiece }: { project: WorkspaceProject; busy: boolean; onGenerate: (weeks: number) => void; onPiece: (piece: ContentPiece) => void }) {
  const [weeks, setWeeks] = useState(2); const [view, setView] = useState<'list' | 'calendar'>('list'); const [confirm, setConfirm] = useState(false);
  const protectedPieces = project.pieces.some((piece) => piece.status !== 'borrador');
  return <div className="space-y-5"><div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end"><div><p className="text-sm font-medium text-[#8E4149]">Paso 3 · Calendario de contenido</p><h2 className="mt-1 text-2xl font-semibold">Tu próximo mes, listo para publicar</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-[#6B6661]">Ideas conectadas con tu estrategia para Instagram, TikTok y WhatsApp.</p></div><div className="flex flex-col gap-3 sm:flex-row sm:items-center"><div className="flex rounded-xl border border-line bg-white p-1 text-xs"><button onClick={() => setWeeks(2)} className={`rounded-lg px-3 py-2 ${weeks === 2 ? 'bg-ink text-white' : 'text-[#6B6661]'}`}>2 semanas</button><button onClick={() => setWeeks(4)} className={`rounded-lg px-3 py-2 ${weeks === 4 ? 'bg-ink text-white' : 'text-[#6B6661]'}`}>4 semanas</button></div><button disabled={busy} onClick={() => project.pieces.length && protectedPieces ? setConfirm(true) : onGenerate(weeks)} className="min-h-11 rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Escribiendo…' : project.pieces.length ? '↻ Regenerar calendario' : '✨ Generar contenido'}</button></div></div>
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex rounded-xl border border-line bg-white p-1 text-xs"><button onClick={() => setView('list')} className={`rounded-lg px-3 py-2 ${view === 'list' ? 'bg-paper font-semibold' : 'text-[#6B6661]'}`}>Lista</button><button onClick={() => setView('calendar')} className={`rounded-lg px-3 py-2 ${view === 'calendar' ? 'bg-paper font-semibold' : 'text-[#6B6661]'}`}>Calendario</button></div><span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-2 text-xs font-medium text-[#514C47]"><span className={`h-2 w-2 rounded-full ${supabase ? 'animate-pulse bg-accent' : 'bg-[#C9737A]'}`} />{supabase ? 'En vivo' : 'Demo local'}</span></div>
    {busy ? <LoadingCards message="Escribiendo tus publicaciones para Instagram, TikTok y WhatsApp…" /> : project.pieces.length === 0 ? <EmptyCard icon="📅" title="Todavía no hay contenido" body="Generá un calendario con publicaciones listas para tus redes." action="✨ Generar contenido" onAction={() => onGenerate(weeks)} /> : view === 'list' ? <ContentList pieces={project.pieces} onPiece={onPiece} /> : <Calendar pieces={project.pieces} onPiece={onPiece} />}
    <div className="flex flex-wrap gap-2"><ChannelLegend /></div>
    {confirm && <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"><div role="dialog" aria-modal="true" className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"><h3 className="text-lg font-semibold">¿Generar contenido nuevo?</h3><p className="mt-2 text-sm leading-6 text-[#6B6661]">Tenés piezas aprobadas o publicadas. El contenido nuevo se agregará a tu calendario.</p><div className="mt-5 flex justify-end gap-2"><button onClick={() => setConfirm(false)} className="rounded-xl border border-line px-4 py-2.5 text-sm">Cancelar</button><button onClick={() => { setConfirm(false); onGenerate(weeks); }} className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white">Sí, regenerar</button></div></div></div>}
  </div>;
}

function ContentList({ pieces, onPiece }: { pieces: ContentPiece[]; onPiece: (piece: ContentPiece) => void }) {
  const groups = useMemo(() => Object.entries(pieces.slice().sort((a,b) => a.scheduled_date.localeCompare(b.scheduled_date)).reduce<Record<string, ContentPiece[]>>((acc, piece) => { (acc[piece.scheduled_date] ??= []).push(piece); return acc; }, {})), [pieces]);
  return <div className="space-y-5">{groups.map(([day, items]) => <section key={day}><h3 className="mb-2 text-sm font-semibold capitalize text-[#6B6661]">{dateLabel(day, { weekday: 'long', day: 'numeric', month: 'long' })}</h3><div className="grid gap-3 md:grid-cols-2">{items.map((piece) => <PieceCard key={piece.id} piece={piece} onClick={() => onPiece(piece)} />)}</div></section>)}</div>;
}

function Calendar({ pieces, onPiece }: { pieces: ContentPiece[]; onPiece: (piece: ContentPiece) => void }) {
  const [shownMonth, setShownMonth] = useState(() => new Date());
  const year = shownMonth.getFullYear(); const month = shownMonth.getMonth();
  const first = new Date(year, month, 1); const offset = (first.getDay() + 6) % 7; const days = new Date(year, month + 1, 0).getDate();
  return <div className="overflow-hidden rounded-2xl border border-line bg-white"><div className="flex items-center justify-between border-b border-line px-4 py-3"><button aria-label="Mes anterior" onClick={() => setShownMonth(new Date(year, month - 1, 1))} className="grid h-9 w-9 place-items-center rounded-full hover:bg-paper">←</button><p className="text-sm font-semibold capitalize">{new Intl.DateTimeFormat('es-SV', { month: 'long', year: 'numeric' }).format(shownMonth)}</p><button aria-label="Mes siguiente" onClick={() => setShownMonth(new Date(year, month + 1, 1))} className="grid h-9 w-9 place-items-center rounded-full hover:bg-paper">→</button></div><div className="grid grid-cols-7 border-b border-line bg-paper text-center text-xs font-medium text-[#6B6661]">{['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map((day) => <div className="py-3" key={day}>{day}</div>)}</div><div className="calendar-grid">{Array.from({ length: offset }, (_, index) => <div key={`blank-${index}`} className="min-h-28 border-b border-r border-[#F0EDE9] bg-[#FBFAF8]" />)}{Array.from({ length: days }, (_, index) => { const date = `${year}-${String(month+1).padStart(2,'0')}-${String(index+1).padStart(2,'0')}`; const items = pieces.filter((piece) => piece.scheduled_date === date); return <div key={date} className="min-h-28 border-b border-r border-[#F0EDE9] p-2"><span className={`grid h-7 w-7 place-items-center rounded-full text-xs ${date === localDateISO() ? 'bg-ink font-semibold text-white' : 'text-[#6B6661]'}`}>{index+1}</span><div className="mt-1 space-y-1">{items.slice(0,2).map((piece) => <button key={piece.id} onClick={() => onPiece(piece)} className={`w-full truncate rounded-md px-1.5 py-1 text-left text-[10px] ${channels[piece.channel].classes}`}>{channels[piece.channel].icon} {piece.title}</button>)}{items.length > 2 && <p className="text-[10px] text-[#6B6661]">+{items.length-2} más</p>}</div></div>; })}</div></div>;
}

function PieceCard({ piece, onClick }: { piece: ContentPiece; onClick: () => void }) {
  const meta = channels[piece.channel];
  return <button onClick={onClick} className="flex min-h-24 items-center gap-4 rounded-2xl border border-line bg-white p-4 text-left transition hover:border-[#CFC8C0] hover:shadow-sm"><span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-lg ${meta.classes}`}>{meta.icon}</span><span className="min-w-0 flex-1"><span className="block text-xs text-[#6B6661]">{meta.name} · {piece.format ?? 'Publicación'}</span><span className="mt-1 block truncate font-semibold">{piece.title}</span><span className="mt-1 block text-xs text-[#8A827B]">{statusLabel(piece.status)}</span></span><span className="text-[#8A827B]">→</span></button>;
}

function PieceDrawer({ piece, userId, onClose, onUpdate, onUpload, onToast }: { piece: ContentPiece; userId: string; onClose: () => void; onUpdate: (updates: Partial<ContentPiece>) => void; onUpload: (file: File) => Promise<void>; onToast: (message: string) => void }) {
  const [imageUrl, setImageUrl] = useState(''); const [uploadError, setUploadError] = useState(''); const [uploadBusy, setUploadBusy] = useState(false);
  useEffect(() => {
    if (!piece.image_path) { setImageUrl(''); return; }
    if (piece.image_path.startsWith('data:')) { setImageUrl(piece.image_path); return; }
    if (!supabase) return;
    void supabase.storage.from('content-images').createSignedUrl(piece.image_path, 3600).then(({ data }) => setImageUrl(data?.signedUrl ?? ''));
  }, [piece.image_path]);
  async function copy(text: string) { try { await navigator.clipboard.writeText(text); onToast('Copiado ✓'); } catch { onToast('No pudimos copiar el texto.'); } }
  async function upload(event: FormEvent<HTMLInputElement>) { const input = event.currentTarget; const file = input.files?.[0]; if (!file) return; setUploadBusy(true); setUploadError(''); try { await onUpload(file); } catch (error) { setUploadError(error instanceof Error ? error.message : 'No pudimos subir la imagen.'); } finally { setUploadBusy(false); input.value = ''; } }
  const hashtags = piece.hashtags.join(' ');
  const platformCopy = (target: keyof typeof channels) => target === 'instagram' ? `${piece.copy}${hashtags ? `\n\n${hashtags}` : ''}` : target === 'whatsapp' ? `${piece.copy}${piece.call_to_action ? `\n\n${piece.call_to_action}` : ''}` : `${piece.copy}${hashtags ? `\n${piece.hashtags.slice(0,5).join(' ')}` : ''}`;
  return <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><aside role="dialog" aria-modal="true" aria-label="Detalle del contenido" className="flex h-full w-full max-w-[480px] flex-col overflow-y-auto rounded-t-3xl border-l border-line bg-white p-5 shadow-2xl sm:rounded-none sm:p-7"><div className="mb-5 flex items-start justify-between"><div className="flex items-center gap-3"><span className={`grid h-11 w-11 place-items-center rounded-xl ${channels[piece.channel].classes}`}>{channels[piece.channel].icon}</span><div><p className="text-xs text-[#6B6661]">{channels[piece.channel].name} · {piece.format}</p><h2 className="mt-1 font-semibold">Detalle del copy</h2></div></div><button onClick={onClose} aria-label="Cerrar" className="grid h-10 w-10 place-items-center rounded-full hover:bg-paper">✕</button></div><h3 className="text-xl font-semibold leading-7">{piece.title}</h3><div className="mt-5 grid grid-cols-2 gap-3"><label className="text-xs font-medium text-[#6B6661]">Estado<select value={piece.status} onChange={(event) => onUpdate({ status: event.target.value as PieceStatus })} className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink"><option value="borrador">Borrador</option><option value="aprobado">Aprobado</option><option value="publicado">Publicado</option></select></label><label className="text-xs font-medium text-[#6B6661]">Fecha<input type="date" value={piece.scheduled_date} onChange={(event) => onUpdate({ scheduled_date: event.target.value })} className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink" /></label></div><div className="mt-6"><div className="flex items-center justify-between"><h4 className="font-semibold">Copy</h4><button onClick={() => void copy(piece.copy)} className="rounded-lg border border-line px-3 py-2 text-xs font-medium">📋 Copiar</button></div><p className="mt-2 whitespace-pre-wrap rounded-xl bg-paper p-4 text-sm leading-6">{piece.copy}</p><p className="mb-2 mt-4 text-xs font-medium text-[#6B6661]">Copiar para:</p><div className="flex flex-wrap gap-2">{(Object.keys(channels) as (keyof typeof channels)[]).map((target) => <button key={target} onClick={() => void copy(platformCopy(target))} className={`rounded-full px-3 py-2 text-xs font-medium ${channels[target].classes}`}>{channels[target].icon} {channels[target].name}</button>)}</div></div><div className="mt-6"><div className="flex items-center justify-between"><h4 className="font-semibold">Hashtags</h4><button onClick={() => void copy(hashtags)} className="rounded-lg border border-line px-3 py-2 text-xs">📋 Copiar</button></div><div className="mt-3 flex flex-wrap gap-2">{piece.hashtags.length ? piece.hashtags.map((tag) => <span key={tag} className="rounded-full bg-paper px-3 py-1.5 text-xs text-[#6B6661]">{tag}</span>) : <span className="text-sm text-[#8A827B]">Esta pieza no necesita hashtags.</span>}</div></div><div className="mt-6"><h4 className="font-semibold">Llamada a la acción</h4><p className="mt-2 text-sm text-[#6B6661]">{piece.call_to_action || 'Sin llamada a la acción.'}</p></div><div className="mt-6 border-t border-line pt-5"><h4 className="font-semibold">Imagen (opcional)</h4>{imageUrl && <img src={imageUrl} alt="Vista previa de la publicación" className="mt-3 max-h-56 w-full rounded-xl object-cover" />}<label className="mt-3 flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#CFC8C0] bg-paper px-4 text-center hover:bg-accent-soft"><span className="text-xl">＋</span><span className="mt-1 text-sm font-medium">{uploadBusy ? 'Subiendo…' : imageUrl ? 'Cambiar imagen' : 'Arrastrá o elegí una imagen'}</span><span className="mt-1 text-xs text-[#8A827B]">png, jpg o webp · máx. 5 MB</span><input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => void upload(event)} disabled={uploadBusy} /></label>{uploadError && <p role="alert" className="mt-2 text-xs text-red-700">{uploadError}</p>}</div><p className="mt-auto pt-6 text-[11px] text-[#9A928A]">Imagen asociada a la cuenta {userId === 'demo-local' ? 'de demo' : 'activa'}.</p></aside></div>;
}

function ChannelLegend() { return <>{(Object.keys(channels) as (keyof typeof channels)[]).map((channel) => <span key={channel} className={`rounded-full px-3 py-1.5 text-xs font-medium ${channels[channel].classes}`}>{channels[channel].icon} {channels[channel].name}</span>)}</>; }
function channelIcon(name: string) { if (/instagram/i.test(name)) return '📸'; if (/tiktok/i.test(name)) return '🎵'; if (/whats/i.test(name)) return '💬'; return '📣'; }
function statusLabel(status: PieceStatus) { return status === 'aprobado' ? 'Aprobado' : status === 'publicado' ? 'Publicado' : 'Borrador'; }
function Badge({ children, tone }: { children: ReactNode; tone: 'amber' | 'blue' }) { return <span className={`rounded-full border px-3 py-1.5 text-xs font-medium ${tone === 'amber' ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-sky-200 bg-sky-50 text-sky-800'}`}>{children}</span>; }
function InfoCard({ icon, title, children }: { icon: string; title: string; children: ReactNode }) { return <section className="rounded-2xl border border-line bg-white p-5 md:p-6"><h3 className="mb-4 flex items-center gap-2 text-lg font-semibold"><span className="grid h-8 w-8 place-items-center rounded-lg bg-paper">{icon}</span>{title}</h3>{children}</section>; }
function EmptyCard({ icon, title, body, action, onAction }: { icon: string; title: string; body: string; action: string; onAction: () => void }) { return <section className="rounded-3xl border border-dashed border-[#CFC8C0] bg-white px-6 py-12 text-center"><span className="text-4xl">{icon}</span><h3 className="mt-4 text-lg font-semibold">{title}</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#6B6661]">{body}</p><button onClick={onAction} className="mt-5 min-h-11 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white">{action}</button></section>; }
function LoadingCards({ message }: { message: string }) { return <div aria-live="polite" className="space-y-4"><p className="text-sm font-medium text-[#6B6661]">{message}</p><div className="grid gap-4 md:grid-cols-3">{[1,2,3].map((item) => <div key={item} className="animate-pulse rounded-2xl border border-line bg-white p-5"><div className="h-4 w-1/2 rounded bg-[#E9E5E0]"/><div className="mt-5 h-3 rounded bg-[#F0EDE9]"/><div className="mt-2 h-3 w-5/6 rounded bg-[#F0EDE9]"/><div className="mt-2 h-3 w-2/3 rounded bg-[#F0EDE9]"/></div>)}</div></div>; }

export default App;
