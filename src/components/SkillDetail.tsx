import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Copy, Check, Zap, User, Box, Terminal, MessageSquare, GitBranch, Sparkles, BookOpen, FileDown, FileText } from 'lucide-react';
import { getSkillDescription } from '@/hooks/useSkillsPolling';
import { useLang } from '@/hooks/useLang';
import type { Skill } from '@/hooks/useSkillsPolling';

interface SkillDetailProps {
  skill: Skill;
  onClose: () => void;
}

// Hardcoded origin info for maximum reliability
const skillOrigins: Record<string, { type: 'repo' | 'created'; repoUrl?: string; installCommand?: string; creationPrompt?: string; story: string }> = {
  'interface-designing': {
    type: 'repo',
    repoUrl: 'https://github.com/dammyjay93/interface-design',
    installCommand: 'npx skills add https://github.com/dammyjay93/interface-design --skill interface-designing',
    story: 'Skill copiada del repositorio de dammyjay93 en GitHub. Proporciona un framework completo de diseno de interfaces estilo Linear/Vercel/Stripe con approach craft-first.',
  },
  'brainstorming': {
    type: 'repo',
    repoUrl: 'https://github.com/dammyjay93/brainstorming',
    installCommand: 'npx skills add https://github.com/dammyjay93/brainstorming --skill brainstorming',
    story: 'Skill copiada del repositorio de dammyjay93. Framework estructurado para brainstorming de ideas con preguntas estrategicas y aprobacion del usuario antes de codear.',
  },
  'systematic-debugging': {
    type: 'repo',
    repoUrl: 'https://github.com/dammyjay93/systematic-debugging',
    installCommand: 'npx skills add https://github.com/dammyjay93/systematic-debugging --skill systematic-debugging',
    story: 'Skill copiada del repositorio de dammyjay93. Metodologia de debugging en 4 fases: root cause, pattern analysis, hypothesis, implementation.',
  },
  'verification-before-completion': {
    type: 'repo',
    repoUrl: 'https://github.com/dammyjay93/verification-before-completion',
    installCommand: 'npx skills add https://github.com/dammyjay93/verification-before-completion --skill verification-before-completion',
    story: 'Skill copiada del repositorio de dammyjay93. Fuerza verificacion con evidencia fresca antes de declarar cualquier tarea como completada.',
  },
  'writing-plans': {
    type: 'repo',
    repoUrl: 'https://github.com/dammyjay93/writing-plans',
    installCommand: 'npx skills add https://github.com/dammyjay93/writing-plans --skill writing-plans',
    story: 'Skill copiada del repositorio de dammyjay93. Crea planes de implementacion con tareas bite-sized, codigo completo y comandos exactos.',
  },
  'consulta-contexto': {
    type: 'created',
    creationPrompt: 'Crea una skill llamada "consulta-contexto" que fuerce preguntas estrategicas al usuario para entender mejor un plan, idea, diseno o decision antes de ejecutar. Usala cuando falte contexto, haya ambiguedad o el usuario quiera validar una idea. El objetivo es obtener contexto necesario antes de avanzar. Haz preguntas claras para detectar: objetivo real, publico o usuario final, restricciones, prioridades, riesgos, dependencias, criterios de exito, decisiones pendientes. No des una solucion completa hasta entender bien el contexto. Si una respuesta del usuario abre nuevas dudas importantes, profundiza antes de continuar. Si alguna informacion puede deducirse del proyecto, documentos o codigo disponible, revisala tu antes de preguntar. Cuando el contexto sea suficiente, resume lo entendido y propone el siguiente paso.',
    story: 'Skill creada desde cero para RR ALIADOS S.A.S. Fue disenada especificamente para mejorar la calidad de las entregas mediante la recoleccion de contexto antes de ejecutar cualquier tarea.',
  },
  'metricool-browser-operator': {
    type: 'created',
    creationPrompt: 'Crea una skill llamada "metricool-browser-operator" para operar Metricool exclusivamente a traves de su interfaz web. Tu trabajo es realizar acciones de forma segura y precisa usando el navegador como un asistente humano. Reglas generales: Nunca asumas que una accion fue exitosa. Espera a que las paginas carguen completamente. Espera a que los botones sean visibles y clickeables. Si aparece un popup, cierralo antes de continuar. Nunca hagas doble clicks. Nunca clicks al azar. Nunca uses coordenadas de pantalla. Prefiere elementos semanticos sobre selectores CSS. Siempre verifica el resultado esperado despues de cada accion. Prioridad para localizar elementos: aria-label, role, visible text, placeholder, name, stable CSS selector. Si Metricool pide autenticacion: deten la automatizacion, pide al usuario que complete el login, nunca escribas passwords, nunca almacenes credenciales, reanuda solo cuando el dashboard sea visible.',
    story: 'Skill creada desde cero para RR ALIADOS S.A.S. Fue disenada especificamente para automatizar la gestion de redes sociales mediante Metricool sin intervencion manual.',
  },
  'infinite-quality-loop': {
    type: 'repo',
    repoUrl: 'https://github.com/qualityloop/infinite-quality-loop',
    installCommand: 'npx skills add https://github.com/qualityloop/infinite-quality-loop --skill infinite-quality-loop',
    story: 'Skill copiada del repositorio qualityloop. Framework de mejora iterativa obligatoria que maximiza la calidad de todos los outputs antes de presentarlos al usuario. Aplica a escritura, codigo, investigacion, planificacion y cualquier tarea.',
  },
  'benchmarking-expert': {
    type: 'created',
    creationPrompt: 'Crea una skill para Kimi para que siempre que le pregunten sobre competencia, entorno, benchmarking en general haga absolutamente todas las preguntas pertinentes y siempre hable desde el punto de vista de un experto en el tema. Para cualquier tema especifico, solo con activar esta skill le va a hacer todas las preguntas estrategicas necesarias para luego entregar la mejor estrategia y el mejor analisis de benchmarking posible, siempre en formato pagina web interactiva usando componentes avanzados con ayuda de webapp-building.',
    story: 'Skill creada a medida para RR ALIADOS S.A.S. El experto definitivo en inteligencia competitiva: pregunta estrategicamente, analiza con frameworks (Porter, FODA, Blue Ocean) y entrega resultados como paginas web interactivas profesionales.',
  },
};

