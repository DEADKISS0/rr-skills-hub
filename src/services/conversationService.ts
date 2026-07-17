// Conversation History Service
// Persists conversation sessions in localStorage
// Each session = independent chat with its own context

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mdContent?: string;
  mdFilename?: string;
}

export interface ConversationSession {
  id: string;
  title: string;
  tag: string;
  messages: ConversationMessage[];
  lastPrompt?: string;         // the generated prompt that was accepted
  acceptedSkills?: string[];   // skills that were recommended
  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEY = 'rr-skills-conversations';
const ACTIVE_KEY = 'rr-skills-active-conversation';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function loadAllConversations(): ConversationSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return [];
}

function saveAll(list: ConversationSession[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

export function getActiveConversationId(): string | null {
  return localStorage.getItem(ACTIVE_KEY);
}

export function setActiveConversationId(id: string | null): void {
  if (id) localStorage.setItem(ACTIVE_KEY, id);
  else localStorage.removeItem(ACTIVE_KEY);
}

export function createSession(title?: string, tag?: string): ConversationSession {
  const now = new Date().toISOString();
  const session: ConversationSession = {
    id: generateId(),
    title: title || '',
    tag: tag || 'General',
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
  const list = loadAllConversations();
  list.unshift(session);
  saveAll(list);
  setActiveConversationId(session.id);
  return session;
}

export function getSession(id: string): ConversationSession | null {
  return loadAllConversations().find(c => c.id === id) || null;
}

export function updateSession(id: string, updates: Partial<ConversationSession>): ConversationSession | null {
  const list = loadAllConversations();
  const idx = list.findIndex(c => c.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...updates, updatedAt: new Date().toISOString() };
  saveAll(list);
  return list[idx];
}

export function addMessage(
  sessionId: string,
  role: 'user' | 'assistant',
  content: string,
  mdContent?: string,
  mdFilename?: string,
): ConversationSession | null {
  const session = getSession(sessionId);
  if (!session) return null;
  session.messages.push({ role, content, timestamp: new Date().toISOString(), mdContent, mdFilename });
  session.updatedAt = new Date().toISOString();
  if (!session.title && role === 'user') {
    session.title = content.slice(0, 60) + (content.length > 60 ? '...' : '');
  }
  const list = loadAllConversations();
  const idx = list.findIndex(c => c.id === sessionId);
  if (idx !== -1) list[idx] = session;
  else list.unshift(session);
  // Sort by updatedAt desc
  list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  saveAll(list);
  return session;
}

export function acceptPrompt(sessionId: string, prompt: string, skills: string[]): ConversationSession | null {
  const session = getSession(sessionId);
  if (!session) return null;
  session.lastPrompt = prompt;
  session.acceptedSkills = skills;
  session.messages.push({
    role: 'assistant',
    content: `[PROMPT ACEPTADO]\n${prompt}\n\nSkills: ${skills.join(', ')}`,
    timestamp: new Date().toISOString(),
  });
  session.updatedAt = new Date().toISOString();
  const list = loadAllConversations();
  const idx = list.findIndex(c => c.id === sessionId);
  if (idx !== -1) list[idx] = session;
  list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  saveAll(list);
  return session;
}

export function deleteSession(id: string): void {
  const list = loadAllConversations().filter(c => c.id !== id);
  saveAll(list);
  const active = getActiveConversationId();
  if (active === id) {
    const next = list[0]?.id || null;
    setActiveConversationId(next);
  }
}

export function updateTag(sessionId: string, tag: string): void {
  const list = loadAllConversations();
  const idx = list.findIndex(c => c.id === sessionId);
  if (idx !== -1) {
    list[idx].tag = tag;
    list[idx].updatedAt = new Date().toISOString();
    saveAll(list);
  }
}

export function updateTitle(sessionId: string, title: string): void {
  const list = loadAllConversations();
  const idx = list.findIndex(c => c.id === sessionId);
  if (idx !== -1) {
    list[idx].title = title;
    list[idx].updatedAt = new Date().toISOString();
    saveAll(list);
  }
}

export function getAllTags(): string[] {
  const tags = new Set(loadAllConversations().map(c => c.tag));
  return Array.from(tags).filter(Boolean);
}

// Format dates
export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} ${formatTime(iso)}`;
}
