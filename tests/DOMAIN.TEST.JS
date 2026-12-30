import test from 'node:test';
import assert from 'node:assert/strict';
import {
  freshData,
  normalizeData,
  mergeData,
  shuffled,
  prepareAssessment,
  scoreAssessment,
  improvementReward,
  hasPassedCategory,
} from '../src/domain.js';

const questions = [
  ['Systems', 'Question 1?', ['A', 'B', 'C'], 1, 'Explanation 1'],
  ['Weather', 'Question 2?', ['A', 'B'], 0, 'Explanation 2'],
  ['Navigation', 'Question 3?', ['A', 'B'], 1, 'Explanation 3'],
];

test('fresh profile has expected empty collections and initial wallet', () => {
  const data = freshData();
  assert.equal(data.xp, 0);
  assert.equal(data.balance, 1000);
  assert.deepEqual(data.flights, []);
  assert.deepEqual(data.claimedBonuses, []);
});

test('assessment scoring compares answer index with correct-answer index', () => {
  assert.equal(scoreAssessment(questions, { 0: 1, 1: 0, 2: 0 }), 2);
  assert.equal(scoreAssessment(questions, {}), 0);
  assert.equal(scoreAssessment([], {}), 0);
});

test("assessment randomization preserves each question correct answer after shuffling options", () => {
  const prepared = prepareAssessment(questions, 3, () => 0.37);
  assert.equal(prepared.length, 3);
  for (const question of prepared) {
    const original = questions.find((item) => item[1] === question[1]);
    const correctText = original[2][original[3]];
    assert.equal(question[2][question[3]], correctText);
    assert.equal(question[2].length, original[2].length);
  }
  assert.deepEqual(questions[0][2], ['A', 'B', 'C']);
});

test('malformed question rows cannot accidentally score as correct', () => {
  assert.equal(scoreAssessment([['Systems', 'Bad row', ['A'], 4, 'x']], { 0: 4 }), 0);
});

test('repeat assessments only reward improvement over the best previous score', () => {
  const attempts = [{ category: 'Weather', score: 6, total: 10 }];
  assert.equal(improvementReward(attempts, 'Weather', 6, 10), 0);
  assert.equal(improvementReward(attempts, 'Weather', 8, 10), 20);
  assert.equal(improvementReward(attempts, 'Systems', 8, 10), 80);
});

test('category pass gates apply the requested threshold', () => {
  const attempts = [{ category: 'Navigation', score: 7, total: 10 }];
  assert.equal(hasPassedCategory(attempts, 'Navigation', 70), true);
  assert.equal(hasPassedCategory(attempts, 'Navigation', 80), false);
  assert.equal(hasPassedCategory(attempts, 'Weather', 70), false);
  assert.equal(hasPassedCategory(attempts, 'All', 70), true);
});

test('backup normalization fills missing arrays and sanitizes values', () => {
  const result = normalizeData({ xp: -20, balance: 'not-a-number', displayName: 'A'.repeat(60) });
  assert.equal(result.xp, 0);
  assert.equal(result.balance, 1000);
  assert.equal(result.displayName.length, 40);
  assert.deepEqual(result.flights, []);
  assert.deepEqual(result.attempts, []);
  assert.deepEqual(result.claimedBonuses, []);
});

test('legacy completed flights receive a reversible XP reward estimate', () => {
  const result = normalizeData({
    flights: [
      { id: 'legacy-flight', departure: 'oiss', arrival: 'omdb', status: 'completed', duration: '95' },
      { id: 'planned-flight', departure: 'OISS', arrival: 'OMDB', status: 'planned', duration: '95' },
    ],
  });
  assert.equal(result.flights[0].rewardXP, 130);
  assert.equal(result.flights[1].rewardXP, 0);
  assert.equal(result.flights[0].departure, 'OISS');
});

test('legacy XP events are migrated out of the virtual wallet ledger', () => {
  const result = normalizeData({
    transactions: [
      { id: 'welcome', label: 'Welcome credits', amount: 1000, date: '2026-01-01T00:00:00Z' },
      { id: 'xp-old', label: 'Flight completed: PL101', amount: 120, date: '2026-01-02T00:00:00Z' },
      { id: 'wallet', label: 'Flight planning service', amount: -100, date: '2026-01-03T00:00:00Z' },
    ],
  });
  assert.deepEqual(result.transactions.map((transaction) => transaction.id), ['welcome', 'wallet']);
  assert.deepEqual(result.xpHistory.map((transaction) => transaction.id), ['xp-old']);
});

test('backup normalization rejects non-object payloads and filters invalid attempts', () => {
  assert.throws(() => normalizeData(null), /must be an object/);
  const result = normalizeData({ attempts: [{ score: 99, total: 10 }, { score: 7, total: 10, category: 'Weather' }] });
  assert.equal(result.attempts.length, 1);
});

test('offline merge unions log entries and recomputes XP and wallet balances safely', () => {
  const remote = normalizeData({
    xp: 100,
    xpHistory: [{ id: 'xp-1', label: 'Remote mission', amount: 100, date: '2026-01-01T00:00:00Z' }],
    balance: 900,
    transactions: [
      { id: 'welcome', label: 'Welcome credits', amount: 1000, date: '2026-01-01T00:00:00Z' },
      { id: 'remote-spend', label: 'Remote expense', amount: -100, date: '2026-01-02T00:00:00Z' },
    ],
    completed: ['m1'],
  });
  const local = normalizeData({
    xp: 130,
    xpHistory: [
      { id: 'xp-1', label: 'Remote mission', amount: 100, date: '2026-01-01T00:00:00Z' },
      { id: 'xp-2', label: 'Offline assessment', amount: 30, date: '2026-01-03T00:00:00Z' },
    ],
    balance: 850,
    transactions: [
      { id: 'welcome', label: 'Welcome credits', amount: 1000, date: '2026-01-01T00:00:00Z' },
      { id: 'remote-spend', label: 'Remote expense', amount: -100, date: '2026-01-02T00:00:00Z' },
      { id: 'local-spend', label: 'Offline expense', amount: -50, date: '2026-01-03T00:00:00Z' },
    ],
    completed: ['m2'],
  });
  const merged = mergeData(local, remote);
  assert.equal(merged.xp, 130);
  assert.equal(merged.balance, 850);
  assert.equal(merged.xpHistory.length, 2);
  assert.equal(merged.transactions.length, 3);
  assert.deepEqual(merged.completed.sort(), ['m1', 'm2']);
});

test('shuffle preserves every item without mutating the source array', () => {
  const input = [1, 2, 3, 4];
  const result = shuffled(input, () => 0.5);
  assert.equal(result.length, input.length);
  assert.deepEqual([...result].sort(), input);
  assert.deepEqual(input, [1, 2, 3, 4]);
});

test('offline merge preserves flight deletions made while disconnected', () => {
  const remote = freshData();
  remote.flights = [{ id: 'flight-1', departure: 'OISS', arrival: 'OMDB', status: 'planned', date: '2026-12-01', duration: 0 }];
  const local = freshData();
  local.deletedFlightIds = ['flight-1'];
  const merged = mergeData(local, remote);
  assert.deepEqual(merged.flights, []);
  assert.deepEqual(merged.deletedFlightIds, ['flight-1']);
});
