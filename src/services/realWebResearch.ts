// ═══════════════════════════════════════════════════════════
// REAL WEB RESEARCH ENGINE — WORKS WITHOUT API KEYS
// Uses public APIs that work from any browser without auth:
// - GitHub Search API (public, CORS-enabled)
// - npm Registry API (public, CORS-enabled)
// LLM enrichment is OPTIONAL — if user has a valid API key, it enhances results
// ═══════════════════════════════════════════════════════════

import { callAI, loadAISettings } from './aiService';
import type { TrendingItem } from '@/data/trendingSkillsData';

export interface ResearchResult {
  skills: TrendingItem[];
  sources: {
    github: Array<{ name: string; url: string; description: string; stars: number }>;
    npm: Array<{ name: string; description: string; version: string }>;
  };
  searchTerms: string[];
  timestamp: string;
  usedLLM: boolean;
  llmError?: string;
}

// ── GitHub Search API (public, no auth) ──
async function searchGitHub(query: string): Promise<ResearchResult['sources']['github']> {
  const results: ResearchResult['sources']['github'] = [];
  const seen = new Set<string>();

  const searches = [
    `${query}`,
    `${query} tool`,
    `${query} mcp`,
  ];

  for (const sq of searches) {
    try {
      const resp = await fetch(
        `https://api.github.com/search/repositories?q=${encodeURIComponent(sq)}&sort=stars&order=desc&per_page=5`,
        { headers: { 'Accept': 'application/vnd.github.v3+json' } }
      );
      if (!resp.ok) continue;
      const data = await resp.json();
      if (data.items) {
        for (const item of data.items) {
          if (!item?.html_url || seen.has(item.html_url)) continue;
          seen.add(item.html_url);
          results.push({
            name: item.name,
            url: item.html_url,
            description: item.description || `Repository: ${item.name}`,
            stars: item.stargazers_count || 0,
          });
        }
      }
    } catch { /* skip */ }
    await new Promise(r => setTimeout(r, 300));
  }
  return results.slice(0, 8);
}

// ── npm Registry API (public, no auth) ──
async function searchNPM(query: string): Promise<ResearchResult['sources']['npm']> {
  try {
    const resp = await fetch(
      `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(query)}&size=6`
    );
    if (!resp.ok) return [];
    const data = await resp.json();
    return (data.objects || [])
      .filter((o: any) => o?.package?.name)
      .map((o: any) => ({
        name: o.package.name,
        description: o.package.description || `npm: ${o.package.name}`,
        version: o.package.version || 'latest',
      }))
      .slice(0, 6);
  } catch { return []; }
}

// ── Convert real API results directly to skills (NO LLM needed) ──
function resultsToSkills(
  github: ResearchResult['sources']['github'],
  npm: ResearchResult['sources']['npm'],
  query: string,
  _isEs: boolean,
): TrendingItem[] {
  const skills: TrendingItem[] = [];

  // GitHub repos → skills
  for (const repo of github) {
    const isPopular = repo.stars > 100;
    skills.push({
      name: repo.name,
      nameEs: repo.name,
      description: `${repo.description}. Real GitHub repository with ${repo.stars} stars. Found by searching "${query}" on GitHub.`,
      descriptionEs: `${repo.description}. Repositorio real en GitHub con ${repo.stars} estrellas. Encontrado buscando "${query}" en GitHub.`,
      category: 'dev',
      source: 'GitHub',
      sourceUrl: repo.url,
      sourceType: 'github',
      installs: `${repo.stars}★`,
      trend: isPopular ? 'hot' : repo.stars > 20 ? 'up' : 'new',
      kimiDownload: `Install from GitHub:\n${repo.url}\n\nFollow the README.md in the repository.`,
      kimiDownloadEs: `Instala desde GitHub:\n${repo.url}\n\nSigue el README.md del repositorio.`,
      openCodeDownload: `Clone and install:\ngit clone ${repo.url}.git\ncd ${repo.name}\n# Follow README.md for setup`,
      openCodeDownloadEs: `Clona e instala:\ngit clone ${repo.url}.git\ncd ${repo.name}\n# Sigue README.md para configurar`,
      installSteps: [`Clone: git clone ${repo.url}.git`, 'Follow README.md setup', 'Add to your AI assistant config'],
      installStepsEs: [`Clona: git clone ${repo.url}.git`, 'Sigue README.md', 'Agrega a tu asistente IA'],
    });
  }

  // npm packages → skills
  for (const pkg of npm) {
    skills.push({
      name: pkg.name,
      nameEs: pkg.name,
      description: `${pkg.description}. npm package for ${query} integration.`,
      descriptionEs: `${pkg.description}. Paquete npm para integracion con ${query}.`,
      category: 'dev',
      source: 'npm',
      sourceUrl: `https://www.npmjs.com/package/${pkg.name}`,
      sourceType: 'community',
      installs: `npm v${pkg.version}`,
      trend: 'new',
      kimiDownload: `Install via npm:\nnpm install ${pkg.name}\n\n# Check docs at https://www.npmjs.com/package/${pkg.name}`,
      kimiDownloadEs: `Instala via npm:\nnpm install ${pkg.name}\n\n# Revisa docs en https://www.npmjs.com/package/${pkg.name}`,
      openCodeDownload: `Install:\nnpm install ${pkg.name}\n# Read docs at https://www.npmjs.com/package/${pkg.name}`,
      openCodeDownloadEs: `Instala:\nnpm install ${pkg.name}\n# Lee docs en https://www.npmjs.com/package/${pkg.name}`,
      installSteps: [`Install: npm install ${pkg.name}`, 'Read package docs', 'Configure for your AI assistant'],
      installStepsEs: [`Instala: npm install ${pkg.name}`, 'Lee la documentacion', 'Configura tu asistente IA'],
    });
  }

  return skills;
}

