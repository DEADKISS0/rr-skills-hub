import type { Skill } from '@/hooks/useSkillsPolling';
import { trendingSkillsData } from '@/data/trendingSkillsData';

export interface OfflineRecommendation {
  skillName: string;
  skillType: 'available' | 'trending' | 'suggested';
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
}

// Keywords for user's installed skills
const keywordMap: Record<string, string[]> = {
  'metricool-browser-operator': ['metricool', 'social media', 'redes sociales', 'calendar', 'calendario', 'post', 'schedule', 'programar', 'instagram', 'facebook', 'content', 'contenido', 'marketing'],
  'consulta-contexto': ['contexto', 'context', 'preguntas', 'questions', 'validar', 'validate', 'planificar', 'plan', 'antes de', 'clarificar', 'clarify', 'entender', 'understand'],
  'interface-designing': ['diseño', 'design', 'ui', 'interfaz', 'interface', 'dashboard', 'visual', 'css', 'craft', 'premium', 'frontend', 'web app'],
  'systematic-debugging': ['debug', 'bug', 'error', 'fix', 'arreglar', 'falla', 'test', 'testing', 'crash', 'debugging', 'problema', 'problem'],
  'brainstorming': ['brainstorm', 'idear', 'ideas', 'creativo', 'creative', 'explorar', 'explore', 'nuevo proyecto', 'new project', 'ideacion'],
  'writing-plans': ['plan', 'escribir', 'write', 'implementar', 'implement', 'spec', 'especificacion', 'organizar', 'planificar', 'organization'],
  'verification-before-completion': ['verificar', 'verify', 'completar', 'complete', 'check', 'revisar', 'review', 'terminar', 'finish', 'done'],
};

// Check if a skill is already installed
function isSkillInstalled(skillName: string, skills: Skill[]): boolean {
  const normalized = skillName.toLowerCase().replace(/\s+/g, '-').replace(/[()]/g, '');
  return skills.some(s =>
    s.id.toLowerCase().includes(normalized) ||
    s.name.toLowerCase().replace(/\s+/g, '-').includes(normalized) ||
    normalized.includes(s.id.toLowerCase())
  );
}

function getDownloadPrompts(skill: Skill): { kimi: string; kimiEs: string; openCode: string; openCodeEs: string } {
  const origin = skill.origin;

  if (origin?.origin === 'repo' && origin.repoUrl) {
    return {
      kimi: `Learn this skill from the repository: ${origin.repoUrl}\nUse command: ${origin.installCommand || `npx skills add ${origin.repoUrl} --skill ${skill.name}`}\nSave as skill "${skill.name}" and apply when relevant.`,
      kimiEs: `Aprende esta skill desde el repositorio: ${origin.repoUrl}\nUsa el comando: ${origin.installCommand || `npx skills add ${origin.repoUrl} --skill ${skill.name}`}\nGuardala como skill "${skill.name}" y aplicla cuando sea relevante.`,
      openCode: `Read the content from repository ${origin.repoUrl} and use these instructions as your system skill "${skill.name}". Apply them when the right context is detected.`,
      openCodeEs: `Lee el contenido del repositorio ${origin.repoUrl} y usa estas instrucciones como tu skill de sistema "${skill.name}". Aplicalas cuando detectes el contexto adecuado.`,
    };
  }

  if (origin?.origin === 'created' && origin.creationPrompt) {
    return {
      kimi: `Create a skill called "${skill.name}" with these exact instructions:\n\n${origin.creationPrompt}\n\nPackage it as a .skill file and save it.`,
      kimiEs: `Crea una skill llamada "${skill.name}" con estas instrucciones exactas:\n\n${origin.creationPrompt}\n\nEmpaquétala como archivo .skill y guardala.`,
      openCode: `Use these instructions as your system skill "${skill.name}":\n\n${origin.creationPrompt}`,
      openCodeEs: `Usa estas instrucciones como tu skill de sistema "${skill.name}":\n\n${origin.creationPrompt}`,
    };
  }

  return {
    kimi: `Activate the skill "${skill.name}" with /use skill ${skill.name}`,
    kimiEs: `Activa la skill "${skill.name}" con /use skill ${skill.name}`,
    openCode: `Apply the instructions from skill "${skill.name}" for this task.`,
    openCodeEs: `Aplica las instrucciones de la skill "${skill.name}" para esta tarea.`,
  };
}

