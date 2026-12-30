import assert from 'node:assert/strict';
import { test } from 'node:test';
import { add, answer, close, describe, parse, render } from './figma-questions.mjs';

const start = () => {
  let { list } = add([], 'Radio', 'Checked + Disabled ma 30%.\nMa być 50%?', '30.12.2026');
  ({ list } = add(list, 'tokeny', '`secondary` bez aliasu · podpiąć?', '30.12.2026'));
  return list;
};

test('lista przechodzi przez treść issue bez strat, znaki nowej linii i separator są czyszczone', () => {
  const list = start();
  assert.deepEqual(parse(render(list)), list);
  assert.equal(list[0].text, 'Checked + Disabled ma 30%. Ma być 50%?');
  assert.equal(list[1].text, '`secondary` bez aliasu, podpiąć?');
});

test('to samo pytanie nie trafia na listę drugi raz, także po odpowiedzi', () => {
  const list = answer(start(), 'p1', 'tak');
  const r = add(list, 'Radio', 'checked + disabled ma 30%. Ma być 50%?', '02.01.2027');
  assert.equal(r.added, false);
  assert.equal(r.question.id, 'P1');
  assert.equal(add(list, 'Radio', 'Inne pytanie', '02.01.2027').question.id, 'P3');
});

test('odpowiedź zamyka pytanie albo zostawia je do zmiany w Figmie', () => {
  let list = answer(start(), 'P1', 'wszędzie 50%', { figma: true });
  list = answer(list, 'P2', 'zostaje');
  assert.deepEqual(parse(render(list)).map((q) => q.status), ['figma', 'closed']);
  assert.match(describe(list), /^Czeka na zmianę w Figmie:\nP1 Radio: .* \(Odpowiedź: wszędzie 50%\)/);
  list = close(list, 'P1', 'Zmienione w Figmie.');
  assert.equal(list[0].answer, 'Odpowiedź: wszędzie 50% Zmienione w Figmie.');
  assert.equal(describe(parse(render(list))), 'Brak otwartych pytań.');
  assert.throws(() => answer(list, 'P9', 'x'), /Nie ma pytania P9/);
});

test('pytanie odhaczone ręcznie na GitHubie liczy się jako zamknięte', () => {
  const body = render(start()).replace('- [ ] **P1**', '- [x] **P1**').replaceAll('\n', '\r\n');
  assert.deepEqual(parse(body).map((q) => q.status), ['closed', 'open']);
});