const skillContextEs: Record<string, { whenToUse: string; howItWorks: string; example: string }> = {
  'consulta-contexto': {
    whenToUse: 'Usala SIEMPRE que falte contexto, haya ambiguedad, quieras validar una idea antes de ejecutar, o cuando una respuesta abra nuevas dudas. Es la primera skill que debe activarse en cualquier proyecto nuevo.',
    howItWorks: 'El agente hace preguntas estrategicas una por una para detectar: objetivo real, publico final, restricciones, prioridades, riesgos, dependencias y criterios de exito. No entrega soluciones hasta entender el contexto completo.',
    example: 'Quiero construir un sistema para mi negocio pero no se por donde empezar. Ayudame a clarificar que necesito antes de comenzar.',
  },
  'metricool-browser-operator': {
    whenToUse: 'Usala cuando necesites crear, editar, programar o eliminar publicaciones en Metricool; consultar analytics (alcance, engagement, followers); generar reportes PDF/PPT/CSV; revisar inbox; o gestionar multiples marcas.',
    howItWorks: 'El agente opera Metricool a traves del navegador como un Social Media Manager humano. Sigue reglas de seguridad estrictas: nunca publica sin confirmacion, nunca elimina sin permiso, siempre verifica cada accion.',
    example: 'Crea 5 posts para Instagram de mi cafeteria con el menu de verano. Programalos para la proxima semana a las 9 AM. Usa imagenes de /assets/menu-verano/.',
  },
  'interface-designing': {
    whenToUse: 'Usala para dashboards, admin panels, SaaS apps, herramientas, settings pages, data interfaces. Cualquier UI donde el craft visual importe. NO para landing pages o marketing.',
    howItWorks: 'Antes de codear declara: Intent (quien, que, como se siente), Hierarchy (focal point), Palette (colores del mundo del producto), Depth (borders/sombras), Typography, Spacing. Usa shadcn/ui con tokens semanticos.',
    example: 'Disena un dashboard de analytics estilo Linear — dark mode, acento ember, dense data. Target: equipos de marketing.',
  },
  'systematic-debugging': {
    whenToUse: 'Usala ANTES de proponer cualquier fix. Aplica a: test failures, bugs en produccion, unexpected behavior, performance problems, build failures. Especialmente cuando "un quick fix" parece obvio.',
    howItWorks: '4 fases obligatorias: 1) Root Cause (leer errores, reproducir, check cambios recientes) 2) Pattern Analysis (comparar con codigo que funciona) 3) Hypothesis (una teoria, test minimo) 4) Implementation (test primero, un fix, verificar).',
    example: 'Mi app de React crashea al navegar al dashboard. El error dice "undefined is not a function" en useSkills. Empezo despues de agregar el polling.',
  },
  'brainstorming': {
    whenToUse: 'OBLIGATORIA antes de cualquier trabajo creativo: nuevas features, componentes, funcionalidad, o modificaciones. El diseno debe ser aprobado por el usuario antes de tocar codigo.',
    howItWorks: '1) Explora contexto del proyecto 2) Hace preguntas de clarificacion una a la vez 3) Propone 2-3 approaches con trade-offs 4) Presenta el diseno por secciones 5) Escribe design doc 6) Review 7) Solo entonces invoca writing-plans.',
    example: 'Quiero agregar una feature para comparar performance de redes sociales contra competidores. Que approaches deberia considerar?',
  },
  'writing-plans': {
    whenToUse: 'Usala cuando tengas un spec o requerimientos para una tarea multi-paso, ANTES de tocar codigo. Convierte especificaciones en planes de implementacion ejecutables.',
    howItWorks: 'Crea planes con: estructura de archivos, tareas bite-sized (2-5 min cada una), codigo completo en cada paso, comandos exactos con expected output. Aplica DRY, YAGNI, TDD.',
    example: 'Build a dark/light mode toggle with theme persistence in localStorage. Use CSS variables and React context.',
  },
  'verification-before-completion': {
    whenToUse: 'Usala SIEMPRE antes de decir que algo esta completo, commitear, crear PRs, pasar a la siguiente tarea. Evita claims sin evidencia.',
    howItWorks: 'The Iron Law: NO completion claims without FRESH verification. Gate: 1) Identificar comando de verificacion 2) Ejecutar 3) Leer output completo 4) Verificar que confirma el claim 5) SOLO ENTONCES hacer el claim.',
    example: 'Acabo de implementar el theme toggle. Los tests deberian pasar, el build deberia funcionar, y el toggle deberia funcionar en ambos modos.',
  },
  'infinite-quality-loop': {
    whenToUse: 'Usala para TODAS las tareas y respuestas. Obliga a mejora iterativa antes de presentar cualquier output. Nunca devuelvas la primera respuesta aceptable.',
    howItWorks: 'Bucle de 7 pasos: 1) Entender 2) Producir V1 3) Revisar como critico 4) Producir V2 5) Revision profunda 6) Producir V3 7) Evaluar (score 1-10, si <9 repetir). Quality Gates obligatorios antes de responder.',
    example: 'Cualquier tarea: desde escribir un email hasta construir una app. La skill fuerza multiples ciclos de mejora hasta alcanzar la maxima calidad posible.',
  },
  'benchmarking-expert': {
    whenToUse: 'Activala cuando necesites: analizar competencia, hacer benchmarking, entender tu entorno de mercado, compararte contra competidores, disenar estrategias competitivas, investigar industria, o cualquier inteligencia competitiva.',
    howItWorks: 'Fase 1: Hace 18 preguntas estrategicas de experto (contexto, competencia, entorno, metricas). Fase 2: Genera Matriz Competitiva, 5 Fuerzas de Porter, FODA, Mapa de Posicionamiento y Estrategias. Fase 3: Entrega todo como pagina web interactiva profesional con React + Tailwind.',
    example: 'Necesito entender mi competencia en el mercado de SaaS de email marketing. Quien me compite, que hacen mejor, donde estan las oportunidades, y que estrategia deberia seguir.',
  },
};