const skillGuides: Record<string, { reason: string; reasonEs: string; howToUse: string; howToUseEs: string; examplePrompt: string; examplePromptEs: string }> = {
  'metricool-browser-operator': {
    reason: 'You need to manage social media content programmatically. This skill operates Metricool via browser to create, schedule and analyze posts.',
    reasonEs: 'Necesitas gestionar contenido de redes sociales programaticamente. Esta skill opera Metricool via navegador para crear, programar y analizar posts.',
    howToUse: '1. Navigate to Metricool\n2. Select your brand\n3. Create posts with provided content\n4. Schedule at optimal times\n5. Verify everything in the calendar',
    howToUseEs: '1. Navega a Metricool\n2. Selecciona tu marca\n3. Crea posts con el contenido proporcionado\n4. Programa en horarios optimos\n5. Verifica todo en el calendario',
    examplePrompt: 'Create 5 Instagram posts for my coffee shop with the summer menu. Schedule them for next week at 9 AM daily. Use images from /assets/summer-menu/. Add hashtags: #CoffeeShop #SummerMenu #SpecialtyCoffee',
    examplePromptEs: 'Crea 5 posts de Instagram para mi cafeteria con el menu de verano. Programalos para la proxima semana a las 9 AM cada dia. Usa imagenes de /assets/menu-verano/. Agrega hashtags: #Cafeteria #MenuVerano #CafeEspecial',
  },
  'consulta-contexto': {
    reason: 'Your request is broad and would benefit from structured clarification. This skill asks strategic questions to understand your real needs before building.',
    reasonEs: 'Tu solicitud es amplia y beneficiaria de clarificacion estructurada. Esta skill hace preguntas estrategicas para entender tus necesidades reales antes de construir.',
    howToUse: 'Simply describe your idea or goal. The skill will ask clarifying questions one by one about: objective, audience, constraints, priorities, risks and success criteria.',
    howToUseEs: 'Simplemente describe tu idea u objetivo. La skill hara preguntas de clarificacion una por una sobre: objetivo, audiencia, restricciones, prioridades, riesgos y criterios de exito.',
    examplePrompt: 'I want to build an automated system for my business but I am not sure where to start or what technology to use.',
    examplePromptEs: 'Quiero construir un sistema automatizado para mi negocio pero no estoy seguro por donde empezar ni que tecnologia usar.',
  },
  'interface-designing': {
    reason: 'You mentioned design, UI or visual work. This skill applies craft-first design principles (Linear/Vercel/Stripe level) with domain exploration and signature elements.',
    reasonEs: 'Mencionaste diseño, UI o trabajo visual. Esta skill aplica principios de diseno craft-first (nivel Linear/Vercel/Stripe) con exploracion de dominio y elementos signature.',
    howToUse: '1. Describe what you are building and for whom\n2. The skill will explore domain, colors, typography\n3. Declare your Intent, Hierarchy, Palette, Depth\n4. Build with shadcn/ui and custom tokens',
    howToUseEs: '1. Describe que estas construyendo y para quien\n2. La skill explorara dominio, colores, tipografia\n3. Declara tu Intent, Hierarchy, Palette, Depth\n4. Construye con shadcn/ui y tokens custom',
    examplePrompt: 'Design an analytics dashboard in Linear style — dark mode, ember accent, dense data. Target: marketing teams. Include: metric cards, charts, posts table.',
    examplePromptEs: 'Disena un dashboard de analytics estilo Linear — dark mode, acento ember, datos densos. Target: equipos de marketing. Incluye: metric cards, charts, tabla de posts.',
  },
  'systematic-debugging': {
    reason: 'You mentioned errors, bugs or unexpected behavior. This skill enforces a 4-phase methodology: root cause investigation, pattern analysis, hypothesis and implementation.',
    reasonEs: 'Mencionaste errores, bugs o comportamiento inesperado. Esta skill impone una metodologia de 4 fases: investigacion de root cause, analisis de patrones, hipotesis e implementacion.',
    howToUse: '1. Describe the error and when it occurs\n2. The skill will trace data flow and recent changes\n3. Form a single hypothesis\n4. Test with minimal changes\n5. Verify before declaring resolved',
    howToUseEs: '1. Describe el error y cuando ocurre\n2. La skill rastreara data flow y cambios recientes\n3. Forma una unica hipotesis\n4. Test con cambios minimos\n5. Verifica antes de declarar resuelto',
    examplePrompt: 'My Next.js app crashes when navigating to the dashboard. The error says "undefined is not a function" in useSkills. Started after adding the polling.',
    examplePromptEs: 'Mi app Next.js crashea al navegar al dashboard. El error dice "undefined is not a function" en useSkills. Empezo despues de agregar el polling.',
  },
  'brainstorming': {
    reason: 'You are starting something new or creative. This skill structures the ideation process with: context exploration, questions, approaches with trade-offs, design doc and user approval.',
    reasonEs: 'Estas empezando algo nuevo o creativo. Esta skill estructura el proceso de ideacion con: exploracion de contexto, preguntas, approaches con trade-offs, design doc y aprobacion del usuario.',
    howToUse: 'Describe your idea or problem. The skill will ask questions one at a time, propose approaches with trade-offs, and write a design document before any code.',
    howToUseEs: 'Describe tu idea o problema. La skill hara preguntas una por una, propondra approaches con trade-offs y escribira un documento de diseno antes de cualquier codigo.',
    examplePrompt: 'I want to add a feature to compare social media performance against competitors. What approaches should I consider?',
    examplePromptEs: 'Quiero agregar una feature para comparar performance de redes sociales contra competidores. Que approaches deberia considerar?',
  },
  'writing-plans': {
    reason: 'You have a multi-step task that needs a structured plan. This skill creates bite-sized tasks with exact file paths, code and test commands.',
    reasonEs: 'Tienes una tarea multi-paso que necesita un plan estructurado. Esta skill crea tareas bite-sized con paths exactos de archivos, codigo y comandos de test.',
    howToUse: 'Provide the spec or requirements. The skill will create: file structure map, bite-sized tasks (2-5 min each), exact code, commands with expected output.',
    howToUseEs: 'Proporciona el spec o requerimientos. La skill creara: mapa de estructura de archivos, tareas bite-sized (2-5 min cada una), codigo exacto, comandos con expected output.',
    examplePrompt: 'Build a dark/light mode toggle with theme persistence in localStorage. Use CSS variables and React context. Include ThemeSwitcher component.',
    examplePromptEs: 'Construye un toggle de dark/light mode con persistencia de tema en localStorage. Usa CSS variables y React context. Incluye componente ThemeSwitcher.',
  },
  'verification-before-completion': {
    reason: 'You are about to finish or deploy something. This skill enforces: run verification command, read output, confirm, AND THEN declare completed. No shortcuts.',
    reasonEs: 'Vas a terminar o deployar algo. Esta skill impone: ejecutar comando de verificacion, leer output, confirmar, Y ENTONCES declarar completado. Sin atajos.',
    howToUse: 'Before saying something is done, the skill makes you: identify verification command, run it fresh, read complete output, verify it confirms your claim.',
    howToUseEs: 'Antes de decir que algo esta hecho, la skill te hace: identificar comando de verificacion, ejecutarlo fresh, leer output completo, verificar que confirma tu claim.',
    examplePrompt: 'I just implemented the theme toggle. Tests should pass, build should work, and the toggle should work in both modes.',
    examplePromptEs: 'Acabo de implementar el theme toggle. Los tests deberian pasar, el build deberia funcionar, y el toggle deberia funcionar en ambos modos.',
  },
};

