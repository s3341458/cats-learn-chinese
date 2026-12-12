import assert from 'node:assert/strict';
import { lessons, volumes } from '../dist/lessons.js';
import {
  bookReview, correctChoice, isBookEnd, missingIndex, optionsFor, practice, restoreOrder, stopReview, vocabulary,
} from '../dist/rounds.js';

const reverse = values => [...values].reverse();
const ids = cards => cards.map(c => c.item.han);
const modes = cards => cards.map(c => c.mode);
const phraseIds = cards => ids(cards.filter(c => c.item.label));
const shape = cards => cards.map(({ lesson, item, mode }) => [lesson.cat, item.han, mode]);
const noDuplicates = values => assert.equal(new Set(values).size, values.length);
const checkAnswer = card => {
  const { mode, item } = card;
  const options = optionsFor(card, reverse);
  assert.ok(options.length >= 2 && options.every(Boolean), item.han);
  noDuplicates(options);
  if (mode === 'build') {
    let slots = '';
    for (const han of item.han) {
      assert.ok(options.includes(han));
      assert.equal(correctChoice(card, slots), han);
      slots += han;
    }
  } else {
    const expected = mode === 'gap' ? item.han[missingIndex(card)] : mode === 'match' ? item : item.han;
    assert.equal(correctChoice(card, ''), expected);
    assert.ok(options.includes(expected), item.han);
  }
};
const history = {};
let endings = 0;
for (const [index, lesson] of lessons.entries()) {
  const older = index ? lessons[index - 1].words : [];
  for (let shift = 0; shift < 4; shift++) {
    const order = [0, 1, 2, 3].map(n => (n + shift) % 4);
    const cards = practice(index, older, restoreOrder(order, reverse));
    assert.equal(cards.length, 4 + older.length);
    noDuplicates(ids(cards));
    noDuplicates(modes(cards));
    assert.deepEqual(phraseIds(cards), order.map(n => lesson.phrases[n].han));
    cards.forEach(checkAnswer);
    const missed = phraseIds(cards).slice(-2);
    const review = stopReview(index, cards, missed, history);
    noDuplicates(modes(review));
    noDuplicates(ids(review));
    assert.deepEqual(new Set(phraseIds(review)), new Set(missed));
    assert.deepEqual(new Set(ids(review)), new Set([...lesson.words.map(w => w.han), ...missed]));
    for (const card of review) {
      checkAnswer(card);
      assert.equal(card.lesson, lesson);
      assert.ok(!cards.some(c => c.item === card.item && c.mode === card.mode));
    }
    const restored = stopReview(index, cards, [], {}, phraseIds(review));
    assert.deepEqual(shape(restored), shape(review));
  }
  const recall = bookReview(index, history, null, reverse);
  if (isBookEnd(index)) {
    endings++;
    const size = volumes[lesson.volume].lessons.length;
    assert.equal(recall.length, size - 1);
    noDuplicates(ids(recall));
    assert.deepEqual(recall.map(c => c.lesson), lessons.slice(index - size + 1, index));
    recall.forEach(checkAnswer);
    assert.deepEqual(shape(bookReview(index, {}, ids(recall), values => values)), shape(recall));
  } else {
    assert.deepEqual(recall, []);
  }
  for (const item of vocabulary(lesson)) history[item.han] = { tries: 2, right: 1 };
}
assert.equal(endings, 20);
assert.deepEqual(restoreOrder([2, 2, -1, 99], reverse), [3, 2, 1, 0]);
console.log('Rounds verified: each word once, playable choices, targeted stop reviews and 20 book endings.');
