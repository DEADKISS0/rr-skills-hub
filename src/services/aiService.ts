import { trendingSkillsData } from '@/data/trendingSkillsData';

export type AIProvider = 'openai' | 'anthropic' | 'kimi' | 'custom';

export interface AISettings {
  apiKey: string;
  provider: AIProvider;
  endpoint?: string;
}

export interface AIRecommendation {
  skillName: string;
  skillType: 'available' | 'trending' | 'suggested';
  reason: string;
  howToUse: string;
  examplePrompt: string;
  kimiDownloadPrompt?: string;
  openCodeDownloadPrompt?: string;
}

const DEFAULT_ENDPOINT = 'https://api.openai.com/v1/chat/completions';
const DEFAULT_MODEL = import.meta.env.VITE_OPENAI_MODEL || 'gpt-4o-mini';
const USER_KEY_STORAGE = 'rr-skills-user-key';

function envApiKey(): string {
  return (import.meta.env.VITE_OPENAI_API_KEY || '').trim();
}

/** Load settings: user key first, then optional Vercel env key */
export function loadAISettings(): AISettings {
  try {
    const userStored = localStorage.getItem(USER_KEY_STORAGE);
    if (userStored) {
      const userKey = JSON.parse(userStored);
      if (userKey?.apiKey?.trim().length > 20) {
        return { apiKey: userKey.apiKey.trim(), provider: 'openai' };
      }
    }
  } catch {
    /* ignore */
  }

  const fromEnv = envApiKey();
  if (fromEnv.length > 20) {
    return { apiKey: fromEnv, provider: 'openai' };
  }

  return { apiKey: '', provider: 'openai' };
}

function resolveSettings(settings?: AISettings): AISettings {
  const loaded = loadAISettings();
  if (settings?.apiKey?.trim()) return settings;
  return loaded;
}

function authHeaders(apiKey: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
  };
}

/** Test the API connection */
export async function testAPIKey(settings?: AISettings): Promise<{ ok: boolean; error?: string; model?: string }> {
  const resolved = resolveSettings(settings);
  if (!resolved.apiKey) {
    return { ok: false, error: 'NO_API_KEY: Configura tu API key en ajustes o VITE_OPENAI_API_KEY en Vercel.' };
  }

  try {
    const response = await fetch(DEFAULT_ENDPOINT, {
      method: 'POST',
      headers: authHeaders(resolved.apiKey),
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        messages: [{ role: 'user', content: 'Say "OK" only' }],
        max_tokens: 5,
      }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      return { ok: false, error: err.error?.message || `${response.status} ${response.statusText}` };
    }
    return { ok: true, model: DEFAULT_MODEL };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Network error';
    return { ok: false, error: message };
  }
}

/** Save user-provided custom keys only */
export function saveAISettings(settings: AISettings): void {
  const fromEnv = envApiKey();
  const isEnvKey = settings.apiKey === fromEnv;
  if (!isEnvKey && settings.apiKey?.trim().length > 20) {
    localStorage.setItem(USER_KEY_STORAGE, JSON.stringify({ apiKey: settings.apiKey.trim() }));
  } else {
    localStorage.removeItem(USER_KEY_STORAGE);
  }
}

