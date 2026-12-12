import { lessons } from './lessons.js';

const phraseModes = ['build', 'match', 'gap', 'caption'];
const characterModes = ['listen', 'shadow'];
export const isBookEnd = index => lessons[index + 1]?.volume !== lessons[index].volume;
export const vocabulary = lesson => [...lesson.words, ...lesson.phrases];
const question = (lesson, item, mode) => ({ lesson, item, mode });

export function practice(index, older, order) {
  const lesson = lessons[index];
  const cards = order.map((n, i) => question(lesson, lesson.phrases[n], phraseModes[(i + index) % 4]));
  for (const [i, item] of older.entries()) {
    cards.splice(1 + i * 3, 0, question(lessons.find(l => l.words.includes(item)), item, characterModes[(index + i) % 2]));
  }
  return cards;
}

// Rebuild cards from the curriculum, never use storage as HTML or audio paths.
export function restoreOrder(order, shuffle) {
  return Array.isArray(order) && order.length === 4 && [0, 1, 2, 3].every(i => order.includes(i))
    ? order : shuffle([0, 1, 2, 3]);
}

function difficulty(item, history) {
  const result = history[item.han];
  return result?.tries ? 1 - result.right / result.tries : 0;
}

export function stopReview(index, cards, misses, history, saved) {
  const lesson = lessons[index];
  const phrases = cards.filter(card => card.lesson === lesson && card.item.label);
  const preferred = Array.isArray(saved) && saved.length === 2 && new Set(saved).size === 2 &&
    saved.every(han => phrases.some(card => card.item.han === han));
  // Keep the same two prompts after a reload even if the answers changed the scores.
  const rank = ({ item }) => Number(misses.includes(item.han)) * 2 + difficulty(item, history);
  const chosen = preferred ? saved.map(han => phrases.find(card => card.item.han === han))
    : phrases.sort((a, b) => rank(b) - rank(a)).slice(0, 2);
  const words = [...lesson.words];
  if (index % 2) words.reverse();
  return chosen.flatMap(({ item, mode }, i) => [
    question(lesson, words[i], characterModes[(index + i) % 2]),
    question(lesson, item, { build: 'match', match: 'gap', gap: 'caption', caption: 'build' }[mode]),
  ]);
}

// The last stop has just had its own review. Visit each earlier stop once.
export function bookReview(index, history, saved, shuffle) {
  if (!isBookEnd(index)) return [];
  const previous = lessons.slice(0, index).filter(lesson => lesson.volume === lessons[index].volume);
  const seen = new Set(vocabulary(lessons[index]).map(item => item.han));
  return previous.map((lesson, i) => {
    const candidates = shuffle(vocabulary(lesson)).filter(item => !seen.has(item.han));
    const item = candidates.find(item => item.han === saved?.[i]) ??
      candidates.sort((a, b) => difficulty(b, history) - difficulty(a, history))[0];
    seen.add(item.han);
    return question(lesson, item, item.label ? phraseModes[(i + 1) % 4] : characterModes[i % 2]);
  });
}

const inside = { art: 'inside', label: ['A ball inside a box', '小球在盒子里面'] };

export function optionsFor({ item, lesson, mode }, shuffle) {
  if (mode === 'listen' || mode === 'shadow') return shuffle([item.han, ...item.near.slice(0, 2)]);
  if (mode === 'build' || mode === 'gap') {
    return shuffle([...new Set([...item.han, item.extra, ...lesson.words.map(w => w.han)])]
      .slice(0, Math.max(3, new Set(item.han).size + 1)));
  }
  if (mode === 'match') return shuffle([item, ...item.alternatives.map(art =>
    art === 'inside' ? inside : lesson.phrases.find(p => p.art === art))]);
  // Prefer words for which this picture is a known distractor. Four pictures only appear as answers.
  const others = lesson.phrases.filter(p => p.alternatives.includes(item.art));
  if (!others.length) others.push(...lesson.phrases.filter(p => item.alternatives.includes(p.art)));
  return shuffle([item, ...shuffle(others).slice(0, 2)]).map(p => p.han);
}

export function missingIndex({ item, lesson }) {
  const found = [...item.han].findIndex(han => lesson.words.some(word => word.han === han));
  return found < 0 ? item.han.length - 1 : found;
}

export function correctChoice(card, slots) {
  const { item, mode } = card;
  if (mode === 'match') return item;
  if (mode === 'build') return item.han[slots.length];
  if (mode === 'gap') return item.han[missingIndex(card)];
  return item.han;
}
