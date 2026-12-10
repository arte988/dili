import type { WorkspaceProject } from '../types/db';

const STORE_KEY = 'dili-demo-v1';
export function readProjects(): WorkspaceProject[] {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) ?? '[]') as WorkspaceProject[]; }
  catch { return []; }
}
export function writeProjects(projects: WorkspaceProject[]) {
  localStorage.setItem(STORE_KEY, JSON.stringify(projects));
}
export function id() { return crypto.randomUUID(); }
