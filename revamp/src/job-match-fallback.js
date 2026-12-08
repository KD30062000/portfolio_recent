import evidence from '../backend/knowledge/portfolio.json';

const skills = [
  ['React', 'React.js', 'ReactJS'],
  ['Django', 'Django REST Framework', 'DRF'],
  ['Python'],
  ['TypeScript'],
  ['Next.js', 'NextJS'],
  ['TanStack Table'],
  ['REST APIs', 'REST API'],
  ['Playwright'],
  ['Docker'],
  ['Kubernetes', 'K8s'],
  ['PostgreSQL', 'Postgres'],
  ['AWS'],
  ['Tesseract'],
  ['OCR'],
  ['SAP'],
  ['Power Automate'],
];

function hasSkill(text, aliases) {
  return aliases.some(alias => {
    const literal = alias.replaceAll('.', '[.]');
    return new RegExp(`(?:^|[^a-z0-9])${literal}(?:[^a-z0-9]|$)`, 'i').test(text);
  });
}

export function compareSavedSkills(description) {
  const rows = skills.filter(aliases => hasSkill(description, aliases)).map((aliases, id) => {
    const [skill] = aliases;
    const sources = evidence.filter(item => hasSkill(`${item.title} ${item.excerpt}`, aliases)).slice(0, 2);
    return {
      id,
      requirement: skill,
      status: sources.length ? 'direct_match' : 'not_documented',
      reason: sources.length
        ? `${skill} appears in the saved portfolio evidence.`
        : `The saved portfolio evidence doesn’t mention ${skill}.`,
      sources,
    };
  });

  return { status: rows.length ? 'keyword_check' : 'unavailable', rows };
}
