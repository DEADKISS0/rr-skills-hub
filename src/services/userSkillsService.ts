// User Skills Service
// Tracks skills the user has confirmed as "installed"
// These persist across sessions and get added to the personal catalog

const STORAGE_KEY = 'rr-skills-user-confirmed';

export interface UserConfirmedSkill {
  name: string;
  category: string;
  description: string;
  descriptionEs: string;
  confirmedAt: string;
  source: 'assistant-recommendation' | 'manual' | 'trending';
}

export function getUserConfirmedSkills(): UserConfirmedSkill[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return [];
}

export function saveUserConfirmedSkills(skills: UserConfirmedSkill[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(skills));
}

export function isSkillConfirmed(name: string): boolean {
  return getUserConfirmedSkills().some(s => s.name === name);
}

export function confirmSkill(skill: {
  name: string;
  category: string;
  description: string;
  descriptionEs: string;
}, source: UserConfirmedSkill['source'] = 'assistant-recommendation'): void {
  const skills = getUserConfirmedSkills();
  if (skills.some(s => s.name === skill.name)) return; // already confirmed

  skills.unshift({
    ...skill,
    confirmedAt: new Date().toISOString(),
    source,
  });
  saveUserConfirmedSkills(skills);
}

export function unconfirmSkill(name: string): void {
  const skills = getUserConfirmedSkills().filter(s => s.name !== name);
  saveUserConfirmedSkills(skills);
}

export function toggleConfirmedSkill(skill: {
  name: string;
  category: string;
  description: string;
  descriptionEs: string;
}, source?: UserConfirmedSkill['source']): boolean {
  if (isSkillConfirmed(skill.name)) {
    unconfirmSkill(skill.name);
    return false;
  } else {
    confirmSkill(skill, source);
    return true;
  }
}

export function getConfirmedCount(): number {
  return getUserConfirmedSkills().length;
}

export function exportConfirmedSkillsAsMD(isEs: boolean): string {
  const skills = getUserConfirmedSkills();
  const dateStr = new Date().toLocaleDateString(isEs ? 'es-CO' : 'en-US');

  let md = `# ${isEs ? 'Mis Skills Confirmadas' : 'My Confirmed Skills'}

**${isEs ? 'Fecha' : 'Date'}:** ${dateStr}
**${isEs ? 'Total' : 'Total'}:** ${skills.length}

---

`;

  for (const skill of skills) {
    md += `## ${skill.name}

**${isEs ? 'Categoria' : 'Category'}:** ${skill.category}
**${isEs ? 'Confirmada el' : 'Confirmed on'}:** ${new Date(skill.confirmedAt).toLocaleDateString(isEs ? 'es-CO' : 'en-US')}

${isEs ? skill.descriptionEs : skill.description}

---

`;
  }

  return md;
}
