import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTION_BANK } from '../src/questions.js';

const EXPECTED_CATEGORIES = [
  'Aircraft Systems',
  'Flight Instruments',
  'Aerodynamics',
  'Weather',
  'Navigation',
  'Operations',
];

test('question bank contains the expected 61 questions', () => {
  assert.equal(QUESTION_BANK.length, 61);
});

test('all six training subjects have questions', () => {
  const categories = [...new Set(QUESTION_BANK.map((question) => question[0]))].sort();
  assert.deepEqual(categories, [...EXPECTED_CATEGORIES].sort());
});

test('each question has four options, a valid answer index, and an explanation', () => {
  for (const [index, question] of QUESTION_BANK.entries()) {
    assert.equal(question.length, 5, `question ${index + 1} must have five fields`);
    assert.ok(typeof question[0] === 'string' && question[0].length > 0);
    assert.ok(typeof question[1] === 'string' && question[1].length > 0);
    assert.equal(question[2].length, 4, `question ${index + 1} must have four options`);
    assert.ok(Number.isInteger(question[3]));
    assert.ok(question[3] >= 0 && question[3] < question[2].length);
    assert.ok(typeof question[4] === 'string' && question[4].length > 0);
  }
});

test('question prompts are unique', () => {
  const prompts = QUESTION_BANK.map((question) => question[1].trim().toLowerCase());
  assert.equal(new Set(prompts).size, prompts.length);
});
