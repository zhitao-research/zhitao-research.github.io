export function bestQuartile(journal) {
  const records = journal.quartiles || [];
  if (!records.length) return null;
  const year = Math.max(...records.map(q => Number(q.year)));
  return records.filter(q => Number(q.year) === year)
    .reduce((a, b) => Number(a.quartile.slice(1)) <= Number(b.quartile.slice(1)) ? a : b);
}

export function publicationStats(papers, journals) {
  const lead = papers.filter(p => p.role === 'lead');
  return {
    total: papers.length,
    lead: lead.length,
    q1: lead.filter(p => bestQuartile(journals[p.journal])?.quartile === 'Q1').length,
    chineseCore: lead.filter(p => journals[p.journal].language === 'zh' &&
      journals[p.journal].indexes?.some(i => i.name === '北大中文核心' && i.edition && i.source)).length
  };
}