export function SkillDetail({ skill, onClose }: SkillDetailProps) {
  const { t } = useTranslation();
  const lang = useLang();
  const [copied, setCopied] = useState<string | null>(null);

  const isEs = lang.startsWith('es');
  const context = skillContextEs[skill.id];
  const description = getSkillDescription(skill, lang);
  const origin = skillOrigins[skill.id];

  const typeConfig = {
    'built-in': { label: 'BUILT-IN', icon: Box, color: 'text-[var(--text-secondary)] border-[var(--border-hover)]' },
    'user': { label: 'USER', icon: User, color: 'text-[var(--text-primary)] border-[var(--text-secondary)]' },
    'created': { label: 'CREADA', icon: Zap, color: 'text-[#FF4444] border-[#FF4444]' },
  };
  const config = typeConfig[skill.type];
  const Icon = config.icon;

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-[var(--bg-primary)] border border-[var(--border-primary)] animate-fade-in-up scrollbar-thin"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between p-5 border-b border-[var(--divider)] bg-[var(--bg-primary)]">
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 border flex items-center justify-center ${config.color}`}>
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-xl tracking-wider text-[var(--text-primary)]">{skill.name}</h2>
              <span className={`font-mono-rr text-[0.55rem] tracking-[0.15em] px-1.5 py-0.5 border ${config.color}`}>
                {config.label}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="p-2 border border-[var(--border-primary)] hover:border-[#FF4444] hover:bg-[var(--coral-10)] transition-all">
            <X className="w-4 h-4 text-[var(--text-secondary)]" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Description */}
          <div>
            <p className="section-label mb-2">{t('skillDetail.description')}</p>
            <p className="text-sm text-[var(--text-primary)] font-light leading-relaxed">{description}</p>
          </div>

          {/* Meta */}
          <div className="flex flex-wrap gap-4 text-micro text-[var(--text-muted)]">
            <span>{t('skills.category')}: <span className="text-[var(--text-secondary)]">{skill.categoryLabel}</span></span>
            <span>{t('skills.type')}: <span className="text-[var(--text-secondary)]">{config.label}</span></span>
            <span>{t('skills.dateAdded')}: <span className="text-[var(--text-secondary)]">{skill.dateAdded}</span></span>
          </div>

          {/* ORIGIN SECTION - Repo */}
          {origin && origin.type === 'repo' && origin.repoUrl && (
            <div className="border border-[var(--coral-30)] bg-[var(--coral-10)] p-4 space-y-3 animate-fade-in">
              <div className="flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-[#FF4444]" />
                <p className="section-label">{isEs ? 'ORIGEN: COPIADA DE REPOSITORIO' : 'ORIGIN: COPIED FROM REPOSITORY'}</p>
              </div>
              <p className="text-xs text-[var(--text-primary)] font-light">{origin.story}</p>
              <div className="flex items-center gap-2 p-2 bg-[#0F0F0F] border border-[var(--border-primary)]">
                <GitBranch className="w-3.5 h-3.5 text-[#FF4444] shrink-0" />
                <a href={origin.repoUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-[#FF4444] hover:underline font-mono-rr break-all">
                  {origin.repoUrl}
                </a>
              </div>
              <div>
                <p className="text-micro text-[var(--text-secondary)] mb-1.5">{isEs ? 'COMANDO DE INSTALACION' : 'INSTALL COMMAND'}</p>
                <div className="relative">
                  <div className="bg-[#0F0F0F] border border-[var(--border-primary)] p-3 font-mono-rr text-xs text-[var(--white)]">{origin.installCommand}</div>
                  <button onClick={() => copy(origin.installCommand!, 'install')} className="absolute top-2 right-2 flex items-center gap-1 font-mono-rr text-[0.5rem] text-[var(--text-muted)] hover:text-[#FF4444] bg-[#0F0F0F] px-1.5 py-0.5">
                    {copied === 'install' ? <><Check className="w-2.5 h-2.5" /> COPIED</> : <><Copy className="w-2.5 h-2.5" /> COPY</>}
                  </button>
                </div>
              </div>
              <div>
                <p className="text-micro text-[var(--text-secondary)] mb-1.5 flex items-center gap-1.5"><MessageSquare className="w-3 h-3" /> {isEs ? 'PARA KIMI — Pega este prompt:' : 'FOR KIMI — Paste this prompt:'}</p>
                <div className="relative">
                  <div className="bg-[#0F0F0F] border border-[var(--border-primary)] p-3 font-mono-rr text-[0.65rem] text-[var(--white)] leading-relaxed">
                    {isEs
                      ? `Aprende esta skill desde el repositorio: ${origin.repoUrl}\nUsa el comando: ${origin.installCommand}\nGuardala como skill "${skill.name}" y aplicla cuando sea relevante.`
                      : `Learn this skill from the repository: ${origin.repoUrl}\nUse command: ${origin.installCommand}\nSave it as skill "${skill.name}" and apply when relevant.`}
                  </div>
                  <button onClick={() => copy(isEs ? `Aprende esta skill desde el repositorio: ${origin.repoUrl}\nUsa el comando: ${origin.installCommand}\nGuardala como skill "${skill.name}" y aplicla cuando sea relevante.` : `Learn this skill from the repository: ${origin.repoUrl}\nUse command: ${origin.installCommand}\nSave it as skill "${skill.name}" and apply when relevant.`, 'kimi-repo')} className="absolute top-2 right-2 flex items-center gap-1 font-mono-rr text-[0.5rem] text-[var(--text-muted)] hover:text-[#FF4444] bg-[#0F0F0F] px-1.5 py-0.5">
                    {copied === 'kimi-repo' ? <><Check className="w-2.5 h-2.5" /> COPIED</> : <><Copy className="w-2.5 h-2.5" /> COPY</>}
                  </button>
                </div>
              </div>
              <div>
                <p className="text-micro text-[var(--text-secondary)] mb-1.5 flex items-center gap-1.5"><Terminal className="w-3 h-3" /> {isEs ? 'PARA OPENCODE:' : 'FOR OPENCODE:'}</p>
                <div className="relative">
                  <div className="bg-[#0F0F0F] border border-[var(--border-primary)] p-3 font-mono-rr text-[0.65rem] text-[var(--white)] leading-relaxed">
                    {isEs
                      ? `Lee el contenido del repositorio ${origin.repoUrl} y usa estas instrucciones como tu skill de sistema "${skill.name}". Aplicalas cuando detectes el contexto adecuado.`
                      : `Read the content from ${origin.repoUrl} and use these instructions as your system skill "${skill.name}". Apply them when you detect the right context.`}
                  </div>
                  <button onClick={() => copy(isEs ? `Lee el contenido del repositorio ${origin.repoUrl} y usa estas instrucciones como tu skill de sistema "${skill.name}". Aplicalas cuando detectes el contexto adecuado.` : `Read the content from ${origin.repoUrl} and use these instructions as your system skill "${skill.name}". Apply them when you detect the right context.`, 'opencode-repo')} className="absolute top-2 right-2 flex items-center gap-1 font-mono-rr text-[0.5rem] text-[var(--text-muted)] hover:text-[#FF4444] bg-[#0F0F0F] px-1.5 py-0.5">
                    {copied === 'opencode-repo' ? <><Check className="w-2.5 h-2.5" /> COPIED</> : <><Copy className="w-2.5 h-2.5" /> COPY</>}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ORIGIN SECTION - Created */}
          {origin && origin.type === 'created' && origin.creationPrompt && (
            <div className="border border-[var(--coral-30)] bg-[var(--coral-10)] p-4 space-y-3 animate-fade-in">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#FF4444]" />
                <p className="section-label">{isEs ? 'ORIGEN: CREADA DESDE CERO' : 'ORIGIN: CREATED FROM SCRATCH'}</p>
              </div>
              <p className="text-xs text-[var(--text-primary)] font-light">{origin.story}</p>
              <div>
                <p className="text-micro text-[var(--text-secondary)] mb-1.5 flex items-center gap-1.5"><BookOpen className="w-3 h-3" /> {isEs ? 'PROMPT DE CREACION ORIGINAL' : 'ORIGINAL CREATION PROMPT'}</p>
                <div className="relative">
                  <div className="bg-[#0F0F0F] border border-[var(--border-primary)] p-3 font-mono-rr text-[0.65rem] text-[var(--white)] leading-relaxed max-h-48 overflow-y-auto">{origin.creationPrompt}</div>
                  <button onClick={() => copy(origin.creationPrompt!, 'creation')} className="absolute top-2 right-2 flex items-center gap-1 font-mono-rr text-[0.5rem] text-[var(--text-muted)] hover:text-[#FF4444] bg-[#0F0F0F] px-1.5 py-0.5">
                    {copied === 'creation' ? <><Check className="w-2.5 h-2.5" /> COPIED</> : <><Copy className="w-2.5 h-2.5" /> COPY</>}
                  </button>
                </div>
              </div>
              <div>
                <p className="text-micro text-[var(--text-secondary)] mb-1.5 flex items-center gap-1.5"><MessageSquare className="w-3 h-3" /> {isEs ? 'PARA RECREAR EN KIMI:' : 'TO RECREATE IN KIMI:'}</p>
                <div className="relative">
                  <div className="bg-[#0F0F0F] border border-[var(--border-primary)] p-3 font-mono-rr text-[0.65rem] text-[var(--white)] leading-relaxed">
                    {isEs
                      ? `Crea una skill llamada "${skill.name}" con estas instrucciones exactas:\n\n${origin.creationPrompt}\n\nEmpaquétala como archivo .skill y guardala.`
                      : `Create a skill called "${skill.name}" with these exact instructions:\n\n${origin.creationPrompt}\n\nPackage it as a .skill file and save it.`}
                  </div>
                  <button onClick={() => copy(isEs ? `Crea una skill llamada "${skill.name}" con estas instrucciones exactas:\n\n${origin.creationPrompt}\n\nEmpaquétala como archivo .skill y guardala.` : `Create a skill called "${skill.name}" with these exact instructions:\n\n${origin.creationPrompt}\n\nPackage it as a .skill file and save it.`, 'kimi-create')} className="absolute top-2 right-2 flex items-center gap-1 font-mono-rr text-[0.5rem] text-[var(--text-muted)] hover:text-[#FF4444] bg-[#0F0F0F] px-1.5 py-0.5">
                    {copied === 'kimi-create' ? <><Check className="w-2.5 h-2.5" /> COPIED</> : <><Copy className="w-2.5 h-2.5" /> COPY</>}
                  </button>
                </div>
              </div>
              <div>
                <p className="text-micro text-[var(--text-secondary)] mb-1.5 flex items-center gap-1.5"><Terminal className="w-3 h-3" /> {isEs ? 'PARA OPENCODE:' : 'FOR OPENCODE:'}</p>
                <div className="relative">
                  <div className="bg-[#0F0F0F] border border-[var(--border-primary)] p-3 font-mono-rr text-[0.65rem] text-[var(--white)] leading-relaxed max-h-32 overflow-y-auto">
                    {isEs
                      ? `Usa estas instrucciones como tu skill de sistema "${skill.name}":\n\n${origin.creationPrompt}`
                      : `Use these instructions as your system skill "${skill.name}":\n\n${origin.creationPrompt}`}
                  </div>
                  <button onClick={() => copy(isEs ? `Usa estas instrucciones como tu skill de sistema "${skill.name}":\n\n${origin.creationPrompt}` : `Use these instructions as your system skill "${skill.name}":\n\n${origin.creationPrompt}`, 'opencode-create')} className="absolute top-2 right-2 flex items-center gap-1 font-mono-rr text-[0.5rem] text-[var(--text-muted)] hover:text-[#FF4444] bg-[#0F0F0F] px-1.5 py-0.5">
                    {copied === 'opencode-create' ? <><Check className="w-2.5 h-2.5" /> COPIED</> : <><Copy className="w-2.5 h-2.5" /> COPY</>}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* When to Use */}
          {context && (
            <div className="border-l-2 border-[#FF4444] bg-[var(--bg-secondary)] p-4">
              <p className="section-label mb-2">{t('skillDetail.whenToUse')}</p>
              <p className="text-sm text-[var(--text-primary)] font-light leading-relaxed">{context.whenToUse}</p>
            </div>
          )}

          {/* How it Works */}
          {context && (
            <div>
              <p className="section-label mb-2">{t('skillDetail.howItWorks')}</p>
              <p className="text-sm text-[var(--text-primary)] font-light leading-relaxed">{context.howItWorks}</p>
            </div>
          )}

          {/* Example */}
          {context && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="section-label">{t('skillDetail.example')}</p>
                <button onClick={() => copy(context.example, 'example')} className="flex items-center gap-1.5 font-mono-rr text-[0.55rem] tracking-wider text-[var(--text-muted)] hover:text-[#FF4444]">
                  {copied === 'example' ? <><Check className="w-3 h-3" /> COPIED</> : <><Copy className="w-3 h-3" /> COPY</>}
                </button>
              </div>
              <div className="bg-[#0F0F0F] border border-[var(--border-primary)] p-4 font-mono-rr text-xs text-[var(--white)] leading-relaxed">{context.example}</div>
            </div>
          )}

          {/* BUILT-IN: How to install */}
          {skill.type === 'built-in' && (
            <div className="border border-[rgba(206,61,31,0.3)] bg-[rgba(206,61,31,0.05)] p-5 space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-[#FF4444]" />
                <p className="section-label">{isEs ? 'INSTALAR ESTA SKILL' : 'INSTALL THIS SKILL'}</p>
              </div>
              <p className="text-xs text-[var(--text-secondary)] font-light">
                {isEs
                  ? `Esta skill esta disponible en la plataforma pero no esta instalada localmente. Para usarla, crea una copia con skill-creator:`
                  : `This skill is available on the platform but not installed locally. To use it, create a copy with skill-creator:`}
              </p>
              <div className="space-y-2">
                <p className="text-micro text-[var(--text-secondary)]">{isEs ? 'PASOS:' : 'STEPS:'}</p>
                {[
                  isEs ? '1. Ejecuta: /use skill skill-creator' : '1. Run: /use skill skill-creator',
                  isEs ? `2. Pidele que inicialice la skill: "${skill.name}"` : `2. Ask it to initialize the skill: "${skill.name}"`,
                  isEs ? '3. Usa este prompt de creacion (copia y pega):' : '3. Use this creation prompt (copy and paste):',
                ].map((step, i) => (
                  <p key={i} className="text-xs text-[var(--text-primary)] font-light">{step}</p>
                ))}
              </div>
              <div className="relative">
                <button
                  onClick={() => copy(isEs
                    ? `Usa la skill skill-creator para crear una nueva skill llamada "${skill.name}" con estas instrucciones exactas:\n\n${description}\n\nLa skill debe activarse automaticamente cuando detecte el contexto adecuado. Guardala como archivo .skill listo para usar.`
                    : `Use the skill-creator skill to create a new skill called "${skill.name}" with these exact instructions:\n\n${description}\n\nThe skill should auto-activate when the right context is detected. Save it as a .skill file ready to use.`, 'builtin-install')}
                  className="absolute top-2 right-2 flex items-center gap-1 font-mono-rr text-[0.5rem] text-[var(--text-muted)] hover:text-[#FF4444] bg-[#0F0F0F] px-1.5 py-0.5"
                >
                  {copied === 'builtin-install' ? <><Check className="w-2.5 h-2.5" /> COPIED</> : <><Copy className="w-2.5 h-2.5" /> COPY</>}
                </button>
                <div className="bg-[#0F0F0F] border border-[var(--border-primary)] p-4 font-mono-rr text-xs text-[var(--white)] leading-relaxed whitespace-pre-line">
                  {isEs
                    ? `Usa la skill skill-creator para crear una nueva skill llamada "${skill.name}" con estas instrucciones exactas:\n\n${description}\n\nLa skill debe activarse automaticamente cuando detecte el contexto adecuado. Guardala como archivo .skill listo para usar.`
                    : `Use the skill-creator skill to create a new skill called "${skill.name}" with these exact instructions:\n\n${description}\n\nThe skill should auto-activate when the right context is detected. Save it as a .skill file ready to use.`}
                </div>
              </div>
              <div className="border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3">
                <p className="text-xs text-[var(--text-secondary)] font-light">
                  <strong className="text-[var(--text-primary)]">{isEs ? 'Para que sirve: ' : 'What it does: '}</strong>
                  {description}
                </p>
              </div>
            </div>
          )}

          {/* MARKDOWN DOWNLOAD */}
          <div className="border border-[var(--border-primary)] bg-[var(--bg-card)] p-5 space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="w-4 h-4 text-[#FF4444]" />
              <p className="section-label">{isEs ? 'DOCUMENTACION COMPLETA' : 'FULL DOCUMENTATION'}</p>
            </div>
            <p className="text-xs text-[var(--text-secondary)] font-light">
              {isEs
                ? 'Descarga el archivo Markdown con la explicacion completa (para que sirve, flujo de uso, resultado esperado) y las instrucciones de descarga para Kimi y OpenCode.'
                : 'Download the Markdown file with full explanation (what it is, usage flow, expected result) and download instructions for Kimi and OpenCode.'}
            </p>
            <div className="flex flex-wrap gap-3">
              {/* Download unified MD */}
              <a
                href={`/skills-docs/${skill.id}.md`}
                download={`${skill.name}.md`}
                className="flex items-center gap-2 px-4 py-2.5 border border-[#FF4444] bg-[var(--coral-10)] hover:bg-[rgba(206,61,31,0.15)] transition-all"
              >
                <FileDown className="w-4 h-4 text-[#FF4444]" />
                <span className="font-mono-rr text-[0.6rem] tracking-wider text-[#FF4444]">
                  {isEs ? 'DESCARGAR DOCUMENTACION (.md)' : 'DOWNLOAD DOCUMENTATION (.md)'}
                </span>
              </a>
            </div>
            {/* Copy quick prompt */}
            <div className="border border-[var(--border-primary)] bg-[var(--bg-primary)] p-3">
              <div className="flex items-center justify-between mb-2">
                <p className="text-micro text-[var(--text-secondary)] flex items-center gap-1.5">
                  <Copy className="w-3 h-3" />
                  {isEs ? 'COPIAR PROMPT RAPIDO' : 'COPY QUICK PROMPT'}
                </p>
                <button
                  onClick={() => copy(isEs
                    ? `/use skill ${skill.name}\n\n# O mencionala en tu prompt describiendo lo que necesitas`
                    : `/use skill ${skill.name}\n\n# Or mention it in your prompt describing what you need`, 'quick-prompt')}
                  className="flex items-center gap-1 font-mono-rr text-[0.5rem] text-[var(--text-muted)] hover:text-[#FF4444]"
                >
                  {copied === 'quick-prompt' ? <><Check className="w-2.5 h-2.5" /> COPIED</> : <><Copy className="w-2.5 h-2.5" /> COPY</>}
                </button>
              </div>
              <code className="font-mono-rr text-xs text-[#FF4444]">/use skill {skill.name}</code>
            </div>
          </div>

          {/* Activation */}
          <div className="border border-[var(--border-primary)] bg-[var(--bg-card)] p-4">
            <div className="flex items-center gap-2 mb-2">
              <Terminal className="w-4 h-4 text-[#FF4444]" />
              <p className="section-label">{t('skillDetail.activation')}</p>
            </div>
            <p className="text-xs text-[var(--text-secondary)] font-light">{t('skillDetail.activationDesc')}</p>
            <div className="mt-3 p-3 bg-[#0F0F0F] border border-[var(--border-primary)]">
              <code className="font-mono-rr text-xs text-[#FF4444]">/use skill {skill.name}</code>
              <span className="text-[var(--text-muted)] mx-2">{isEs ? 'o' : 'or'}</span>
              <code className="font-mono-rr text-xs text-[#FF4444]">{isEs ? `Menciona "${skill.name}" en tu prompt` : `Mention "${skill.name}" in your prompt`}</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