/** Main API Call */
export async function callAI(prompt: string, settings?: AISettings): Promise<string> {
  const resolved = resolveSettings(settings);
  if (!resolved.apiKey) {
    throw new Error('NO_API_KEY: Agrega tu OpenAI API key en Ajustes del asistente.');
  }

  try {
    const response = await fetch(DEFAULT_ENDPOINT, {
      method: 'POST',
      headers: authHeaders(resolved.apiKey),
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.8,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.error?.message || errorData.message || JSON.stringify(errorData);
      } catch {
        errorMessage = `${response.status} ${response.statusText}`;
      }

      if (response.status === 401) {
        throw new Error(`AUTH_FAILED: API key invalid. Error: ${errorMessage}`);
      }
      if (response.status === 429) {
        throw new Error('RATE_LIMIT: Too many requests. Please wait and try again.');
      }
      if (response.status === 0) {
        throw new Error('CORS_BLOCKED: API blocked by browser security.');
      }

      throw new Error(`API_ERROR: ${errorMessage}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '';

    if (!content.trim()) {
      throw new Error('EMPTY_RESPONSE: The API returned an empty response.');
    }

    return content;
  } catch (err: unknown) {
    if (err instanceof Error) {
      if (
        err.message.startsWith('AUTH_FAILED') ||
        err.message.startsWith('RATE_LIMIT') ||
        err.message.startsWith('CORS_BLOCKED') ||
        err.message.startsWith('API_ERROR') ||
        err.message.startsWith('EMPTY_RESPONSE') ||
        err.message.startsWith('NO_API_KEY')
      ) {
        throw err;
      }
      throw new Error(`NETWORK_ERROR: ${err.message}`);
    }
    throw new Error('NETWORK_ERROR: Could not connect to AI service.');
  }
}

export function buildPrompt(userGoal: string, availableSkills: Array<{name: string; description: string; type: string; origin?: {origin: string; repoUrl?: string}}>, isSpanish: boolean = true): string {
  const skillsList = availableSkills.map(s => {
    let line = `- ${s.name} (${s.type}): ${s.description}`;
    if (s.origin?.origin === 'repo' && s.origin.repoUrl) {
      line += ` [Repo: ${s.origin.repoUrl}]`;
    }
    return line;
  }).join('\n');

  const trendingSection = trendingSkillsData.map(t => {
    return `- ${isSpanish ? t.nameEs : t.name} (${t.category}): ${isSpanish ? t.descriptionEs : t.description}\n  Installs: ${t.installs} | Source: ${t.source} | ${t.sourceUrl}`;
  }).join('\n');

  const promptGenGuide = isSpanish
    ? `El prompt generado DEBE ser extremadamente detallado y profesional. Debe incluir:
1. ANALISIS DEL PROBLEMA: Explica el contexto, la necesidad del usuario y por que esta solucion es la mejor
2. REQUISITOS FUNCIONALES: Lista minimo 8-12 funcionalidades especificas que el resultado debe cumplir (usa formato de checklist)
3. REQUISITOS TECNICOS: Stack tecnologico recomendado, arquitectura, patrones de diseno, consideraciones de rendimiento
4. CRITERIOS DE CALIDAD: Definicion de "done" — que debe cumplirse para considerar el trabajo terminado
5. FLUJO DE TRABAJO PASO A PASO: Fases del proyecto con tareas concretas y estimaciones de tiempo
6. ACTIVACION DE SKILLS: Lista exacta de que skills usar con /use skill nombre
7. DESCARGA DE SKILLS FALTANTES: Comandos exactos para Kimi y OpenCode para cada skill que falte
8. EJEMPLOS DE OUTPUT: Muestra ejemplos concretos de como deberia verse el resultado final
9. MEJORES PRACTICAS: Principios de diseno, patrones, anti-patrones a evitar
10. RECURSOS ADICIONALES: Documentacion, tutoriales, referencias utiles`
    : `The generated prompt MUST be extremely detailed and professional. It must include:
1. PROBLEM ANALYSIS: Explain the context, the user's need and why this solution is the best
2. FUNCTIONAL REQUIREMENTS: List at least 8-12 specific functionalities the result must fulfill (use checklist format)
3. TECHNICAL REQUIREMENTS: Recommended tech stack, architecture, design patterns, performance considerations
4. QUALITY CRITERIA: Definition of "done" — what must be met to consider the work finished
5. STEP-BY-STEP WORKFLOW: Project phases with concrete tasks and time estimates
6. SKILL ACTIVATION: Exact list of which skills to use with /use skill name
7. DOWNLOAD MISSING SKILLS: Exact commands for Kimi and OpenCode for each missing skill
8. OUTPUT EXAMPLES: Show concrete examples of what the final result should look like
9. BEST PRACTICES: Design principles, patterns, anti-patterns to avoid
10. ADDITIONAL RESOURCES: Documentation, tutorials, useful references`;

  return `You are an ELITE AI Skills Architect working for RR ALIADOS S.A.S — a premium AI agency. Your job is to analyze the user's objective and deliver a COMPLETE, PROFESSIONAL strategic plan with an EXTREMELY DETAILED prompt.

=== USER CONTEXT ===
Goal: "${userGoal}"

=== SKILLS ALREADY INSTALLED ===
${skillsList}

=== TRENDING SKILLS IN THE MARKET (user does NOT have these) ===
${trendingSection}

=== GUIDE FOR THE GENERATED PROMPT ===
${promptGenGuide}

=== PLATFORMS ===
- **Kimi** (kimi.com): Activate with "/use skill [name]", create with "Create a skill called [name] that..."
- **OpenCode** (opencode.ai): Use as system instructions in .opencode/rules

=== CRITICAL RULES ===
1. The generatedPrompt field MUST be at least 2000 characters long — be EXTREMELY detailed
2. Respond in ${isSpanish ? 'ESPAÑOL' : 'ENGLISH'} ONLY
3. Include concrete examples, not generic advice
4. For each recommended skill, explain EXACTLY how it helps achieve the objective
5. The prompt should be ready to copy-paste and execute immediately

=== RESPONSE FORMAT (STRICT JSON) ===
{
  "summary": "Detailed strategic analysis (minimum 300 characters)",
  "generatedPrompt": "EXTREMELY DETAILED COMPLETE PROMPT (minimum 2000 characters). This is the main deliverable — be exhaustive, specific, and professional. Include all 10 sections from the guide above.",
  "recommendations": [
    {
      "skillName": "exact-name",
      "skillType": "available|trending|suggested",
      "reason": "Why this skill is relevant (detailed, 100+ characters)",
      "reasonEs": "Por que es relevante (detallado, 100+ caracteres)",
      "howToUse": "Concrete steps to use it",
      "howToUseEs": "Pasos concretos para usarla",
      "examplePrompt": "Practical example of using this skill",
      "examplePromptEs": "Ejemplo practico de uso",
      "kimiDownloadPrompt": "Exact Kimi command to get/install this skill",
      "kimiDownloadPromptEs": "Comando exacto para Kimi",
      "openCodeDownloadPrompt": "Exact OpenCode instructions",
      "openCodeDownloadPromptEs": "Instrucciones exactas para OpenCode"
    }
  ],
  "suggestedWorkflow": ["Step 1: ...", "Step 2: ...", "Step 3: ..."],
  "suggestedWorkflowEs": ["Paso 1: ...", "Paso 2: ...", "Paso 3: ..."]
}`;
}
