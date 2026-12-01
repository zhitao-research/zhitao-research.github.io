import test from 'node:test';
import assert from 'node:assert/strict';
import { bestQuartile, publicationStats } from './publication-stats.mjs';

test('Q1 uses the highest category in the latest recorded year', () => {
  assert.equal(bestQuartile({ quartiles: [
    { year: 2024, quartile: 'Q1' }, { year: 2025, quartile: 'Q3' }, { year: 2025, quartile: 'Q2' }
  ] }).quartile, 'Q2');
  assert.equal(bestQuartile({}), null);
});

test('subset counts exclude collaborators and do not equate CSSCI with Peking University core', () => {
  const journals = {
    A: { language: 'en', quartiles: [{ year: 2025, quartile: 'Q1' }, { year: 2025, quartile: 'Q1' }] },
    B: { language: 'zh', indexes: [{ name: 'CSSCI', edition: '2025–2026', source: 'test' }] },
    C: { language: 'zh', indexes: [{ name: '北大中文核心', edition: '2023', source: 'test' }] }
  };
  assert.deepEqual(publicationStats([
    { journal: 'A', role: 'lead', authors: 'Liu, Z.#' },
    { journal: 'A', role: 'collaborator' },
    { journal: 'B', role: 'lead' }, { journal: 'C', role: 'lead' }
  ], journals), { total: 4, lead: 3, q1: 1, chineseCore: 1 });
});
