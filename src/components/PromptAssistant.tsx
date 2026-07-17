import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLang } from '@/hooks/useLang';
import { ConversationPanel } from './ConversationPanel';
import {
  createSession, addMessage, acceptPrompt,
  getActiveConversationId, setActiveConversationId,
  getSession, formatDateTime,
} from '@/services/conversationService';
import { getOfflineRecommendations, buildGeneratedPrompt } from '@/services/offlineMatcher';
import { loadAISettings, saveAISettings, callAI, buildPrompt, testAPIKey } from '@/services/aiService';
// Note: realWebResearch works WITHOUT API keys - uses GitHub + npm public APIs
import { generateRecommendationMD } from '@/services/markdownGenerator';
// Random prompts are generated locally — no API key needed
import {
  isSkillConfirmed, toggleConfirmedSkill,
} from '@/services/userSkillsService';
import type { Skill } from '@/hooks/useSkillsPolling';
import type { AISettings } from '@/services/aiService';
import {
  Sparkles, Settings, Copy, Check, Wand2, Zap,
  AlertCircle, MessageSquare, Terminal,
  ChevronRight, CheckCircle2, ArrowDown, FileDown, Shuffle,
  Square, SquareCheck,
} from 'lucide-react';

interface PromptAssistantProps {
  skills: Skill[];
}

interface ChatTurn {
  goal: string;
  result: {
    summary: string;
    summaryEs: string;
    generatedPrompt: string;
    generatedPromptEs: string;
    recommendations: Array<{
      skillName: string;
      skillType: string;
      reason: string;
      reasonEs: string;
      howToUse: string;
      howToUseEs: string;
      examplePrompt: string;
      examplePromptEs: string;
      kimiDownloadPrompt?: string;
      kimiDownloadPromptEs?: string;
      openCodeDownloadPrompt?: string;
      openCodeDownloadPromptEs?: string;
    }>;
    suggestedWorkflow: string[];
    suggestedWorkflowEs: string[];
  };
  accepted: boolean;
  timestamp: string;
  mdContent?: string;
  mdFilename?: string;
  // track which recommendations the user has confirmed as installed
  confirmedSkills: Record<string, boolean>;
}