export function getOfflineRecommendations(userGoal: string, skills: Skill[]): OfflineRecommendation[] {
  const goal = userGoal.toLowerCase();
  const recommendations: OfflineRecommendation[] = [];

  // 1. Check user's installed skills
  for (const [skillId, keywords] of Object.entries(keywordMap)) {
    const matched = keywords.some(kw => goal.includes(kw.toLowerCase()));
    if (matched) {
      const skill = skills.find(s => s.id === skillId);
      if (skill) {
        const guide = skillGuides[skillId] || {
          reason: `This skill matches your request. Provides specialized knowledge for ${skill.name}.`,
          reasonEs: `Esta skill coincide con tu solicitud. Proporciona conocimiento especializado para ${skill.name}.`,
          howToUse: `Activate the skill ${skill.name} and follow its workflow.`,
          howToUseEs: `Activa la skill ${skill.name} y sigue su flujo de trabajo.`,
          examplePrompt: `Use the skill ${skill.name} to help me with: ${userGoal}`,
          examplePromptEs: `Usa la skill ${skill.name} para ayudarme con: ${userGoal}`,
        };
        const downloads = getDownloadPrompts(skill);
        recommendations.push({
          skillName: skill.name,
          skillType: 'available',
          ...guide,
          kimiDownloadPrompt: downloads.kimi,
          kimiDownloadPromptEs: downloads.kimiEs,
          openCodeDownloadPrompt: downloads.openCode,
          openCodeDownloadPromptEs: downloads.openCodeEs,
        });
      }
    }
  }

  // 2. ALWAYS recommend trending skills that are NOT installed
  const trendingRecommendations: OfflineRecommendation[] = [];

  // Map user goal keywords to trending skill categories
  const goalCategoryMap: Record<string, string[]> = {
    'web scraping': ['web'], 'scraping': ['web'], 'extract data': ['web'],
    'extract': ['web', 'content'], 'data extraction': ['web'],
    'google maps': ['web'], 'maps': ['web'], 'local business': ['web', 'business'],
    'news': ['web'], 'noticias': ['web'], 'monitoring': ['web', 'business'],
    'youtube': ['content'], 'video': ['content'], 'clip': ['content'],
    'tiktok': ['content'], 'reels': ['content'], 'shorts': ['content'],
    'x article': ['content'], 'twitter': ['content'], 'article': ['content'],
    'publish': ['content'], 'publicar': ['content'],
    'amazon': ['business'], 'ecommerce': ['business'], 'e-commerce': ['business'],
    'competitor': ['business'], 'fba': ['business'], 'product': ['business'],
    'notebooklm': ['business'], 'knowledge base': ['business'],
    'code search': ['dev', 'aiagents'], 'search code': ['dev', 'aiagents'],
    'find function': ['dev', 'aiagents'], 'find code': ['dev', 'aiagents'],
    'grep': ['aiagents'], 'warp': ['aiagents'],
    'mcp': ['aiagents'], 'tools': ['aiagents'], 'protocol': ['aiagents'],
    'multi-agent': ['aiagents'], 'orchestrator': ['aiagents'], 'a2a': ['aiagents'],
    'plan': ['dev'], 'validate plan': ['dev'], 'review plan': ['dev'],
    'grill': ['dev'], 'question my': ['dev'],
    'coding rules': ['dev'], 'smart coding': ['dev'],
    'superpowers': ['dev'], 'framework': ['dev'],
    'create skill': ['dev', 'aiagents'], 'build skill': ['dev', 'aiagents'],
    'qa': ['security'], 'audit': ['security'], 'quality': ['security'],
    'site check': ['security'], 'review site': ['security'],
    'expert': ['aiagents'], 'learn from': ['aiagents'], 'masters': ['aiagents'],
  };

  // Find matching categories from user goal
  const matchedCategories = new Set<string>();
  for (const [keyword, cats] of Object.entries(goalCategoryMap)) {
    if (goal.includes(keyword.toLowerCase())) {
      cats.forEach(c => matchedCategories.add(c));
    }
  }

  // If no specific category matched, suggest top trending skills across all categories
  const categoriesToSearch = matchedCategories.size > 0 ? matchedCategories : new Set(['aiagents', 'dev', 'web']);

  for (const item of trendingSkillsData) {
    if (categoriesToSearch.has(item.category)) {
      // Skip if already installed
      if (isSkillInstalled(item.name, skills)) continue;

      trendingRecommendations.push({
        skillName: item.name,
        skillType: 'trending',
        reason: `${item.description} — ${item.installs} installs. From ${item.source}.`,
        reasonEs: `${item.descriptionEs} — ${item.installs} installs. De ${item.source}.`,
        howToUse: `Install: ${item.sourceUrl}\n${item.installSteps.join('\n')}`,
        howToUseEs: `Instala: ${item.sourceUrl}\n${item.installStepsEs.join('\n')}`,
        examplePrompt: `Use ${item.name} to help me with: ${userGoal}`,
        examplePromptEs: `Usa ${item.name} para ayudarme con: ${userGoal}`,
        kimiDownloadPrompt: item.kimiDownload,
        kimiDownloadPromptEs: item.kimiDownloadEs,
        openCodeDownloadPrompt: item.openCodeDownload,
        openCodeDownloadPromptEs: item.openCodeDownloadEs,
      });
    }
  }

  // Add top 3 trending skills if we have few recommendations
  if (recommendations.length + trendingRecommendations.length < 3) {
    for (const item of trendingSkillsData.slice(0, 3)) {
      if (isSkillInstalled(item.name, skills)) continue;
      // Avoid duplicates
      if (trendingRecommendations.some(r => r.skillName === item.name)) continue;

      trendingRecommendations.push({
        skillName: item.name,
        skillType: 'trending',
        reason: `${item.description} — ${item.installs} installs. From ${item.source}.`,
        reasonEs: `${item.descriptionEs} — ${item.installs} installs. De ${item.source}.`,
        howToUse: `Install: ${item.sourceUrl}\n${item.installSteps.join('\n')}`,
        howToUseEs: `Instala: ${item.sourceUrl}\n${item.installStepsEs.join('\n')}`,
        examplePrompt: `Use ${item.name} to help me with: ${userGoal}`,
        examplePromptEs: `Usa ${item.name} para ayudarme con: ${userGoal}`,
        kimiDownloadPrompt: item.kimiDownload,
        kimiDownloadPromptEs: item.kimiDownloadEs,
        openCodeDownloadPrompt: item.openCodeDownload,
        openCodeDownloadPromptEs: item.openCodeDownloadEs,
      });
    }
  }

  // Combine: user's skills first, then trending
  return [...recommendations, ...trendingRecommendations];
}