// ── Try to enrich with LLM (optional) ──
async function tryEnrichWithLLM(
  baseSkills: TrendingItem[],
  query: string,
  isEs: boolean,
): Promise<{ skills: TrendingItem[]; usedLLM: boolean; error?: string }> {
  const settings = loadAISettings();
  if (!settings.apiKey) {
    return { skills: baseSkills, usedLLM: false };
  }

  try {
    const aiSettings = loadAISettings();
    const context = baseSkills.map(s => `- ${s.name}: ${s.description.slice(0, 100)} (${s.sourceUrl})`).join('\n');

    const prompt = isEs
      ? `Basado en estos repos/paquetes reales encontrados para "${query}":\n${context}\n\nGenera una lista enriquecida de skills. Responde SOLO con JSON: {"skills": [{"name", "nameEs", "description", "descriptionEs", "category", "source", "sourceUrl", "installs", "trend", "kimiDownload", "kimiDownloadEs", "openCodeDownload", "openCodeDownloadEs", "installSteps", "installStepsEs"}]}`
      : `Based on these real repos/packages found for "${query}":\n${context}\n\nGenerate an enriched skills list. Respond ONLY with JSON: {"skills": [{"name", "nameEs", "description", "descriptionEs", "category", "source", "sourceUrl", "installs", "trend", "kimiDownload", "kimiDownloadEs", "openCodeDownload", "openCodeDownloadEs", "installSteps", "installStepsEs"}]}`;

    const response = await callAI(prompt, aiSettings);
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed.skills && parsed.skills.length > 0) {
        return { skills: parsed.skills, usedLLM: true };
      }
    }
    return { skills: baseSkills, usedLLM: false, error: 'LLM returned invalid format' };
  } catch (err: any) {
    return { skills: baseSkills, usedLLM: false, error: err.message };
  }
}

// ═══════════════════════════════════════════
// PUBLIC API
// ═══════════════════════════════════════════

export async function researchSkillsByKeyword(
  keyword: string,
  isEs: boolean,
  onStatusUpdate?: (status: string) => void,
): Promise<ResearchResult> {
  const update = (msg: string) => onStatusUpdate?.(msg);

  update(isEs ? `Buscando "${keyword}" en GitHub...` : `Searching "${keyword}" on GitHub...`);
  const githubResults = await searchGitHub(keyword);
  update(isEs ? `GitHub: ${githubResults.length} repos` : `GitHub: ${githubResults.length} repos`);

  update(isEs ? `Buscando "${keyword}" en npm...` : `Searching "${keyword}" on npm...`);
  const npmResults = await searchNPM(keyword);
  update(isEs ? `npm: ${npmResults.length} paquetes` : `npm: ${npmResults.length} packages`);

  update(isEs ? 'Procesando resultados...' : 'Processing results...');

  // Step 1: Convert API results directly to skills (always works)
  const baseSkills = resultsToSkills(githubResults, npmResults, keyword, isEs);

  // Step 2: Try to enrich with LLM (optional)
  const enriched = await tryEnrichWithLLM(baseSkills, keyword, isEs);

  if (enriched.usedLLM) {
    update(isEs ? `${enriched.skills.length} skills (con LLM)` : `${enriched.skills.length} skills (with LLM)`);
  } else {
    update(isEs ? `${enriched.skills.length} skills desde GitHub + npm` : `${enriched.skills.length} skills from GitHub + npm`);
  }

  return {
    skills: enriched.skills,
    sources: { github: githubResults, npm: npmResults },
    searchTerms: [keyword],
    timestamp: new Date().toISOString(),
    usedLLM: enriched.usedLLM,
    llmError: enriched.error,
  };
}

export async function researchTrendingSkills(
  isEs: boolean,
  onStatusUpdate?: (status: string) => void,
): Promise<ResearchResult> {
  return researchSkillsByKeyword('ai skill', isEs, onStatusUpdate);
}