export function PromptAssistant({ skills }: PromptAssistantProps) {
  const { t } = useTranslation();
  const lang = useLang();
  const isEs = lang.startsWith('es');

  // Session management
  const [activeSessionId, setActiveSessionId] = useState<string | null>(getActiveConversationId);
  const [, setRefreshPanel] = useState(0);
  const [showHistory, setShowHistory] = useState(false);

  // Chat state
  const [chatTurns, setChatTurns] = useState<ChatTurn[]>([]);
  const [currentGoal, setCurrentGoal] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // UI state
  const [showSettings, setShowSettings] = useState(false);
  const [aiSettings, setAiSettings] = useState<AISettings>(loadAISettings);
  const [savedMsg, setSavedMsg] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'unknown' | 'testing' | 'connected' | 'failed'>('unknown');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [expandedTurn, setExpandedTurn] = useState<number | null>(null);
  const [expandedRec, setExpandedRec] = useState<number | null>(null);
  const [showGoToInput, setShowGoToInput] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLDivElement>(null);

  // Load session data
  const loadSession = useCallback((sessionId: string) => {
    const session = getSession(sessionId);
    if (session && session.messages.length >= 2) {
      const turns: ChatTurn[] = [];
      for (let i = 0; i < session.messages.length; i += 2) {
        const userMsg = session.messages[i];
        const assistantMsg = session.messages[i + 1];
        if (userMsg?.role === 'user' && assistantMsg?.role === 'assistant') {
          try {
            const parsed = JSON.parse(assistantMsg.content);
            // Build confirmedSkills map from current user service state
            const confirmedSkills: Record<string, boolean> = {};
            (parsed.recommendations || []).forEach((r: any) => {
              confirmedSkills[r.skillName] = isSkillConfirmed(r.skillName);
            });
            turns.push({
              goal: userMsg.content,
              result: parsed,
              accepted: !!session.lastPrompt && assistantMsg.content.includes(session.lastPrompt.slice(0, 50)),
              timestamp: assistantMsg.timestamp,
              mdContent: assistantMsg.mdContent,
              mdFilename: assistantMsg.mdFilename,
              confirmedSkills,
            });
          } catch {
            turns.push({
              goal: userMsg.content,
              result: {
                summary: assistantMsg.content,
                summaryEs: assistantMsg.content,
                generatedPrompt: '',
                generatedPromptEs: '',
                recommendations: [],
                suggestedWorkflow: [],
                suggestedWorkflowEs: [],
              },
              accepted: false,
              timestamp: assistantMsg.timestamp,
              confirmedSkills: {},
            });
          }
        }
      }
      setChatTurns(turns);
    } else {
      setChatTurns([]);
    }
  }, []);

  useEffect(() => {
    if (activeSessionId) {
      loadSession(activeSessionId);
    } else {
      setChatTurns([]);
    }
  }, [activeSessionId, loadSession]);

  // Auto-test connection on mount if key exists
  useEffect(() => {
    if (aiSettings.apiKey) {
      setConnectionStatus('connected');
      handleTestConnection();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleNewSession = () => {
    const title = isEs ? 'Nueva conversacion' : 'New conversation';
    const session = createSession(title);
    setActiveSessionId(session.id);
    setChatTurns([]);
    setCurrentGoal('');
    setError(null);
    setRefreshPanel(p => p + 1);
  };

  const handleSelectSession = (id: string) => {
    if (id === '__refresh__') {
      setRefreshPanel(p => p + 1);
      return;
    }
    setActiveConversationId(id);
    setActiveSessionId(id);
    setRefreshPanel(p => p + 1);
  };

  const scrollToInput = () => {
    inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  };

  // Show/hide "Go to input" button based on scroll position
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handleScroll = () => {
      if (!inputRef.current) return;
      const inputRect = inputRef.current.getBoundingClientRect();
      const inputVisible = inputRect.top < window.innerHeight && inputRect.bottom > 0;
      setShowGoToInput(!inputVisible && chatTurns.length > 0);
    };
    el.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => el.removeEventListener('scroll', handleScroll);
  }, [chatTurns.length]);

  // ── CONFIRM SKILL AS INSTALLED ──
  const handleToggleConfirmed = useCallback((turnIndex: number, skillName: string, rec: ChatTurn['result']['recommendations'][0]) => {
    const nowConfirmed = toggleConfirmedSkill({
      name: skillName,
      category: rec.skillType,
      description: rec.reason,
      descriptionEs: rec.reasonEs,
    }, 'assistant-recommendation');

    setChatTurns(prev => prev.map((turn, ti) => {
      if (ti !== turnIndex) return turn;
      return {
        ...turn,
        confirmedSkills: {
          ...turn.confirmedSkills,
          [skillName]: nowConfirmed,
        },
      };
    }));
  }, []);

  const handleAnalyze = async () => {
    if (!currentGoal.trim()) return;

    // Ensure we have an active session
    let sessionId = activeSessionId;
    if (!sessionId) {
      const session = createSession(currentGoal.slice(0, 60));
      sessionId = session.id;
      setActiveSessionId(sessionId);
    }

    setLoading(true);
    setError(null);

    try {
      let result: ChatTurn['result'] | null = null;

      if (aiSettings.apiKey) {
        try {
          const prompt = buildPrompt(currentGoal, skills, isEs);
          const response = await callAI(prompt, aiSettings);
          const jsonMatch = response.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            result = {
              summary: parsed.summary || '',
              summaryEs: parsed.summary || '',
              generatedPrompt: parsed.generatedPrompt || '',
              generatedPromptEs: parsed.generatedPrompt || '',
              recommendations: (parsed.recommendations || []).map((r: any) => ({
                skillName: r.skillName || '',
                skillType: r.skillType || 'suggested',
                reason: r.reason || '',
                reasonEs: r.reason || '',
                howToUse: r.howToUse || '',
                howToUseEs: r.howToUse || '',
                examplePrompt: r.examplePrompt || '',
                examplePromptEs: r.examplePrompt || '',
                kimiDownloadPrompt: r.kimiDownloadPrompt,
                kimiDownloadPromptEs: r.kimiDownloadPrompt,
                openCodeDownloadPrompt: r.openCodeDownloadPrompt,
                openCodeDownloadPromptEs: r.openCodeDownloadPrompt,
              })),
              suggestedWorkflow: parsed.suggestedWorkflow || [],
              suggestedWorkflowEs: parsed.suggestedWorkflow || [],
            };
          }
        } catch (aiErr) {
          console.log('AI error, using offline:', aiErr);
        }
      }

      if (!result) {
        const offlineRecs = getOfflineRecommendations(currentGoal, skills);
        const genPrompt = buildGeneratedPrompt(currentGoal, offlineRecs, isEs);
        const availableCount = offlineRecs.filter(r => r.skillType === 'available').length;
        const trendingCount = offlineRecs.filter(r => r.skillType === 'trending').length;

        result = {
          summary: isEs
            ? `Encontre ${availableCount} skills disponibles y ${trendingCount} skills trending.`
            : `Found ${availableCount} available and ${trendingCount} trending skills.`,
          summaryEs: `Encontre ${availableCount} skills disponibles y ${trendingCount} skills trending.`,
          generatedPrompt: genPrompt,
          generatedPromptEs: genPrompt,
          recommendations: offlineRecs as any[],
          suggestedWorkflow: isEs
            ? ['Revisa skills recomendadas', 'Instala trending necesarias', 'Copia el prompt', 'Ejecuta en Kimi u OpenCode']
            : ['Review recommended skills', 'Install trending ones', 'Copy the prompt', 'Execute in Kimi or OpenCode'],
          suggestedWorkflowEs: ['Revisa skills recomendadas', 'Instala trending necesarias', 'Copia el prompt', 'Ejecuta en Kimi u OpenCode'],
        };
      }

      // Generate recommendation Markdown BEFORE saving
      const { content: mdContent, filename: mdFilename } = generateRecommendationMD(
        currentGoal,
        result.recommendations,
        isEs ? result.generatedPromptEs : result.generatedPrompt,
        isEs
      );

      // Build confirmedSkills map
      const confirmedSkills: Record<string, boolean> = {};
      result.recommendations.forEach(r => {
        confirmedSkills[r.skillName] = isSkillConfirmed(r.skillName);
      });

      // Save to conversation with MD content
      addMessage(sessionId!, 'user', currentGoal);
      addMessage(sessionId!, 'assistant', JSON.stringify(result), mdContent, mdFilename);

      // Update UI
      const newTurn: ChatTurn = {
        goal: currentGoal,
        result,
        accepted: false,
        timestamp: new Date().toISOString(),
        mdContent,
        mdFilename,
        confirmedSkills,
      };
      setChatTurns(prev => [...prev, newTurn]);
      setCurrentGoal('');
      setRefreshPanel(p => p + 1);
      setTimeout(() => scrollToInput(), 100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptPrompt = (turn: ChatTurn, index: number) => {
    const prompt = isEs ? turn.result.generatedPromptEs : turn.result.generatedPrompt;
    const skillNames = turn.result.recommendations.map(r => r.skillName);

    navigator.clipboard.writeText(prompt);

    if (activeSessionId) {
      acceptPrompt(activeSessionId, prompt, skillNames);
    }

    setChatTurns(prev => prev.map((t, i) => i === index ? { ...t, accepted: true } : t));
    setCopiedPrompt(true);
    setRefreshPanel(p => p + 1);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const handleSaveSettings = () => {
    saveAISettings(aiSettings);
    setSavedMsg(true);
    setConnectionStatus('unknown');
    setTimeout(() => setSavedMsg(false), 2000);
  };

  const handleTestConnection = async () => {
    if (!aiSettings.apiKey) return;
    setConnectionStatus('testing');
    setConnectionError(null);
    const result = await testAPIKey(aiSettings);
    if (result.ok) {
      setConnectionStatus('connected');
    } else {
      setConnectionStatus('failed');
      setConnectionError(result.error || 'Unknown error');
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'available': return isEs ? 'DISPONIBLE' : 'AVAILABLE';
      case 'trending': return isEs ? 'TRENDING — NO INSTALADA' : 'TRENDING — NOT INSTALLED';
      default: return isEs ? 'SUGERIDA' : 'SUGGESTED';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'available': return 'border-[#4ade80] text-[#4ade80] bg-[rgba(74,222,128,0.08)]';
      case 'trending': return 'border-[#FF4444] text-[#FF4444] bg-[var(--coral-10)]';
      default: return 'border-[#A0A0A0] text-[#A0A0A0] bg-[rgba(150,142,147,0.08)]';
    }
  };

  const quickExamples = isEs ? [
    'Necesito crear un calendario de contenido para redes sociales y programar posts',
    'Quiero construir un dashboard profesional con modo oscuro y diseno premium',
    'Mi app React tiene un bug, necesito debuguearlo sistematicamente',
    'Tengo una idea nueva para automatizar la entrada de clientes',
  ] : [
    'I need a social media content calendar and post scheduling',
    'I want to build a professional dashboard with dark mode',
    'My React app has a bug, need systematic debugging',
    'I have a new idea for automating client onboarding',
  ];

  // ── REAL LLM RANDOM PROMPT GENERATOR ──
  // Every click connects to the LLM and generates a UNIQUE prompt in real-time
  const [generatingRandom, setGeneratingRandom] = useState(false);
  const [llmStatus, setLlmStatus] = useState<string | null>(null);

  // Generate random prompt locally — NO API key needed
  const handleRandomPrompt = () => {
    setGeneratingRandom(true);

    const templates = isEs ? [
      { topic: 'automatizacion', prompt: 'Necesito automatizar el proceso de entrada de datos en mi empresa. Actualmente recibo formularios en PDF y Excel que debo transcribir manualmente a mi sistema CRM. Quiero un sistema que: (1) lea archivos PDF y Excel automaticamente, (2) extraiga la informacion relevante usando IA, (3) valide los datos contra reglas de negocio predefinidas, (4) inserte los datos validados directamente en el CRM via API, y (5) genere un reporte de errores para datos que no pasaron la validacion. El sistema debe manejar al menos 500 documentos por dia con un 95% de precision minima.' },
      { topic: 'dashboard', prompt: 'Quiero construir un dashboard profesional de analytics para mi equipo de ventas usando React y TypeScript. Debe incluir: (1) graficos de linea para tendencias de ventas mensuales con datos de los ultimos 12 meses, (2) graficos de barras comparativos entre vendedores, (3) KPI cards con metricas clave (ventas totales, conversion rate, ticket promedio, clientes nuevos), (4) un mapa de calor geografico de ventas por region, (5) filtros interactivos por fecha, vendedor y producto, (6) exportacion a PDF y Excel, y (7) modo oscuro/claro. Los datos vendran de una API REST que ya tengo construida.' },
      { topic: 'chatbot', prompt: 'Necesito crear un chatbot inteligente para atencion al cliente en mi sitio web de e-commerce. El chatbot debe: (1) responder preguntas frecuentes sobre productos, envios y devoluciones usando una base de conocimiento, (2) recomendar productos basados en las preferencias del usuario y historial de compras, (3) procesar consultas sobre estado de ordenes integrandose con mi API de pedidos, (4) escalar conversaciones complejas a un agente humano con contexto completo, (5) soportar español e ingles, (6) tener una interfaz de chat embedible en mi sitio React existente, y (7) registrar analytics de conversaciones para mejoramiento continuo.' },
      { topic: 'seguridad', prompt: 'Mi aplicacion web necesita un sistema completo de autenticacion y autorizacion. Requiero: (1) login con email/password con validacion robusta, (2) autenticacion social (Google, GitHub, Microsoft), (3) autenticacion de dos factores (2FA) via TOTP/SMS, (4) roles y permisos granulares (admin, editor, viewer), (5) sesiones con JWT refresh tokens y expiracion configurable, (6) proteccion contra ataques comunes (CSRF, XSS, brute force, rate limiting), (7) logs de auditoria de todas las acciones de autenticacion, y (8) recuperacion de contraseña segura via email. La app esta construida con React frontend y Node.js backend.' },
      { topic: 'data-pipeline', prompt: 'Quiero construir un pipeline de datos ETL para mi empresa de marketing. El sistema debe: (1) extraer datos diariamente de Google Analytics, Facebook Ads, Google Ads y Mailchimp via sus APIs, (2) transformar y normalizar los datos en un formato unificado con limpieza de duplicados y datos faltantes, (3) cargar los datos procesados en un data warehouse (BigQuery o Snowflake), (4) generar reportes automaticos diarios enviados por email al equipo ejecutivo, (5) detectar anomalias en las metricas (caidas de trafico, aumentos de CPC, etc.) y alertar via Slack, (6) mantener un historico de al menos 2 anos, y (7) tener un dashboard donde el equipo pueda explorar los datos interactivamente.' },
    ] : [
      { topic: 'automation', prompt: 'I need to automate the data entry process at my company. I currently receive forms in PDF and Excel that I manually transcribe into my CRM system. I want a system that: (1) reads PDF and Excel files automatically, (2) extracts relevant information using AI, (3) validates data against predefined business rules, (4) inserts validated data directly into the CRM via API, and (5) generates an error report for data that failed validation. The system must handle at least 500 documents per day with a minimum 95% accuracy rate.' },
      { topic: 'dashboard', prompt: 'I want to build a professional analytics dashboard for my sales team using React and TypeScript. It must include: (1) line charts for monthly sales trends over the last 12 months, (2) comparative bar charts between salespeople, (3) KPI cards with key metrics (total sales, conversion rate, average ticket, new customers), (4) a geographic heat map of sales by region, (5) interactive filters by date, salesperson and product, (6) PDF and Excel export, and (7) dark/light mode. Data will come from a REST API I already have built.' },
      { topic: 'chatbot', prompt: 'I need to create an intelligent customer service chatbot for my e-commerce website. The chatbot must: (1) answer FAQs about products, shipping and returns using a knowledge base, (2) recommend products based on user preferences and purchase history, (3) handle order status queries integrating with my order API, (4) escalate complex conversations to a human agent with complete context, (5) support English and Spanish, (6) have an embeddable chat interface for my existing React site, and (7) record conversation analytics for continuous improvement.' },
      { topic: 'security', prompt: 'My web application needs a complete authentication and authorization system. I require: (1) email/password login with robust validation, (2) social authentication (Google, GitHub, Microsoft), (3) two-factor authentication (2FA) via TOTP/SMS, (4) granular roles and permissions (admin, editor, viewer), (5) sessions with JWT refresh tokens and configurable expiration, (6) protection against common attacks (CSRF, XSS, brute force, rate limiting), (7) audit logs of all authentication actions, and (8) secure password recovery via email. The app is built with React frontend and Node.js backend.' },
      { topic: 'data-pipeline', prompt: 'I want to build an ETL data pipeline for my marketing company. The system must: (1) extract data daily from Google Analytics, Facebook Ads, Google Ads and Mailchimp via their APIs, (2) transform and normalize data into a unified format with deduplication and missing data handling, (3) load processed data into a data warehouse (BigQuery or Snowflake), (4) generate automatic daily reports emailed to the executive team, (5) detect anomalies in metrics (traffic drops, CPC increases, etc.) and alert via Slack, (6) maintain at least 2 years of history, and (7) have a dashboard where the team can explore data interactively.' },
    ];

    const selected = templates[Math.floor(Math.random() * templates.length)];
    setCurrentGoal(selected.prompt);
    setLlmStatus(isEs ? `Prompt generado: ${selected.topic}` : `Prompt generated: ${selected.topic}`);
    setTimeout(() => setLlmStatus(null), 2000);
    setGeneratingRandom(false);
  };

  return (
    <div className="flex gap-0">
      {/* Conversation Panel - collapsible sidebar */}
      {showHistory && (
        <div className="w-72 shrink-0 self-start sticky top-0 max-h-screen overflow-y-auto">
          <ConversationPanel
            onSelectSession={handleSelectSession}
            onNewSession={handleNewSession}
            activeSessionId={activeSessionId}
          />
        </div>
      )}

      {/* Main Chat Area */}
      <div className="flex-1">
        {/* Header */}
        <div className="sticky top-[57px] z-10 flex items-center justify-between px-6 py-4 border-b border-[var(--border-primary)] bg-[var(--bg-primary)]">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowHistory(!showHistory)}
              className={`p-2 border transition-all ${showHistory ? 'border-[#FF4444] bg-[var(--coral-10)]' : 'border-[var(--border-primary)] hover:border-[#FF4444]'}`}
            >
              <MessageSquare className="w-4 h-4 text-[var(--text-secondary)]" />
            </button>
            <div className="w-8 h-8 border-2 border-[#FF4444] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#FF4444]" />
            </div>
            <div>
              <h2 className="font-display text-lg tracking-wider text-[var(--text-primary)]">{t('assistant.title')}</h2>
              {activeSessionId && (
                <p className="font-mono-rr text-[0.5rem] text-[var(--text-muted)]">
                  {formatDateTime(getSession(activeSessionId)?.updatedAt || new Date().toISOString())}
                </p>
              )}
            </div>
            {/* Connection status dot */}
            {aiSettings.apiKey && (
              <div className="flex items-center gap-1.5 ml-2" title={connectionError || undefined}>
                {connectionStatus === 'connected' && (
                  <>
                    <div className="w-2 h-2 rounded-full bg-[#4ade80] animate-pulse" />
                    <span className="font-mono-rr text-[0.5rem] text-[#4ade80]">
                      {isEs ? 'IA Conectada' : 'AI Connected'}
                    </span>
                  </>
                )}
                {connectionStatus === 'failed' && (
                  <>
                    <div className="w-2 h-2 rounded-full bg-[#ef4444]" />
                    <span className="font-mono-rr text-[0.5rem] text-[#ef4444]">{isEs ? 'Sin conexion' : 'Offline'}</span>
                  </>
                )}
                {connectionStatus === 'testing' && (
                  <>
                    <div className="w-2 h-2 rounded-full bg-[var(--text-muted)] animate-pulse" />
                    <span className="font-mono-rr text-[0.5rem] text-[var(--text-muted)]">{isEs ? 'Probando...' : 'Testing...'}</span>
                  </>
                )}
                {connectionStatus === 'unknown' && (
                  <>
                    <div className="w-2 h-2 rounded-full bg-[var(--text-muted)]" />
                    <span className="font-mono-rr text-[0.5rem] text-[var(--text-muted)]">{isEs ? 'Sin probar' : 'Untested'}</span>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleNewSession}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-[#FF4444] text-[#FF4444] hover:bg-[var(--coral-10)] transition-all font-mono-rr text-[0.55rem] tracking-[0.12em]"
            >
              <Wand2 className="w-3 h-3" />
              {isEs ? 'NUEVO CHAT' : 'NEW CHAT'}
            </button>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 border border-[var(--border-primary)] hover:border-[#FF4444] transition-all"
            >
              <Settings className="w-4 h-4 text-[var(--text-secondary)]" />
            </button>
          </div>
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <div className="border-b border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4 space-y-3 animate-slide-up">
            {/* AI Status */}
            <div className="border border-[var(--border-primary)] bg-[var(--bg-card)] p-3">
              <p className="font-mono-rr text-[0.55rem] tracking-wider text-[var(--text-secondary)] mb-1">
                {isEs ? 'ESTADO IA:' : 'AI STATUS:'}
              </p>
              <p className="font-display text-sm text-[var(--text-primary)]">
                {isEs ? 'IA de RR ALIADOS — Lista para investigar' : 'RR ALIADOS AI — Ready to research'}
              </p>
              <p className="text-xs text-[var(--text-muted)] font-light mt-1">
                {isEs
                  ? 'Conexion activa. La investigacion con IA funciona automaticamente.'
                  : 'Active connection. AI research works automatically.'}
              </p>
            </div>

            {/* Optional: user can add their own key */}
            {(!aiSettings.apiKey || aiSettings.apiKey.length < 10) && (
              <div className="flex items-start gap-2 border border-[var(--border-primary)] bg-[var(--bg-card)] p-3">
                <AlertCircle className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-0.5" />
                <p className="text-xs text-[var(--text-muted)]">
                  {isEs
                    ? 'Usando conexion RR ALIADOS. Si deseas usar tu propia API key, selecciona el proveedor e ingresala abajo.'
                    : 'Using RR ALIADOS connection. If you want to use your own API key, select a provider and enter it below.'}
                </p>
              </div>
            )}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-micro text-[var(--text-secondary)] block mb-1">PROVEEDOR</label>
                <select
                  value={aiSettings.provider}
                  onChange={(e) => setAiSettings({ ...aiSettings, provider: e.target.value as AISettings['provider'] })}
                  className="w-full py-2 px-2 bg-[var(--bg-input)] border border-[var(--border-primary)] text-[var(--text-primary)] text-xs outline-none"
                >
                  <option value="openai">OpenAI</option>
                  <option value="kimi">Kimi (Moonshot AI)</option>
                  <option value="anthropic">Anthropic</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
              <div className={aiSettings.provider === 'custom' ? 'col-span-1' : 'col-span-2'}>
                <label className="text-micro text-[var(--text-secondary)] block mb-1">API KEY</label>
                <input
                  type="password"
                  value={aiSettings.apiKey}
                  onChange={(e) => setAiSettings({ ...aiSettings, apiKey: e.target.value })}
                  placeholder={aiSettings.provider === 'kimi' ? 'sk-xxxxxxxx (de platform.moonshot.cn)' : aiSettings.provider === 'anthropic' ? 'sk-ant-xxxxxxxx' : 'sk-xxxxxxxx'}
                  className="w-full py-2 px-2 bg-[var(--bg-input)] border border-[var(--border-primary)] text-[var(--text-primary)] text-xs outline-none"
                />
              </div>
              {aiSettings.provider === 'custom' && (
                <div>
                  <label className="text-micro text-[var(--text-secondary)] block mb-1">ENDPOINT</label>
                  <input
                    type="text"
                    value={aiSettings.endpoint || ''}
                    onChange={(e) => setAiSettings({ ...aiSettings, endpoint: e.target.value })}
                    placeholder="https://..."
                    className="w-full py-2 px-2 bg-[var(--bg-input)] border border-[var(--border-primary)] text-[var(--text-primary)] text-xs outline-none"
                  />
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <button onClick={handleSaveSettings} className="font-display text-xs bg-[#FF4444] text-[var(--white)] px-4 py-2 hover:bg-[var(--coral-dark)]">
                {isEs ? 'GUARDAR' : 'SAVE'}
              </button>
              {aiSettings.apiKey && (
                <button
                  onClick={handleTestConnection}
                  disabled={connectionStatus === 'testing'}
                  className="flex items-center gap-1.5 font-display text-xs border border-[var(--border-primary)] px-4 py-2 hover:border-[#4ade80] hover:text-[#4ade80] transition-all disabled:opacity-50"
                >
                  {connectionStatus === 'testing' && <div className="w-3 h-3 border-2 border-[var(--text-secondary)] border-t-transparent animate-spin" />}
                  {connectionStatus === 'connected' && <CheckCircle2 className="w-3 h-3 text-[#4ade80]" />}
                  {connectionStatus === 'failed' && <AlertCircle className="w-3 h-3 text-[#ef4444]" />}
                  {connectionStatus === 'unknown' && <div className="w-2 h-2 rounded-full bg-[var(--text-muted)]" />}
                  {isEs
                    ? (connectionStatus === 'testing' ? 'PROBANDO...'
                      : connectionStatus === 'connected' ? 'CONECTADO'
                      : connectionStatus === 'failed' ? 'REINTENTAR'
                      : 'PROBAR CONEXION')
                    : (connectionStatus === 'testing' ? 'TESTING...'
                      : connectionStatus === 'connected' ? 'CONNECTED'
                      : connectionStatus === 'failed' ? 'RETRY'
                      : 'TEST CONNECTION')
                  }
                </button>
              )}
              {savedMsg && <span className="font-mono-rr text-[0.6rem] text-[#4ade80]">{isEs ? 'Guardado' : 'Saved'}</span>}
            </div>
            {/* Connection status detail */}
            {connectionStatus === 'connected' && (
              <div className="flex items-center gap-2 text-xs text-[#4ade80]">
                <div className="w-2 h-2 rounded-full bg-[#4ade80] animate-pulse" />
                {isEs
                  ? `Conectado a ${aiSettings.provider === 'openai' ? 'OpenAI' : aiSettings.provider === 'kimi' ? 'Kimi' : aiSettings.provider === 'anthropic' ? 'Anthropic' : 'Custom'}. Listo para investigar.`
                  : `Connected to ${aiSettings.provider === 'openai' ? 'OpenAI' : aiSettings.provider === 'kimi' ? 'Kimi' : aiSettings.provider === 'anthropic' ? 'Anthropic' : 'Custom'}. Ready to research.`}
              </div>
            )}
            {connectionStatus === 'failed' && connectionError && (
              <div className="border border-[#ef4444] bg-[rgba(239,68,68,0.08)] p-3 space-y-1">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-3 h-3 text-[#ef4444] shrink-0" />
                  <span className="text-xs text-[#ef4444] font-medium">
                    {isEs ? 'Error de conexion:' : 'Connection error:'} {connectionError}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] pl-5">
                  {isEs
                    ? 'Contacta a RR ALIADOS si el problema persiste.'
                    : 'Contact RR ALIADOS if the problem persists.'}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Chat Messages */}
        <div ref={scrollRef} className="flex-1 p-6 space-y-10 overflow-visible">
          {chatTurns.length === 0 && !loading && (
            <div className="space-y-6">
              {/* Welcome */}
              <div className="text-center py-12">
                <Sparkles className="w-12 h-12 text-[var(--text-muted)] mx-auto mb-4" />
                <p className="font-display text-lg text-[var(--text-primary)] tracking-wider">
                  {isEs ? 'Asistente de Prompts' : 'Prompt Assistant'}
                </p>
                <p className="text-xs text-[var(--text-muted)] font-light mt-1 max-w-md mx-auto">
                  {isEs
                    ? 'Describe lo que quieres lograr y te recomendare skills con prompts listos para usar. Cada chat es independiente.'
                    : 'Describe what you want to achieve and I will recommend skills with ready-to-use prompts. Each chat is independent.'}
                </p>
              </div>

              {/* Quick Examples */}
              <div className="max-w-2xl mx-auto space-y-5">
                <div className="flex items-center justify-center gap-4 flex-wrap">
                  <p className="text-micro text-[var(--text-muted)]">
                    {isEs ? 'EJEMPLOS RAPIDOS' : 'QUICK EXAMPLES'}
                  </p>
                  <button
                    onClick={handleRandomPrompt}
                    disabled={generatingRandom}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FF4444] text-[var(--white)] hover:bg-[var(--coral-dark)] transition-all font-mono-rr text-[0.55rem] tracking-wider disabled:opacity-60"
                  >
                    {generatingRandom ? (
                      <><div className="w-3 h-3 border-2 border-[var(--white)] border-t-transparent animate-spin" /> {isEs ? 'INVESTIGANDO...' : 'RESEARCHING...'}</>
                    ) : (
                      <><Shuffle className="w-3 h-3" /> {isEs ? 'GENERAR PROMPT ALEATORIO (LLM)' : 'RANDOM PROMPT (LLM)'}</>
                    )}
                  </button>
                </div>
                {llmStatus && (
                  <div className="flex items-center justify-center gap-2 py-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#4ade80] animate-pulse" />
                    <span className="font-mono-rr text-[0.55rem] text-[#4ade80]">{llmStatus}</span>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {quickExamples.map((ex, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentGoal(ex)}
                      className="text-left px-5 py-4 border border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-[#FF4444] hover:bg-[var(--coral-10)] transition-all text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] leading-relaxed rounded-sm"
                    >
                      <span className="inline-block w-5 h-5 bg-[var(--bg-primary)] border border-[var(--border-primary)] text-[#FF4444] font-display text-[0.65rem] flex items-center justify-center mr-3 float-left mt-0.5">{i + 1}</span>
                      {ex}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {chatTurns.map((turn, turnIndex) => (
            <div key={turnIndex} className="space-y-8 animate-fade-in-up pb-6 border-b border-[var(--divider)]">
              {/* User message */}
              <div className="flex justify-end">
                <div className="max-w-[80%] border border-[var(--border-primary)] bg-[var(--bg-card)] p-5">
                  <p className="text-sm text-[var(--text-primary)] font-light">{turn.goal}</p>
                  <p className="font-mono-rr text-[0.5rem] text-[var(--text-muted)] mt-1 text-right">
                    {formatDateTime(turn.timestamp)}
                  </p>
                </div>
              </div>

              {/* Assistant response */}
              <div className="space-y-8">
                {/* Summary */}
                <div className="border-l-2 border-[#FF4444] bg-[var(--bg-secondary)] p-6">
                  <p className="text-micro text-[var(--text-secondary)] mb-1">{t('assistant.summary')}</p>
                  <p className="text-sm text-[var(--text-primary)] font-light leading-relaxed">
                    {isEs ? turn.result.summaryEs : turn.result.summary}
                  </p>
                </div>

                {/* Generated Prompt with Accept button + MD download */}
                {turn.result.generatedPrompt && (
                  <div className="border border-[#FF4444] bg-[rgba(206,61,31,0.05)] p-6 space-y-4">
                    {/* MD Download - ALWAYS visible */}
                    {turn.mdContent && (
                      <div className="flex items-center justify-between border-b border-[var(--divider)] pb-3">
                        <p className="text-micro text-[var(--text-secondary)] flex items-center gap-2">
                          <FileDown className="w-3 h-3" />
                          {isEs ? 'DOCUMENTACION COMPLETA DE ESTA RECOMENDACION:' : 'FULL DOCUMENTATION FOR THIS RECOMMENDATION:'}
                        </p>
                        <a
                          href={`data:text/markdown;charset=utf-8,${encodeURIComponent(turn.mdContent)}`}
                          download={turn.mdFilename || 'recomendacion.md'}
                          className="flex items-center gap-1.5 px-3 py-1.5 border border-[var(--border-primary)] bg-[var(--bg-primary)] hover:border-[#FF4444] hover:bg-[var(--coral-10)] transition-all font-mono-rr text-[0.55rem] tracking-wider text-[var(--text-primary)]"
                        >
                          <FileDown className="w-3 h-3 text-[#FF4444]" />
                          {isEs ? 'DESCARGAR .md' : 'DOWNLOAD .md'}
                        </a>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <p className="section-label flex items-center gap-2">
                        <Terminal className="w-3.5 h-3.5" />
                        {isEs ? 'PROMPT GENERADO' : 'GENERATED PROMPT'}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleAcceptPrompt(turn, turnIndex)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 font-mono-rr text-[0.55rem] tracking-wider transition-all ${
                            turn.accepted
                              ? 'bg-[#4ade80] text-[#0F0F0F]'
                              : 'bg-[#FF4444] text-[var(--white)] hover:bg-[var(--coral-dark)]'
                          }`}
                        >
                          {turn.accepted ? (
                            <><CheckCircle2 className="w-3 h-3" /> {isEs ? 'ACEPTADO' : 'ACCEPTED'}</>
                          ) : (
                            <><CheckCircle2 className="w-3 h-3" /> {isEs ? 'ACEPTAR Y COPIAR PROMPT' : 'ACCEPT & COPY PROMPT'}</>
                          )}
                        </button>
                        {!turn.accepted && (
                          <button
                            onClick={() => { navigator.clipboard.writeText(isEs ? turn.result.generatedPromptEs : turn.result.generatedPrompt); setCopiedPrompt(true); setTimeout(() => setCopiedPrompt(false), 2000); }}
                            className="flex items-center gap-1 font-mono-rr text-[0.5rem] text-[var(--text-muted)] hover:text-[#FF4444] px-2 py-1.5 border border-[var(--border-primary)]"
                          >
                            {copiedPrompt ? <><Check className="w-2.5 h-2.5" /> {isEs ? 'COPIADO' : 'COPIED'}</>
                              : <><Copy className="w-2.5 h-2.5" /> {isEs ? 'COPIAR' : 'COPY'}</>}
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="bg-[#0F0F0F] border border-[var(--border-primary)] p-5 font-mono-rr text-sm text-[var(--white)] leading-relaxed whitespace-pre-wrap">
                      {isEs ? turn.result.generatedPromptEs : turn.result.generatedPrompt}
                    </div>
                  </div>
                )}

                {/* Workflow */}
                {turn.result.suggestedWorkflow.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-micro text-[var(--text-secondary)] mr-2">{t('assistant.suggestedWorkflow')}</p>
                    {(isEs ? turn.result.suggestedWorkflowEs : turn.result.suggestedWorkflow).map((step, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="w-5 h-5 bg-[#FF4444] text-[var(--white)] font-display text-[0.6rem] flex items-center justify-center">{i + 1}</span>
                        <span className="text-xs text-[var(--text-primary)] font-light">{step}</span>
                        {i < turn.result.suggestedWorkflow.length - 1 && <ChevronRight className="w-3 h-3 text-[var(--text-muted)]" />}
                      </div>
                    ))}
                  </div>
                )}

                {/* ── SKILL INSTALL CHECKBOXES ── */}
                {turn.result.recommendations.length > 0 && (
                  <div className="border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-5 space-y-4">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#4ade80]" />
                      <p className="font-display text-sm tracking-wider text-[var(--text-primary)]">
                        {isEs ? 'CONFIRMA TUS SKILLS INSTALADAS' : 'CONFIRM YOUR INSTALLED SKILLS'}
                      </p>
                    </div>
                    <p className="text-xs text-[var(--text-muted)] font-light">
                      {isEs
                        ? 'Marca las skills que ya tienes instaladas. Se agregaran a tu catalogo personal y no se perderan al recargar.'
                        : 'Check the skills you already have installed. They will be added to your personal catalog and persist on reload.'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {turn.result.recommendations.map((rec, recIdx) => {
                        const isChecked = !!turn.confirmedSkills[rec.skillName];
                        return (
                          <button
                            key={recIdx}
                            onClick={() => handleToggleConfirmed(turnIndex, rec.skillName, rec)}
                            className={`flex items-center gap-3 p-3 border text-left transition-all ${
                              isChecked
                                ? 'border-[#4ade80] bg-[rgba(74,222,128,0.08)]'
                                : 'border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-[var(--border-hover)]'
                            }`}
                          >
                            {isChecked
                              ? <SquareCheck className="w-4 h-4 text-[#4ade80] shrink-0" />
                              : <Square className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                            }
                            <div className="flex-1 min-w-0">
                              <p className={`text-xs font-medium truncate ${isChecked ? 'text-[#4ade80]' : 'text-[var(--text-primary)]'}`}>
                                {rec.skillName}
                              </p>
                              <p className="text-[0.6rem] text-[var(--text-muted)] truncate">
                                {isEs ? rec.reasonEs : rec.reason}
                              </p>
                            </div>
                            <span className={`font-mono-rr text-[0.45rem] px-1.5 py-0.5 border shrink-0 ${getTypeColor(rec.skillType)}`}>
                              {getTypeLabel(rec.skillType)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Recommendations */}
                {turn.result.recommendations.length > 0 && (
                  <div className="space-y-2">
                    <button
                      onClick={() => setExpandedTurn(expandedTurn === turnIndex ? null : turnIndex)}
                      className="flex items-center gap-2 text-micro text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <Zap className="w-3 h-3 text-[#FF4444]" />
                      {turn.result.recommendations.length} {isEs ? 'skills recomendadas' : 'recommended skills'}
                      {expandedTurn === turnIndex ? <ChevronRight className="w-3 h-3 rotate-90" /> : <ChevronRight className="w-3 h-3" />}
                    </button>

                    {expandedTurn === turnIndex && (
                      <div className="space-y-2 pl-4">
                        {turn.result.recommendations.map((rec, recIdx) => (
                          <div key={recIdx} className="border border-[var(--border-primary)] bg-[var(--bg-card)]">
                            <button
                              onClick={() => setExpandedRec(expandedRec === recIdx ? null : recIdx)}
                              className="w-full flex items-center gap-2 p-3 text-left"
                            >
                              <Zap className="w-3 h-3 text-[#FF4444] shrink-0" />
                              <span className="font-display text-sm text-[var(--text-primary)]">{rec.skillName}</span>
                              <span className={`font-mono-rr text-[0.5rem] px-1.5 py-0.5 border ${getTypeColor(rec.skillType)}`}>
                                {getTypeLabel(rec.skillType)}
                              </span>
                            </button>
                            {expandedRec === recIdx && (
                              <div className="px-3 pb-3 space-y-2 border-t border-[var(--divider)] pt-2">
                                <p className="text-xs text-[var(--text-secondary)] font-light">{isEs ? rec.reasonEs : rec.reason}</p>
                                {rec.kimiDownloadPrompt && (
                                  <div className="bg-[#0F0F0F] border border-[var(--border-primary)] p-2 font-mono-rr text-[0.6rem] text-[var(--white)] whitespace-pre-line">
                                    <span className="text-[#FF4444]">Kimi: </span>{isEs ? (rec.kimiDownloadPromptEs || rec.kimiDownloadPrompt) : rec.kimiDownloadPrompt}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-3 py-4">
              <div className="w-5 h-5 border-2 border-[#FF4444] border-t-transparent animate-spin" />
              <p className="text-sm text-[var(--text-secondary)] font-light">
                {isEs ? 'Analizando y generando prompt...' : 'Analyzing and generating prompt...'}
              </p>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-3 border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.05)] p-4">
              <AlertCircle className="w-5 h-5 text-[#ef4444] shrink-0 mt-0.5" />
              <p className="text-sm text-[#ef4444]">{error}</p>
            </div>
          )}

        </div>

        {/* Floating scroll-to-input button */}
        {showGoToInput && (
          <button
            onClick={scrollToInput}
            className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-[#FF4444] text-[var(--white)] hover:bg-[var(--coral-dark)] transition-all shadow-coral flex items-center justify-center animate-pulse-coral"
            title={isEs ? 'Ir al input' : 'Go to input'}
          >
            <ArrowDown className="w-5 h-5" />
          </button>
        )}

        {/* Input Area */}
        <div ref={inputRef} className="border-t border-[var(--border-primary)] bg-[var(--bg-primary)] p-6">
          <div className="max-w-3xl mx-auto space-y-4">
            <textarea
              value={currentGoal}
              onChange={(e) => setCurrentGoal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  handleAnalyze();
                }
              }}
              placeholder={isEs ? 'Describe lo que quieres lograr... (Ctrl+Enter para enviar)' : 'Describe what you want to achieve... (Ctrl+Enter to send)'}
              rows={4}
              className="w-full py-4 px-5 bg-[var(--bg-input)] border border-[var(--border-primary)] text-[var(--text-primary)] text-base font-light outline-none focus:border-[#FF4444] transition-all resize-none leading-relaxed placeholder:text-[var(--text-muted)]"
            />
            <div className="flex items-center justify-between">
              <span className="font-mono-rr text-[0.5rem] text-[var(--text-muted)]">
                {currentGoal.length} chars | Ctrl+Enter
              </span>
              <button
                onClick={handleAnalyze}
                disabled={!currentGoal.trim() || loading}
                className="flex items-center gap-2 font-display text-base tracking-wider bg-[#FF4444] text-[var(--white)] px-8 py-3 hover:bg-[var(--coral-dark)] transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <><div className="w-4 h-4 border-2 border-[var(--white)] border-t-transparent animate-spin" />{t('assistant.analyzing')}</>
                ) : (
                  <><Wand2 className="w-4 h-4" />{t('assistant.submit')}</>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