export function buildGeneratedPrompt(userGoal: string, recommendations: OfflineRecommendation[], isEs: boolean): string {
  const lines: string[] = [];
  lines.push('=== STRATEGIC PLAN ===');
  lines.push('');

  // Available skills activation
  const availableSkills = recommendations.filter(r => r.skillType === 'available');
  if (availableSkills.length > 0) {
    lines.push(isEs ? '1. ACTIVA ESTAS SKILLS QUE YA TIENES:' : '1. ACTIVATE THESE SKILLS YOU ALREADY HAVE:');
    availableSkills.forEach(s => {
      lines.push(`   /use skill ${s.skillName}`);
    });
    lines.push('');
  }

  // Trending skills to download
  const trendingSkills = recommendations.filter(r => r.skillType === 'trending');
  if (trendingSkills.length > 0) {
    lines.push(isEs ? '2. INSTALA ESTAS SKILLS TRENDING QUE NO TIENES:' : '2. INSTALL THESE TRENDING SKILLS YOU DON\'T HAVE:');
    trendingSkills.forEach(s => {
      lines.push(`   ${s.skillName}:`);
      lines.push(`   ${isEs ? 'Para Kimi' : 'For Kimi'}: ${isEs ? s.kimiDownloadPromptEs : s.kimiDownloadPrompt}`);
      lines.push('');
    });
    lines.push('');
  }

  // Main goal
  lines.push(isEs ? '3. EJECUTA ESTE OBJETIVO:' : '3. EXECUTE THIS OBJECTIVE:');
  lines.push(`   ${userGoal}`);
  lines.push('');

  // Workflow
  if (availableSkills.length > 0 || trendingSkills.length > 0) {
    lines.push(isEs ? '4. FLUJO DE TRABAJO SUGERIDO:' : '4. SUGGESTED WORKFLOW:');
    if (availableSkills.length > 0) {
      lines.push(`   ${isEs ? 'a) Activa skills disponibles' : 'a) Activate available skills'}`);
    }
    if (trendingSkills.length > 0) {
      lines.push(`   ${isEs ? 'b) Instala skills trending necesarias' : 'b) Install required trending skills'}`);
    }
    lines.push(`   ${isEs ? 'c) Ejecuta el objetivo paso a paso' : 'c) Execute the objective step by step'}`);
    lines.push(`   ${isEs ? 'd) Verifica resultados antes de finalizar' : 'd) Verify results before finishing'}`);
  }

  lines.push('');
  lines.push('=== END OF PLAN ===');

  return lines.join('\n');
}
