import { useState } from 'react';
import { useLang } from '@/hooks/useLang';
import {
  Plus, Trash2, MessageSquare, Clock, ChevronRight,
  X, Check, Search,
} from 'lucide-react';
import {
  loadAllConversations, deleteSession, updateTag, updateTitle, formatDateTime,
} from '@/services/conversationService';

interface ConversationPanelProps {
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  activeSessionId: string | null;
}

const TAG_COLORS: Record<string, string> = {
  'General': 'bg-[var(--text-muted)] text-[var(--white)]',
  'Dashboard': 'bg-[#FF4444] text-[var(--white)]',
  'Marketing': 'bg-[#4ade80] text-[#0F0F0F]',
  'Desarrollo': 'bg-[#60a5fa] text-[#0F0F0F]',
  'Research': 'bg-[#f59e0b] text-[#0F0F0F]',
  'Negocios': 'bg-[#a78bfa] text-[var(--white)]',
};

function getTagColor(tag: string): string {
  return TAG_COLORS[tag] || 'bg-[var(--text-secondary)] text-[var(--white)]';
}

export function ConversationPanel({
  onSelectSession,
  onNewSession,
  activeSessionId,
}: ConversationPanelProps) {
  const lang = useLang();
  const isEs = lang.startsWith('es');

  const [search, setSearch] = useState('');
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [filterTag, setFilterTag] = useState<string>('');

  const conversations = loadAllConversations();
  const allTags = Array.from(new Set(conversations.map(c => c.tag)));

  const filtered = conversations.filter(c => {
    const matchesSearch = !search || c.title.toLowerCase().includes(search.toLowerCase());
    const matchesTag = !filterTag || c.tag === filterTag;
    return matchesSearch && matchesTag;
  });

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const msg = isEs ? 'Eliminar esta conversacion?' : 'Delete this conversation?';
    if (window.confirm(msg)) {
      deleteSession(id);
      onSelectSession('__refresh__');
    }
  };

  const handleTagSave = (id: string) => {
    updateTag(id, tagInput || 'General');
    setEditingTag(null);
    onSelectSession('__refresh__');
  };

  const handleTitleSave = (id: string) => {
    updateTitle(id, titleInput || (isEs ? 'Sin titulo' : 'Untitled'));
    setEditingTitle(null);
    onSelectSession('__refresh__');
  };

  return (
    <div className="flex flex-col h-full border-r border-[var(--border-primary)] bg-[var(--bg-secondary)]">
      {/* Header */}
      <div className="p-3 border-b border-[var(--border-primary)]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#FF4444]" />
            <h3 className="font-display text-sm tracking-wider text-[var(--text-primary)]">
              {isEs ? 'HISTORIAL' : 'HISTORY'}
            </h3>
          </div>
          <span className="font-mono-rr text-[0.55rem] text-[var(--text-muted)]">
            {conversations.length} {isEs ? 'chats' : 'chats'}
          </span>
        </div>
        <button
          onClick={onNewSession}
          className="w-full flex items-center justify-center gap-2 py-2 border border-[#FF4444] text-[#FF4444] hover:bg-[var(--coral-10)] transition-all font-mono-rr text-[0.6rem] tracking-[0.12em] uppercase"
        >
          <Plus className="w-3.5 h-3.5" />
          {isEs ? 'NUEVO CHAT' : 'NEW CHAT'}
        </button>
      </div>

      {/* Search & Filter */}
      <div className="p-3 border-b border-[var(--border-primary)] space-y-2">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isEs ? 'Buscar conversacion...' : 'Search conversation...'}
            className="w-full pl-7 pr-2 py-1.5 bg-[var(--bg-input)] border border-[var(--border-primary)] text-[var(--text-primary)] text-xs outline-none focus:border-[#FF4444] placeholder:text-[var(--text-muted)]"
          />
        </div>
        {allTags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            <button
              onClick={() => setFilterTag('')}
              className={`px-2 py-0.5 font-mono-rr text-[0.5rem] tracking-wider border ${
                !filterTag ? 'border-[#FF4444] text-[#FF4444]' : 'border-[var(--border-primary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isEs ? 'TODOS' : 'ALL'}
            </button>
            {allTags.map(tag => (
              <button
                key={tag}
                onClick={() => setFilterTag(filterTag === tag ? '' : tag)}
                className={`px-2 py-0.5 font-mono-rr text-[0.5rem] tracking-wider border ${
                  filterTag === tag ? 'border-[#FF4444] text-[#FF4444]' : 'border-[var(--border-primary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin">
        {filtered.length === 0 && (
          <div className="text-center py-8">
            <MessageSquare className="w-6 h-6 text-[var(--text-muted)] mx-auto mb-2" />
            <p className="text-xs text-[var(--text-muted)] font-light">
              {isEs ? 'Sin conversaciones aun' : 'No conversations yet'}
            </p>
            <p className="text-[0.55rem] text-[var(--text-muted)] font-light mt-1">
              {isEs ? 'Crea un nuevo chat para empezar' : 'Create a new chat to begin'}
            </p>
          </div>
        )}
        {filtered.map((conv) => (
          <div
            key={conv.id}
            onClick={() => onSelectSession(conv.id)}
            className={`group cursor-pointer border transition-all ${
              conv.id === activeSessionId
                ? 'border-[#FF4444] bg-[var(--coral-10)]'
                : 'border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-[var(--text-secondary)]'
            }`}
          >
            <div className="p-2.5 space-y-1.5">
              {/* Tag */}
              <div className="flex items-center justify-between">
                {editingTag === conv.id ? (
                  <div className="flex items-center gap-1">
                    <input
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      className="w-20 px-1 py-0.5 bg-[var(--bg-input)] border border-[var(--border-primary)] text-[var(--text-primary)] text-[0.55rem] outline-none"
                      autoFocus
                    />
                    <button onClick={(e) => { e.stopPropagation(); handleTagSave(conv.id); }}>
                      <Check className="w-2.5 h-2.5 text-[#4ade80]" />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); setEditingTag(null); }}>
                      <X className="w-2.5 h-2.5 text-[var(--text-muted)]" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingTag(conv.id);
                      setTagInput(conv.tag || 'General');
                    }}
                    className={`px-1.5 py-0.5 font-mono-rr text-[0.5rem] tracking-wider ${getTagColor(conv.tag || 'General')}`}
                  >
                    {conv.tag || 'General'}
                  </button>
                )}
                <button
                  onClick={(e) => handleDelete(conv.id, e)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 hover:text-[#FF4444]"
                >
                  <Trash2 className="w-3 h-3 text-[var(--text-muted)]" />
                </button>
              </div>

              {/* Title */}
              {editingTitle === conv.id ? (
                <div className="flex items-center gap-1">
                  <input
                    value={titleInput}
                    onChange={(e) => setTitleInput(e.target.value)}
                    className="flex-1 px-1 py-0.5 bg-[var(--bg-input)] border border-[var(--border-primary)] text-[var(--text-primary)] text-xs outline-none"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleTitleSave(conv.id);
                      if (e.key === 'Escape') setEditingTitle(null);
                    }}
                  />
                  <button onClick={(e) => { e.stopPropagation(); handleTitleSave(conv.id); }}>
                    <Check className="w-3 h-3 text-[#4ade80]" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingTitle(conv.id);
                    setTitleInput(conv.title || '');
                  }}
                  className="text-left w-full"
                >
                  <p className="text-xs text-[var(--text-primary)] font-light line-clamp-2 leading-snug">
                    {conv.title || (isEs ? '(Sin titulo)' : '(Untitled)')}
                  </p>
                </button>
              )}

              {/* Meta */}
              <div className="flex items-center gap-2 text-[0.5rem] text-[var(--text-muted)] font-mono-rr">
                <Clock className="w-2.5 h-2.5" />
                <span>{formatDateTime(conv.updatedAt)}</span>
                {conv.messages.length > 0 && (
                  <>
                    <span className="mx-1">|</span>
                    <span>{conv.messages.length} {isEs ? 'msgs' : 'msgs'}</span>
                  </>
                )}
              </div>

              {/* Accepted prompt indicator */}
              {conv.lastPrompt && (
                <div className="flex items-center gap-1 text-[0.5rem] text-[#4ade80] font-mono-rr">
                  <ChevronRight className="w-2.5 h-2.5" />
                  {isEs ? 'Prompt aceptado' : 'Prompt accepted'}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
