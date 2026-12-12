import { bookReview, correctChoice, isBookEnd, missingIndex, optionsFor, practice, restoreOrder, stopReview, vocabulary } from './rounds.js';
import { activityPrompts, introTrack, lessons, storyReadings, storyTrack, traceGuide, volumes, wordTrack } from './lessons.js';
import { availability, dayAfter, recordAnswer, reviewCharacters, save, state, testQuestions, testReviewItems } from './progress.js';
import { setupTracing } from './tracing.js';
import { createMission, missionFinished, missionLabels, missionSnapshot, missionTarget, playMission, renderMission } from './mission-game.js';
import { missions } from './missions.js';

const $ = (id) => document.getElementById(id);
const panel = $('panel');
const journey = $('journey');
const scene = $('scene');
const narration = $('narration');
const icon = (id) => `<svg class="icon" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const cat = (id, css = '') => `<svg class="cat-art ${css}" viewBox="0 0 120 120" aria-hidden="true"><use href="/assets/cats.svg#${id}"/></svg>`;
const sprite = (id, css = '') => `<span class="sprite sprite-${id} ${css}" aria-hidden="true"></span>`;
const primary = (label, action, glyph = 'arrow') =>
  `<button class="primary" data-action="${action}">${label} ${icon(glyph)}</button>`;
const secondary = (label, action, glyph) =>
  `<button class="secondary" data-action="${action}">${glyph ? icon(glyph) : ''}${label}</button>`;
const statusLine = '<p id="speech-status" class="speech-status" role="status"></p>';
const stageNames = {
  film: ['Story intro', '故事开场'], discover: ['Discover', '认识新字'], practice: ['Word games', '词语游戏'],
  story: ['Story time', '读绘本'], stickers: ['Stickers', '贴贴纸'], review: ['Stop review', '本站复习'],
  recap: ['Book review', '整册复习'],
};
const localize = (english, chinese) => state.language === 'zh-Hans' ? chinese : english;
const lessonName = (lesson) => localize(lesson.nameEn, lesson.name);
const stickerName = (lesson) => localize(lesson.stickerEn, lesson.sticker);
const volumeName = (volume) => localize(volume.titleEn, volume.title);
const stopName = (index) => localize(`Stop ${index + 1}`, `第 ${index + 1} 站`);
const hanzi = (text) => `<span lang="zh-Hans">${text}</span>`;
const chromeText = [...document.querySelectorAll('[data-zh]')].map((element) =>
  [element, element.textContent, element.dataset.zh]);
const chromeLabels = [...document.querySelectorAll('[data-zh-label]')].map((element) =>
  [element, element.getAttribute('aria-label'), element.dataset.zhLabel]);
const languageControls = document.querySelectorAll('.language-select');
let run;
let test;
let timer;
let noticeTimer;
let parentTimer;
let parentHeld = false;
let speechId = 0;
let speechTimer;
let activeUtterance;
let activeTrack;
let cleanupTracing;
let panelReturn;
const characterCount = new Set(lessons.flatMap(({ words }) => words.map(({ han }) => han))).size;
const courseSections = [false, true];
const nextStop = () => Math.min(state.completed.length, lessons.length - 1);
let activeVolume = lessons[nextStop()].volume;

function notify(message) {
  clearTimeout(noticeTimer);
  $('notice').textContent = message;
  noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, 3400);
}

function stopSpeech() {
  speechId++;
  clearTimeout(speechTimer);
  activeUtterance = null;
  activeTrack = null;
  narration.onplaying = null;
  narration.onended = null;
  narration.onerror = null;
  narration.onpause = null;
  narration.onwaiting = null;
  narration.pause();
  window.speechSynthesis?.cancel();
}

function setSound(enabled) {
  state.sound = enabled;
  if (!enabled) stopSpeech();
  save();
  for (const button of [$('sound'), scene.querySelector('[data-action="toggle-sound"]')]) {
    if (!button) continue;
    button.setAttribute('aria-pressed', enabled);
    button.innerHTML = icon(enabled ? 'sound' : 'muted');
  }
}

function speechStatus(message) {
  const status = $('speech-status');
  if (status) status.textContent = message;
}

function speak(text) {
  stopSpeech();
  const currentId = speechId;
  const fallback = () => {
    if (currentId !== speechId) return;
    stopSpeech();
    speechStatus(localize('Audio could not play. Tap the listen button to try again.', '语音暂时无法播放，请点朗读按钮重试。'));
  };
  const speech = window.speechSynthesis;
  if (!state.sound || !speech || !window.SpeechSynthesisUtterance) return fallback();
  const voices = speech.getVoices();
  const lang = (voice) => voice.lang.toLowerCase().replaceAll('_', '-');
  const voice = voices.find((item) => ['zh-cn', 'zh-hans-cn'].includes(lang(item))) ||
    voices.find((item) => /^cmn(?:-|$)/.test(lang(item))) ||
    voices.find((item) => ['zh-hans', 'zh-sg', 'zh-hans-sg', 'zh-my', 'zh-hans-my', 'zh-tw', 'zh-hant-tw', 'zh'].includes(lang(item)));
  if (!voice) return fallback();
  const utterance = new SpeechSynthesisUtterance(text);
  activeUtterance = utterance;
  utterance.lang = voice.lang;
  utterance.rate = 0.78;
  utterance.voice = voice;
  utterance.onstart = () => {
    if (currentId !== speechId) return;
    clearTimeout(speechTimer);
    speechStatus('');
  };
  utterance.onend = () => {
    if (currentId !== speechId) return;
    clearTimeout(speechTimer);
    activeUtterance = null;
  };
  utterance.onerror = fallback;
  speechStatus(localize('Loading Mandarin audio…', '正在加载普通话语音……'));
  speechTimer = setTimeout(fallback, 1500);
  try {
    if (speech.paused) speech.resume();
    speech.speak(activeUtterance);
  } catch {
    fallback();
  }
}

function updateLanguage() {
  document.documentElement.lang = state.language;
  for (const [element, english, chinese] of chromeText) element.textContent = localize(english, chinese);
  for (const [element, english, chinese] of chromeLabels) element.setAttribute('aria-label', localize(english, chinese));
  for (const select of languageControls) select.value = state.language;
}

function showHome(opened) {
  $('cover').hidden = opened;
  $('town').hidden = !opened;
  if (opened) renderMap();
}

function hasSticker(index) {
  if (index < state.completed.length) return true;
  const resume = state.resume;
  return resume?.index === index && Array.isArray(resume.placed) &&
    resume.placed.includes('cat') && resume.placed.includes('car');
}

function stickerCount() {
  return lessons.filter((_, index) => hasSticker(index)).length;
}

function renderMap() {
  const count = state.completed.length;
  const learnedCount = lessons.slice(0, count).reduce((total, lesson) => total + lesson.words.length, 0);
  const volume = volumes[activeVolume];
  const currentVolume = lessons[nextStop()].volume;
  $('album-count').textContent = `${stickerCount()} / ${lessons.length}`;
  $('progress-count').textContent = `${count} / ${lessons.length}`;
  $('character-progress').textContent = localize(
    `${learnedCount} / ${characterCount} characters learned`,
    `已学 ${learnedCount} / ${characterCount} 字`,
  );
  $('course-progress').setAttribute('aria-valuemax', lessons.length);
  $('course-progress').setAttribute('aria-valuenow', count);
  $('progress-fill').style.width = `${count / lessons.length * 100}%`;
  $('sound').setAttribute('aria-pressed', state.sound);
  $('sound').innerHTML = icon(state.sound ? 'sound' : 'muted');
  const nextVolume = volumeName(volumes[currentVolume]);
  let tip = localize('Tap a highlighted stop. Finish it to open the next one.', '点亮的站点可以开始。完成一站就会开放下一站。');
  if (count === lessons.length) tip = localize('All stories finished! Tap any stop to read it again.', '所有故事都读完啦！点任意一站可以重读。');
  else if (activeVolume < currentVolume) tip = localize(`This book is finished. Open ${nextVolume} to keep going.`, `这册已读完。翻到「${nextVolume}」继续。`);
  else if (activeVolume > currentVolume) tip = localize(`Finish ${nextVolume} to open this book.`, `先完成「${nextVolume}」，再来这一册。`);
  $('map-tip').textContent = tip;
  const sections = $('course-sections');
  if (sections) {
    sections.innerHTML = volumes.some(route => route.extension) ? courseSections.map((extension, index) =>
      `<button data-course-section="${index}" aria-pressed="${Boolean(volume.extension) === extension}" aria-controls="routes">${extension
        ? localize('Next 100 characters', '后 100 字') : localize('First 100 characters', '前 100 字')}</button>`).join('') : '';
  }
  $('routes').innerHTML = volumes.map((route, index) => {
    if (sections && Boolean(route.extension) !== Boolean(volume.extension)) return '';
    const done = lessons.slice(0, count).filter((lesson) => lesson.volume === index).length;
    return `<button id="route-${index}" data-route="${index}" aria-pressed="${activeVolume === index}" aria-controls="map-section">
      ${volumeName(route)}<span>${done} / ${route.lessons.length}</span></button>`;
  }).join('');
  if ($('map-art').getAttribute('src') !== volume.image) $('map-art').src = volume.image;
  $('book-number').textContent = localize(`Book ${activeVolume + 1} of ${volumes.length}`, `第 ${activeVolume + 1} 册 · 共 ${volumes.length} 册`);
  $('welcome').textContent = volumeName(volume);
  $('previous-book').disabled = activeVolume === 0;
  $('next-book').disabled = activeVolume === volumes.length - 1;
  const done = lessons.slice(0, count).filter(lesson => lesson.volume === activeVolume).length;
  $('map-name').textContent = localize(`${done} / ${volume.lessons.length} stops`, `已完成 ${done} / ${volume.lessons.length} 站`);
  const finished = done === volume.lessons.length;
  const destination = finished ? lessons.findLastIndex(l => l.volume === activeVolume) : nextStop();
  const stop = lessons[destination];
  const label = finished ? localize('Review book', '本册复习') : state.resume
    ? localize('Continue', '继续探险') : localize('Let’s go!', '出发啦！');
  const task = finished ? localize('All stamps collected', '印章已集齐') :
    localize(...missionLabels[missions[stop.cat].mode]);
  $('departure').innerHTML = `
    ${cat(stop.cat)}
    <div class="departure-name"><small>${finished ? volumeName(volume) : stopName(destination)} · ${task}</small>
      <strong>${finished ? localize('Ready for another round?', '再来复习一下吧！') : lessonName(stop)}</strong>
    </div>
    ${finished ? '' : `<div class="preview-words">${stop.words.map(word => hanzi(word.han)).join('')}</div>`}
    <button class="primary" data-destination="${destination}">${label}${icon('arrow')}</button>`;
  $('map-section').setAttribute('aria-label', localize(`${volumeName(volume)} map`, `${volumeName(volume)}地图`));
  $('stops').dataset.count = volume.lessons.length;
  $('stops').innerHTML = lessons.map((lesson, i) => {
    if (lesson.volume !== activeVolume) return '';
    const status = availability(i);
    const resumed = status === 'open' && state.resume?.index === i;
    const label = {
      done: localize('completed, play again', '已完成，可以重读'),
      open: resumed ? localize('resume', '继续') : localize('start', '开始'),
      locked: localize('locked', '未解锁'),
    }[status];
    const style = status === 'open' ? 'current' : status;
    const badge = icon(status === 'done' ? 'check' : 'lock');
    return `<button class="stop is-${style}" id="stop-${i}" data-stop="${i}"
      aria-label="${stopName(i)} · ${lessonName(lesson)} · ${label}" style="--x:${lesson.at[0]}%;--y:${lesson.at[1]}%">
      <span class="stop-disc">${i + 1}${status === 'open' ? '' : `<span class="stop-lock">${badge}</span>`}</span>
      <span class="stop-label">${lessonName(lesson)}${status === 'open' ? `<span class="stop-tag">${resumed ? localize('Resume', '继续') : localize('Go', '出发')}</span>` : ''}</span>
    </button>`;
  }).join('');
}

function showPanel(title, content, returnId) {
  const opening = !panel.open;
  if (opening) panelReturn = returnId;
  $('panel-body').innerHTML = `<header class="panel-head"><h2 id="panel-title" tabindex="-1">${title}</h2>
    <button class="close" data-action="close-panel" aria-label="${localize('Close', '关闭')}">×</button></header>
    <div class="panel-content">${content}</div>`;
  if (opening) panel.showModal();
  $('panel-title').focus({ preventScroll: true });
  panel.scrollTop = 0;
}

function testSummary(result) {
  const correct = result.total - result.missed.length;
  return `<p class="test-score">${localize(`${correct} / ${result.total} correct`, `答对 ${correct} / ${result.total} 题`)}</p>
    ${result.missed.length ? `<p class="reward-copy">${localize('Characters and words to practise', '可以再练练的字词')}</p>
      <ul class="test-missed">${testReviewItems(result).map(({ han, py }) =>
        `<li><b lang="zh-Hans">${han}</b><span class="pinyin" lang="zh-Latn">${py}</span></li>`).join('')}</ul>` : ''}`;
}

function showProgress() {
  const completed = state.completed.length;
  showPanel(localize('My progress', '我的探索进度'), `
    <p class="reward-copy">${localize(`${completed} of ${lessons.length} stops completed`, `已完成 ${completed} / ${lessons.length} 站`)}</p>
    ${state.latestTest ? `<h3>${localize('Latest test', '最近一次测试')}</h3>${testSummary(state.latestTest)}` : ''}
    <p class="reward-copy">${completed ? localize('Try up to 10 listening and picture questions from the stops you’ve finished.', '从完成过的站点选出最多 10 道题，听音选字、读词选图。')
      : localize('Finish the first stop to unlock your test.', '完成第一站，就可以来测试啦。')}</p>
    <div class="panel-actions">${completed ? primary(localize('Start test', '开始测试'), 'start-test') : ''}</div>`, 'progress');
}

function startTest() {
  const questions = testQuestions(shuffle);
  if (!questions.length) return;
  test = { questions, index: 0, selected: null, missed: [] };
  showTestQuestion();
}

const testListenLabel = () => localize('Hear the character', '听这个字');

function showTestQuestion() {
  const { questions, index } = test;
  const { answer, choices, lesson } = questions[index];
  const last = index === questions.length - 1;
  const instruction = lesson ? localize('Read the word and pick a picture.', '读一读，选图片。')
    : localize('Listen and pick the character you hear.', '听一听，选出你听到的字。');
  showPanel(localize(`Question ${index + 1} of ${questions.length}`, `第 ${index + 1} / ${questions.length} 题`), `
    <div class="test-question">
      <p class="phase-copy">${instruction}</p>
      ${lesson ? `<div class="read-card" lang="zh-Hans">${answer.han}</div>`
        : secondary(testListenLabel(), 'hear-test', 'sound')}
      <div class="tile-row ${lesson ? 'picture-tiles' : 'small-tiles'}" role="group" aria-label="${localize('Answer choices', '答题选项')}">
        ${choices.map((item, i) => `<button class="tile" data-test-choice="${i}" aria-pressed="false"
          ${lesson ? `aria-label="${localize(...item.label)}">${art(item.art, lesson)}` : `lang="zh-Hans">${item.han}`}</button>`).join('')}
      </div>
      ${statusLine}
      <button class="primary" data-action="submit-test" disabled>
        ${last ? localize('See results', '查看结果') : localize('Next question', '下一题')} ${icon('arrow')}
      </button>
    </div>`);
  if (!lesson && state.sound) hearVocabulary(answer, testListenLabel());
}

function selectTestChoice(button) {
  test.selected = Number(button.dataset.testChoice);
  panel.querySelector('[data-test-choice][aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
  button.setAttribute('aria-pressed', 'true');
  panel.querySelector('[data-action="submit-test"]').disabled = false;
}

function submitTestAnswer() {
  if (test.selected === null) return;
  const { answer, choices } = test.questions[test.index];
  if (choices[test.selected] !== answer) test.missed.push(answer.han);
  stopSpeech();
  test.index++;
  test.selected = null;
  if (test.index < test.questions.length) return showTestQuestion();

  state.latestTest = { total: test.questions.length, missed: test.missed };
  test = null;
  save();
  showPanel(localize('Test results', '测试结果'), `${testSummary(state.latestTest)}
    <div class="panel-actions">${secondary(localize('Back to progress', '返回进度'), 'show-progress')}</div>`);
}

function showAlbum() {
  const count = stickerCount();
  showPanel(localize('Sticker book', '猫猫贴纸册'), `
    <p class="reward-copy">${localize(
      `${count} of ${lessons.length} cat stickers collected.`,
      `已收集 ${count} / ${lessons.length} 张猫咪贴纸。`,
    )}</p>
    <ul class="sticker-grid">${lessons.map((lesson, i) => {
      const owned = hasSticker(i);
      return `<li class="sticker${owned ? '' : ' is-empty'}">
        ${owned ? cat(lesson.cat) : icon('lock')}
        <b>${owned ? stickerName(lesson) : localize('To collect', '待收集')}</b><small>${lessonName(lesson)}</small>
      </li>`;
    }).join('')}</ul>`, 'album');
}

function showGuide() {
  const review = Object.entries(state.review);
  showPanel(localize('Grown-ups', '家长角'), `
    <div class="parent-controls">
      <p>${localize('Each stop opens as soon as you finish the one before it.', '完成一站后，下一站立即开放。')}</p>
      <ol class="parent-days">${lessons.map((lesson, index) => {
        const status = availability(index);
        const caption = status === 'done' ? state.completed[index] :
          { open: localize('Ready', '可开始'), locked: localize('Finish the previous stop', '等待前一站') }[status];
        const action = status === 'done'
          ? `<button class="secondary" data-replay="${index}">${localize('Play again', '重读')}</button>` : '';
        return `<li><b>${lessonName(lesson)} · ${hanzi(lesson.words.map(({ han }) => han).join('、'))}</b><span>${caption}</span>${action}</li>`;
      }).join('')}</ol>
      <h3>${localize('Reading progress', '认读记录')}</h3>
      <p>${localize('Word games bring back two earlier characters. Each stop ends with a review, with extra practice at the end of each book.', '词语游戏会穿插两个已学的字，优先复习到期的字。每站都有复习，每册最后一站还有整册复习。')}</p>
      ${review.length ? `<div class="review-wrap"><table><thead><tr>
        <th>${localize('Character or word', '字词')}</th><th>${localize('Familiarity', '熟悉度')}</th>
        <th>${localize('Next review', '下次复习')}</th><th>${localize('First try', '一次答对')}</th></tr></thead>
      <tbody>${review.map(([han, item]) => `<tr><th lang="zh-Hans">${han}</th><td aria-label="${item.box} / 5">${'●'.repeat(item.box)}${'○'.repeat(5 - item.box)}</td>
        <td>${item.due <= dayAfter() ? localize('Due', '到期') : item.due}</td><td>${item.right} / ${item.tries}</td></tr>`).join('')}</tbody></table></div>`
        : `<p>${localize('Your results appear here after a listening, word-building, or picture activity.', '做过听音、拼词或选图后，就会出现记录。')}</p>`}
      <p>${localize('Progress and stickers are saved in this browser. Lesson audio is always in Mandarin.', '进度和贴纸保存在此浏览器。课程语音始终使用普通话。')}</p>
      <p><a href="/audio/credits.txt" target="_blank" rel="noopener">${localize('Mandarin recording credits', '普通话录音来源与署名')}</a></p>
    </div>`, 'guide');
}

const artSymbols = {
  person: '🧍', mouth: '😮', big: '🙆', small: '🤏', sky: '🌤️',
  too: '🥵', tree: '🌳', root: '🌱', sun: '☀️', moon: '🌙',
};

const artSheets = [
  ['cards-town', ['adult', 'child', 'doorway', 'yawn', 'sunny-field', 'rainy-field', 'night-field', 'sweaty-cat', 'wood-door', 'wood-table', 'notebook', 'picture-book']],
  ['cards-outdoors', ['fish', 'kitten', 'gate', 'diary', 'mountain', 'round-stone', 'stone-bridge', 'trail', 'paddy', 'earth', 'potato', 'mud-wall']],
  ['cards-market', ['passenger-car', 'horse-carriage', 'bicycle', 'bus-stop', 'raw-rice', 'corn-cob', 'watermelon', 'cucumber', 'school-bag', 'bookshelf', 'pencil', 'brush']],
  ['cards-post', ['mail-envelope', 'postage-stamp', 'postcard', 'mail-parcel'], 2],
  ['home-detail', ['house-window', 'curtains', 'windowsill', 'bed-sheet', 'pillow', 'cloth-bag', 'wash-towel', 'scallions', 'red-tea', 'fish-soup', 'hair-comb', 'empty-bowl']],
  ['story-detail', ['chalkboard', 'long-jump', 'jump-rope', 'stage', 'flute', 'willow', 'bamboo', 'bookshop', 'tablet', 'puppy', 'shepherd-dog', 'black-bear']],
];
const pictures = new Map(artSheets.flatMap(([sheet, items, columns = 4]) => {
  const rows = items.length / columns;
  return items.map((item, index) => {
    const x = index % columns * 100 / (columns - 1);
    const y = Math.floor(index / columns) * 100 / (rows - 1);
    return [item, `<span class="atlas-picture" aria-hidden="true" style="--sheet:url('/assets/${sheet}.jpg');--column:${x}%;--row:${y}%;--sheet-size:${columns * 100}% ${rows * 100}%"></span>`];
  });
}));


function art(value, lesson) {
  if (pictures.has(value)) return pictures.get(value);
  if (['white-cloud', 'dark-cloud', 'white-rabbit', 'white-paper', 'strong-wind', 'rain-drops',
    'umbrella', 'raincoat', 'kite', 'red-flower', 'green-grass', 'empty-pot', 'straw-hat'].includes(value)) {
    return `<svg class="garden-picture" viewBox="0 0 160 160" aria-hidden="true"><use href="/assets/garden-cards.svg#${value}"/></svg>`;
  }
  if (value === 'cat') return cat(lesson.cat);
  if (value === 'map-stream') return '<span class="map-art map-stream" aria-hidden="true"></span>';
  if (['field-grid', 'soil', 'water-glass'].includes(value)) {
    return `<span class="object-art ${value}" aria-hidden="true"></span>`;
  }
  if (['above', 'below', 'inside'].includes(value)) {
    return `<span class="position-art ${value}" aria-hidden="true"><i></i><i></i></span>`;
  }
  if (value === 'big-fish' || value === 'small-fish') {
    return `<span class="fish-scene ${value}" aria-hidden="true">${pictures.get('fish')}</span>`;
  }
  if (value === 'stairs-up' || value === 'stairs-down') {
    return `<span class="stairs-art" aria-hidden="true"><i></i><b>${value === 'stairs-up' ? '↗' : '↙'}</b></span>`;
  }
  if (value === 'sunrise' || value === 'sunset') {
    return `<span class="solar-art ${value}" aria-hidden="true"><i></i><i></i><b>${value === 'sunrise' ? '↑' : '↓'}</b></span>`;
  }
  const glyph = artSymbols[value] ?? value;
  const group = [...glyph].filter(char => /\p{Extended_Pictographic}/u.test(char)).length;
  return `<span class="emoji-art ${group > 1 && !glyph.includes('\u200d') ? 'group' : ''}" aria-hidden="true">${glyph}</span>`;
}

function shuffle(values) {
  const spread = [...values];
  for (let i = spread.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [spread[i], spread[j]] = [spread[j], spread[i]];
  }
  return spread;
}

const currentLesson = () => lessons[run.index];
const currentWord = () => currentLesson().words[run.tracing];
const currentCard = () => ['practice', 'review', 'recap'].includes(run.stage)
  ? run[run.stage][run.round] : null;
const chapterLandscape = (lesson) =>
  `style="--book-map:url('${volumes[lesson.volume].image}');--book-position:${lesson.at[0]}% center"`;
const missionLabel = (lesson) => localize(...(run.legacyDrive
  ? ['Find road signs', '开车认字'] : missionLabels[missions[lesson.cat].mode]));

function restoredItems(saved, allowed) {
  return Array.isArray(saved) ? [...new Set(saved)].filter(value => allowed.includes(value)) : [];
}

function begin(index, resume = true, reviewOnly = false) {
  const status = availability(index);
  if (status === 'locked') return notify(localize('Finish the previous stops to open this one.', '先完成前面的站点，再来这里喵！'));
  if (reviewOnly && status !== 'done') return;
  const lesson = lessons[index];
  const saved = resume && index === state.resume?.index ? state.resume : null;
  const reviewWords = Array.isArray(saved?.reviewWords)
    ? [...new Set(saved.reviewWords)].slice(0, 2).map(han => lessons.slice(0, index)
      .flatMap(({ words }) => words).find(word => word.han === han)).filter(Boolean)
    : reviewCharacters(index);
  const order = restoreOrder(saved?.order, shuffle);
  const stages = reviewOnly ? ['review'] : ['film', 'discover', 'practice', 'story', 'stickers', 'drive', 'review'];
  if (isBookEnd(index)) stages.push('recap');
  const migrated = { first: 'discover', second: 'discover', listen: 'practice', build: 'practice', match: 'practice' };
  const previousStage = Object.hasOwn(migrated, saved?.stage) ? migrated[saved.stage] : saved?.stage;
  const stage = stages.includes(previousStage) ? previousStage : stages[0];
  const legacyDrive = saved?.legacyDrive === true || (stage === 'drive' && !saved?.mission);
  const revealed = restoredItems(saved?.revealed, [0, 1]);
  let tracing = saved?.tracing;
  if (['first', 'second'].includes(saved?.stage)) {
    const n = Number(saved.stage === 'second');
    if (n) revealed.push(0);
    if (saved.wordMode !== 'picture') revealed.push(n);
    if (saved.wordMode === 'trace') tracing = n;
  }
  const practiceCards = practice(index, reviewWords, order);
  const scope = isBookEnd(index) ? volumes[lesson.volume].lessons : [lesson];
  const validItems = scope.flatMap(vocabulary).map(item => item.han);
  const misses = restoredItems(saved?.misses, validItems);
  run = {
    index, stage, stages, reviewWords, order, misses, legacyDrive,
    practice: practiceCards, visited: stages.indexOf(stage), round: 0, revealed,
    tracing: revealed.includes(tracing) ? tracing : null,
    stroke: Number.isInteger(saved?.stroke) ? Math.max(0, saved.stroke) : 0,
    placed: restoredItems(saved?.placed, ['cat', 'car']),
    starred: restoredItems(saved?.starred, [0, 1, 2, 3, 4, 5]),
    stationary: matchMedia('(prefers-reduced-motion: reduce)').matches,
    lane: 1, missed: new Set(), slots: '',
  };
  if (saved?.mission) run.mission = createMission(lesson, saved.mission, shuffle);
  if (saved?.review || stage === 'review' || stage === 'recap') {
    run.review = stopReview(index, practiceCards, misses, state.review, saved?.review);
  }
  if (stage === 'recap') run.recap = bookReview(index, state.review, saved.recap, shuffle);
  if (saved) {
    const limit = stage === 'drive' && legacyDrive ? 6 : (run[stage]?.length ?? 1) - 1;
    if (saved.stage !== 'listen' && Number.isInteger(saved.round)) run.round = Math.max(0, Math.min(limit, saved.round));
    // Old saves had three separate, longer blocks. Resume with the unfinished word.
    if (['build', 'match'].includes(saved.stage)) {
      const n = [0, 1, 2, 3, 2, 0, 3, 1][saved.round] ?? 0;
      const position = practiceCards.findIndex(c => c.mode === saved.stage);
      const other = order.indexOf(n);
      const slot = order.indexOf(lesson.phrases.indexOf(practiceCards[position].item));
      [order[slot], order[other]] = [order[other], order[slot]];
      run.practice = practice(index, reviewWords, order);
      run.round = position;
    }
    const card = currentCard();
    if (card) {
      run.hit = saved.hit === true;
      if (saved.tried) run.missed.add(-1);
      if (card.mode === 'build' && typeof saved.slots === 'string' && card.item.han.startsWith(saved.slots)) {
        run.slots = saved.slots;
      }
    }
  }
  if (panel.open) panel.close();
  journey.style.setProperty('--scenery', `url('${volumes[lesson.volume].image}')`);
  if (!journey.open) journey.showModal();
  checkpoint();
  renderScene();
  playStageCue();
}

function checkpoint() {
  if (run.index !== state.completed.length || run.stage === 'finish') return;
  state.resume = {
    index: run.index, stage: run.stage, round: run.round, order: run.order,
    revealed: run.revealed, tracing: run.tracing, stroke: run.stroke, placed: run.placed, starred: run.starred,
    misses: run.misses, tried: run.missed.size > 0, slots: run.slots, hit: currentCard() ? !!run.hit : undefined,
    reviewWords: run.reviewWords.map(({ han }) => han),
    review: run.review?.filter(card => card.item.label).map(card => card.item.han),
    recap: run.recap?.map(card => card.item.han),
    legacyDrive: run.legacyDrive || undefined,
    mission: run.mission ? missionSnapshot(run.mission) : undefined,
  };
  save();
}

function resetRound() {
  run.choices = null;
  run.missed = new Set();
  run.hit = false;
  run.slots = '';
  run.driving = false;
  run.lane = 1;
}

function go(stage) {
  resetRound();
  Object.assign(run, { stage, round: 0, tracing: null, stroke: 0 });
  if (stage === 'drive' && !run.legacyDrive) run.mission ??= createMission(currentLesson(), null, shuffle);
  if (stage === 'review') run.review ??= stopReview(run.index, run.practice, run.misses, state.review);
  if (stage === 'recap') run.recap ??= bookReview(run.index, state.review, null, shuffle);
  run.visited = Math.max(run.visited, run.stages.indexOf(stage));
  checkpoint();
  renderScene();
  playStageCue();
}

function advance() {
  go(run.stages[run.stages.indexOf(run.stage) + 1]);
}

function rounds(done, total) {
  return `<div class="rounds" aria-label="${localize(`${done} of ${total} activities completed`, `已完成 ${done} / ${total} 个小任务`)}">
    ${Array.from({ length: total }, (_, index) => `<i class="${index < done ? 'filled' : ''}"></i>`).join('')}
  </div>`;
}

function chapter(title, content, tip) {
  const { stages } = run;
  const index = stages.indexOf(run.stage);
  const lesson = currentLesson();
  const label = run.stage === 'drive' ? localize('Story mission', '故事任务') : localize(...stageNames[run.stage]);
  return `<div class="chapter" data-step="${run.stage}">
    <header class="chapter-nav">
      <button class="icon-button" data-action="home" aria-label="${localize('Back to the map', '返回地图')}">${icon('home')}</button>
      <div class="chapter-track" aria-label="${localize('Lesson steps', '关卡步骤')}">${stages.map((step, i) => {
        const label = step === 'drive' ? missionLabel(lesson) : localize(...stageNames[step]);
        return `<button data-stage="${step}" class="${i < index ? 'past' : ''}" aria-label="${label}"
          title="${label}" ${i > run.visited ? 'disabled' : ''} ${i === index ? 'aria-current="step"' : ''}>
          ${i === index ? cat(lesson.cat, 'track-cat') : i === stages.length - 1 ? '★' : '<i></i>'}
        </button>`;
      }).join('')}</div>
      <button class="icon-button" data-action="toggle-sound" aria-label="${localize('Sound', '发音')}" aria-pressed="${state.sound}">${icon(state.sound ? 'sound' : 'muted')}</button>
    </header>
    <div class="chapter-heading"><p>${stopName(run.index)} · ${lessonName(lesson)} <span>${label}</span></p><h2 id="scene-title" tabindex="-1">${title}</h2></div>
    <div class="chapter-content">
      ${activityPrompt() ? `<div class="prompt-controls">${secondary(localize('Hear instructions', '听题目说明'), 'hear-instructions', 'sound')}</div>` : ''}
      ${content}${statusLine}
    </div>
    ${tip ? `<aside class="coach">${run.index === 0 ? sprite('cat') : cat(lesson.cat)}<div><b>${localize('Tip for grown-ups', '给大人的小提示')}</b><p>${tip}</p></div></aside>` : ''}
  </div>`;
}

function showFilm() {
  const lesson = currentLesson();
  return chapter(hanzi(lesson.title), `
    <div class="film-frame" ${chapterLandscape(lesson)}><span class="film-scenery">${art(lesson.scene, lesson)}</span>${sprite('car', 'film-car')}<span class="film-spark" aria-hidden="true">✦</span></div>
    <p class="film-caption" lang="zh-Hans">${lesson.intro}</p>
    <div class="panel-actions">${secondary(localize('Play intro', '播放开场'), 'play-film', 'sound')}${primary(localize('Learn the characters', '开始认字'), 'advance')}</div>`,
    localize('Watch what happens to the cats, or go straight to the characters.', '先一起看看猫猫今天遇到了什么。孩子想直接认字时，可以跳过开场。'));
}

function playFilm() {
  const frame = scene.querySelector('.film-frame');
  const animate = () => {
    frame.classList.remove('playing');
    requestAnimationFrame(() => {
      if (frame.isConnected) frame.classList.add('playing');
    });
  };
  const lesson = currentLesson();
  playSceneAudio(introTrack(lesson), lesson.intro, localize('Play intro', '播放开场'), { onStart: animate });
}

function playSceneAudio(track, text, replayLabel, { hint = '', onStart } = {}) {
  // A tap on replay during the same cue should let the current take finish.
  if (activeTrack === track) return;
  stopSpeech();
  const currentId = speechId;
  if (!state.sound) {
    speechStatus(localize('Sound is off. Tap a listen button to turn it on.', '声音已关闭，点朗读按钮即可开启。'));
    onStart?.();
    return;
  }

  activeTrack = track;
  let started = false;
  const retry = localize(`Tap “${replayLabel}” to listen.`, `点「${replayLabel}」听一遍。`);
  const failed = (error) => {
    if (currentId !== speechId) return;
    if (!started) onStart?.();
    if (started || error?.name === 'NotAllowedError' || hint) {
      stopSpeech();
      speechStatus(error?.name === 'NotAllowedError' ? retry : hint || retry);
    } else {
      speak(text);
    }
  };
  const loading = () => {
    if (currentId !== speechId) return;
    clearTimeout(speechTimer);
    speechStatus(localize('Loading Mandarin audio…', '正在加载普通话语音……'));
    speechTimer = setTimeout(() => failed(), 8000);
  };
  narration.onplaying = () => {
    if (currentId !== speechId) return;
    clearTimeout(speechTimer);
    speechStatus('');
    if (!started) onStart?.();
    started = true;
  };
  narration.onended = () => {
    if (currentId !== speechId) return;
    clearTimeout(speechTimer);
    activeTrack = null;
    speechStatus('');
  };
  narration.onpause = () => {
    if (narration.paused && !narration.ended) {
      // The device may pause playback when audio is interrupted by another app.
      stopSpeech();
      speechStatus(retry);
    }
  };
  narration.onerror = () => failed();
  narration.onwaiting = loading;
  if (narration.getAttribute('src') !== track || narration.error) narration.src = track;
  narration.currentTime = 0;
  loading();
  narration.play().catch(failed);
}

function roadCueDelay(track) {
  // A quick correct answer can arrive before the pronunciation finishes.
  const remaining = activeTrack === track ? narration.duration - narration.currentTime : 0;
  return Math.max(650, Math.min(2500, (remaining || 0) * 1000 + 80));
}

function playTraceGuide() {
  playSceneAudio(traceGuide.track, traceGuide.text, localize('Hear tracing instructions', '听写字提示'));
}

function activityPrompt() {
  if (run.stage === 'discover') return activityPrompts[run.tracing !== null ? 'trace' : 'picture'];
  if (currentCard()) return run.hit ? null : activityPrompts[currentCard().mode];
  if (run.stage === 'drive' && (!run.legacyDrive || run.round === 6)) return null;
  return activityPrompts[run.stage];
}

function hearInstructions() {
  const prompt = activityPrompt();
  if (prompt) playSceneAudio(prompt.track, prompt.text, localize('Hear instructions', '听题目说明'));
}

function traceCard(word) {
  return `<svg id="trace" class="trace-card" viewBox="0 0 240 240" role="img" aria-label="${localize(`Tracing grid for ${word.han}`, `${word.han}的描红格`)}">
    <path class="trace-grid" d="M0 120H240M120 0V240M0 0l240 240M240 0 0 240"/>
    ${word.strokes.map((path) => `<path class="trace-guide" d="${path}"/>`).join('')}
    ${word.strokes.map((path) => `<path class="trace-path" pathLength="1" d="${path}"/>`).join('')}
    <circle class="trace-start" r="9"/>
  </svg>`;
}

function traceProgress(stroke, total) {
  return stroke >= total ? localize('Finished!', '写好啦！') :
    localize(`Stroke ${stroke + 1} of ${total}`, `第 ${stroke + 1} 笔，共 ${total} 笔`);
}

function showDiscovery() {
  const lesson = currentLesson();
  if (run.tracing !== null) {
    const word = currentWord();
    const done = run.stroke >= word.strokes.length;
    return chapter(localize(`Trace ${hanzi(word.han)}`, `跟猫猫写「${word.han}」`), `
      ${traceCard(word)}
      <p class="phase-copy" id="trace-count" role="status">${traceProgress(run.stroke, word.strokes.length)}</p>
      <p class="phase-copy" id="trace-instruction" ${done ? 'hidden' : ''}>${localize('Start at the bright dot. Follow the gray line slowly.', traceGuide.text)}</p>
      <div class="panel-actions">${secondary(localize('Hear the character', '听这个字'), 'hear-word', 'sound')}</div>
      <div class="panel-actions" id="trace-actions">
        ${done ? '' : secondary(localize('Show the stroke', '看示范'), 'demo-stroke')}
        ${primary(localize('Back to cards', '回到字卡'), 'back-cards')}</div>`,
      localize(...word.action));
  }
  const done = run.revealed.length === 2;
  return chapter(done ? localize('Meet the two characters', '认识两个新朋友') :
    localize('Tap both pictures to find the characters', '点开两幅图，找出藏着的字'), `
    <div class="discovery">${lesson.words.map((word, i) => {
      const open = run.revealed.includes(i);
      return `<div><button data-reveal="${i}" class="picture-word ${open ? 'revealed' : ''}"
        aria-label="${open ? localize(`Hear ${word.han}`, `听「${word.han}」`) : localize(`Reveal ${word.meaning}`, '点图看字')}">
        ${open ? `<strong class="big-han" lang="zh-Hans">${word.han}</strong><span class="pinyin" lang="zh-Latn">${word.py} ${icon('sound')}</span>
          <span class="meaning" lang="en">${word.meaning}</span>` : art(word.art, lesson)}</button>
        ${open ? `<button class="secondary" data-trace="${i}">${localize('Trace', '描红')} ${word.han}</button>` : ''}
        </div>`;
    }).join('')}</div>
    <div class="panel-actions">${done ? primary(localize('Play with words', '玩词语游戏'), 'advance') :
      rounds(run.revealed.length, 2)}</div>`,
    localize('Tap a character to hear it again. Choose Trace to practise writing.', '点汉字可以再听一次。想练习写字时，点下方的「描红」。'));
}

const prompts = {
  listen: ['Which character did you hear?', '听一听，是哪个字？'],
  shadow: ['Whose shadow is this?', '猜猜这是谁的影子？'],
  build: ['Build the word you hear', '听词语，按顺序拼一拼'],
  gap: ['Find the missing character', '把缺的字补上吧'],
  match: ['Find the picture', '读一读，找图片'],
  caption: ['Name the picture', '给图片找名字'],
};

function roundMeter() {
  const deck = run[run.stage];
  const done = run.round + Number(run.hit);
  return `<div class="paw-meter" role="progressbar" aria-label="${localize(...stageNames[run.stage])}"
    aria-valuemin="0" aria-valuemax="${deck.length}" aria-valuenow="${done}">
    ${deck.map((_, i) => `<span class="${i < done ? 'stamped' : ''}">${icon('paw')}</span>`).join('')}
    <b>${run.round + 1} / ${deck.length}</b></div>`;
}

function showCard() {
  const card = currentCard();
  const { mode, item, lesson } = card;
  const title = !state.sound && mode === 'listen' ? localize('Read the pinyin and find the character', '看拼音，找汉字') :
    !state.sound && mode === 'build' ? localize('Build the word', '把词语拼出来') : localize(...prompts[mode]);
  const photo = `<div class="art-card" role="img" aria-label="${item.label ? localize(...item.label) : item.meaning}">${art(item.art, lesson)}</div>`;
  let clue;
  if (mode === 'build' || mode === 'gap') {
    const word = [...item.han].map((han, i) => {
      const filled = run.hit || (mode === 'gap' ? i !== missingIndex(card) : i < run.slots.length);
      return `<span class="slot ${filled ? 'filled' : ''}" lang="zh-Hans">${filled ? han : ''}</span>`;
    }).join('');
    clue = `<div class="build-board">${photo}<div class="slots">${word}</div></div>`;
  } else if (mode === 'match') {
    clue = `<div class="read-card" lang="zh-Hans">${item.han}</div>`;
  } else if (mode === 'shadow') {
    clue = `<svg class="shadow-grid" viewBox="0 0 240 240" aria-hidden="true">
      ${item.strokes.map((path, i) => `<path d="${path}" pathLength="1" style="--n:${i}"/>`).join('')}</svg>`;
  } else if (mode === 'listen') {
    clue = `<button class="listen-cat" data-action="hear-card" aria-label="${testListenLabel()}">${cat(lesson.cat)}${icon('sound')}</button>`;
  } else {
    clue = photo;
  }
  const context = run.stage === 'recap' ? lessonName(lesson) :
    lesson !== currentLesson() ? localize('From an earlier stop', '老朋友来了') : '';
  const options = run.choices.map((choice, i) => {
    const picture = mode === 'match';
    const label = picture ? `aria-label="${localize(...choice.label)}"` : 'lang="zh-Hans"';
    const css = run.missed.has(i) ? 'miss' : '';
    return `<button class="tile ${css}" data-pick="${i}" ${label}>${picture ? art(choice.art, lesson) : choice}</button>`;
  }).join('');
  const showPy = !state.sound || run.hit || run.missed.size > 0 || (run.stage === 'practice' && mode !== 'caption');
  const hear = secondary(item.label ? localize('Hear the word', '听词语') : testListenLabel(), 'hear-card', 'sound');
  const style = mode === 'match' ? 'picture-tiles' : mode === 'caption' ? 'caption-tiles' : 'small-tiles';
  const last = run.round === run[run.stage].length - 1;
  const next = !last ? localize('Next', '下一题') : run.stage === 'review' && isBookEnd(run.index)
    ? localize('Book review', '整册复习') : run.stage === 'practice' ? localize('Story time', '读绘本') :
      localize('Stamp my postcard', '盖上复习印章');
  return chapter(title, `
    <div class="card-status">${context ? `<b>${context}</b>` : ''}${roundMeter()}</div>
    ${clue}
    <div class="clue-tools">${mode === 'listen' ? '' : hear}
      <span class="pinyin" lang="zh-Latn" id="clue-pinyin" ${showPy ? '' : 'hidden'}>${item.py}</span>
      ${run.hit ? '' : secondary(localize('Hint', '提示'), 'show-hint', 'hint')}</div>
    ${run.hit ? `<div class="correct" role="status">${icon('check')} ${hanzi(item.han)} <small>${localize('Got it!', '答对啦！')}</small></div>
      ${primary(next, 'next-item')}` : `
      <div class="tile-row ${style}">${options}</div>
      <p id="feedback" class="phase-copy" role="status"></p>
      ${mode === 'build' && run.slots ? secondary(localize('Start over', '重新拼'), 'clear-build') : ''}`}`,
    mode === 'listen' || mode === 'shadow' ? localize(...item.hint) : '');
}

function hearCard() {
  hearVocabulary(currentCard().item, localize('Listen', '听一听'));
}

function noteAnswer(item, firstTry, earlier = false) {
  if (!firstTry && (!earlier || run.stage === 'recap') && !run.misses.includes(item.han)) run.misses.push(item.han);
  recordAnswer(item.han, firstTry, earlier ? run.index : undefined);
}

function choose(index, button) {
  const card = currentCard();
  if (!card || run.hit || run.choices[index] === undefined) return;
  const { item, mode, lesson } = card;
  if (run.choices[index] !== correctChoice(card, run.slots)) {
    run.missed.add(index);
    button.classList.add('miss');
    $('feedback').textContent = mode === 'build'
      ? localize('Listen for the next sound.', '再听听，下一个字是什么？')
      : localize('Try another one. You can listen again!', '再试试，也可以点一下听发音。');
    $('clue-pinyin').hidden = false;
    checkpoint();
    return;
  }
  if (mode === 'build') {
    run.slots += run.choices[index];
    if (run.slots !== item.han) {
      run.missed = new Set(run.missed.size ? [-1] : []);
      checkpoint();
      renderScene(false, { keepAudio: true });
      scene.querySelector(`[data-pick="${index}"]`).focus({ preventScroll: true });
      return;
    }
  }
  run.hit = true;
  noteAnswer(item, !run.missed.size, lesson !== currentLesson());
  checkpoint();
  renderScene(false, { keepAudio: true });
  if (state.sound) hearCard();
  scene.querySelector('[data-action="next-item"]').focus({ preventScroll: true });
}

function nextItem() {
  if (!run.hit || !currentCard()) return;
  if (run.round + 1 === run[run.stage].length) {
    if (run.stage === run.stages.at(-1)) return complete();
    return advance();
  }
  run.round++;
  resetRound();
  checkpoint();
  renderScene();
  playStageCue();
}

function storyText() {
  return storyReadings(run.index).map(token => typeof token === 'string' ? token :
    `<button class="story-hanzi" data-say="${token.han}" data-py="${token.py}">${token.han}</button>`).join('');
}

function showStory() {
  const lesson = currentLesson();
  return chapter(localize('Read the story together', '一起读绘本'), `
    <div class="spread">
      <figure class="storybook-art" ${chapterLandscape(lesson)}>${sprite('car')}<span>${art(lesson.scene, lesson)}</span></figure>
      <article class="storybook-text" lang="zh-Hans"><h3>${lesson.title}</h3><p>${storyText()}</p></article>
    </div>
    <div class="panel-actions">${secondary(localize('Read the page aloud', '朗读整页'), 'read-story', 'sound')}${secondary(localize('Place stickers', '贴贴纸'), 'advance', 'book')}${primary(missionLabel(lesson), 'to-mission')}</div>`,
    localize('Pause at a highlighted character or word and let your child read it. Tap to hear it aloud.', '读到黄色的字或词时停一停，让孩子接着念。点一下就能听到它在故事里的读音。'));
}

function showStickers() {
  const lesson = currentLesson();
  const placed = new Set(run.placed);
  const stickerLabel = (kind) => kind === 'cat' ? stickerName(lesson) : localize('Cat car', '猫猫小车');
  const reward = `<div class="sticker-reward">
    <div class="sticker-reward-art" aria-hidden="true">${cat(lesson.cat)}</div>
    <div><h3 id="sticker-reward-title" tabindex="-1">${localize(
      `You earned the ${stickerName(lesson)} sticker!`, `获得「${stickerName(lesson)}」贴纸！`,
    )}</h3><p>${localize('Saved in your sticker book.', '已经收进贴纸册啦！')}</p></div>
  </div>`;
  return chapter(localize(`Place ${stickerName(lesson)} and the cat car`, `贴上${stickerName(lesson)}和它的小车`), `
    <div class="sticker-sheet">
      ${['cat', 'car'].map((item) => `<div class="sticker-space ${placed.has(item) ? 'stuck' : ''}" data-slot="${item}">
        ${item === 'cat' && run.index ? cat(lesson.cat) : sprite(item)}
        <span>${stickerLabel(item)}</span>
      </div>`).join('')}
    </div>
    ${placed.size === 2 ? `${reward}
      <div class="panel-actions">${primary(missionLabel(lesson), 'advance')}</div>` : `<div class="sticker-tray">
      ${['cat', 'car'].filter((item) => !placed.has(item)).map((item) => `<button class="pick-sticker" draggable="true" data-sticker="${item}" aria-label="${localize(`Place ${stickerLabel(item)}`, `贴上${stickerLabel(item)}`)}">
        ${item === 'cat' && run.index ? cat(lesson.cat) : sprite(item)}
      </button>`).join('')}
    </div>
    <p class="phase-copy">${localize('Tap each sticker or drag it to its outline.', '点贴纸，或者拖到上面的轮廓。')}</p>`}`,
    localize('Place both stickers, then help the cat with this stop’s mission.', '贴好两张贴纸，就可以帮小猫完成这一站的小任务。'));
}

function roadQuestions() {
  const lesson = currentLesson();
  const letters = lesson.words.map((word) => ({ ...word, alternatives: word.near.slice(0, 2) }));
  const words = lesson.phrases.map((item, i) => ({
    ...item,
    alternatives: lesson.phrases.filter((_, j) => i !== j).slice(0, 2).map(({ han }) => han),
  }));
  return [...letters, ...words];
}

function showDrive() {
  if (run.round === 6) {
    return chapter(localize('The cat reached the finish!', '猫猫到达终点啦！'), `
      ${rounds(6, 6)}<div class="finish-road">${sprite('car')}<span aria-hidden="true">🏁</span></div>
      <p class="phase-copy">${localize(`6 signs read · ${run.starred.length} / 6 stars`, `读过 6 块路牌 · 得到 ${run.starred.length} / 6 颗星星`)}</p>
      ${primary(localize('Review this stop', '本站复习'), 'begin-review')}`,
      localize('Collect the last paw prints together.', '一起集齐最后几枚爪印吧。'));
  }
  const label = [localize('Left lane', '左车道'), localize('Middle lane', '中间车道'), localize('Right lane', '右车道')];
  return chapter(localize('Drive the cat car and find the signs', '开猫猫小车，找到路牌'), `
    ${rounds(run.round, 6)}
    <div class="road ${run.driving && !run.stationary ? 'moving' : ''}" id="road">
      ${run.choices.map((han, i) => `<button data-lane="${i}" class="lane" aria-label="${label[i]} · ${han}"
        ${!run.driving || run.hit ? 'disabled' : ''}><span class="road-sign ${han.length > 2 ? 'is-long' : ''}" lang="zh-Hans">${han}</span></button>`).join('')}
      <span class="road-car" style="--lane:${run.lane}">${sprite('car')}</span>
    </div>
    <p class="phase-copy" id="road-status" role="status">${run.driving
      ? localize('Listen, then tap the lane with the matching sign.', '听清要找的字或词，再点它所在的车道。')
      : localize('Tap “Start” to hear the first sign.', '点「出发」，听听要找哪个字或词。')} · ★ ${run.starred.length}</p>
    <div class="panel-actions">${run.driving
      ? secondary(localize('Hear the sign again', '再听路牌'), 'hear-road', 'sound')
      : primary(localize('Start', '出发'), 'start-drive')}
      ${secondary(run.stationary ? localize('Turn on animation', '开启行驶动画') : localize('Turn off animation', '关闭行驶动画'), 'drive-mode')}</div>`,
    localize('Take your time. Picking the right sign on the first try earns a star.', '慢慢听，再选路牌。一次选对就能拿到星星。'));
}

function showMission() {
  if (run.legacyDrive) return showDrive();
  const lesson = currentLesson();
  const { title, content, tip } = renderMission(run.mission, {
    t: localize, art: value => art(value, lesson), cat: cat(lesson.cat), landscape: chapterLandscape(lesson),
    icon, primary, secondary,
    sticker: run.earnedSticker ? stickerName(lesson) : '',
    muted: !state.sound,
  });
  return chapter(title, content, tip);
}

function showFinish() {
  const lesson = currentLesson();
  const book = isBookEnd(run.index);
  const next = lessons[run.index + 1];
  const title = !next ? localize('You finished Cats Learn Chinese!', '猫猫学中文毕业啦！') :
    book ? localize(`${volumeName(volumes[lesson.volume])} complete!`, `${volumeName(volumes[lesson.volume])}读完啦！`) :
    localize(`${lessonName(lesson)} complete!`, `${lessonName(lesson)}探险完成！`);
  const words = vocabulary(lesson);
  for (const { item } of run.recap ?? []) {
    if (run.misses.includes(item.han) && !words.some(word => word.han === item.han)) words.push(item);
  }
  const hard = words.some(item => run.misses.includes(item.han));
  const replay = words.map(item => `<button data-say="${item.han}" data-py="${item.py}" class="${run.misses.includes(item.han) ? 'practice-again' : ''}">
    <strong lang="zh-Hans">${item.han}</strong>
    <span lang="zh-Latn">${item.py}</span>${icon('sound')}</button>`).join('');
  return `<div class="chapter finish-page">
    <div class="postcard" ${chapterLandscape(lesson)}>
      <div class="postcard-view">${book ? volumes[lesson.volume].lessons.map(item => cat(item.cat)).join('') : sprite('car')}
        <div class="finish-stamp">${icon('paw')}${stopName(run.index)}</div></div>
      <h2 id="scene-title" tabindex="-1">${title}</h2>
      <p>${hard ? localize('Tap the gold cards to practise those tricky words again.', '点金色的卡片，再听一次刚才有点难的字词。') :
        localize('Tap a card to hear it again.', '点点字卡，再听听它们的读音。')}</p>
      <div class="keepsakes">${replay}</div>${statusLine}
    </div>
    <div class="panel-actions">${secondary(localize('Map', '回地图'), 'home', 'home')}
      ${secondary(localize('Stickers', '贴纸册'), 'finish-album', 'book')}
      ${next ? primary(localize(`Next · ${lessonName(next)}`, `下一站 · ${lessonName(next)}`), 'continue-trip') : ''}</div>
  </div>`;
}

const renderers = {
  film: showFilm, discover: showDiscovery, practice: showCard, story: showStory, stickers: showStickers,
  drive: showMission, review: showCard, recap: showCard, finish: showFinish,
};

function renderScene(focus = true, { keepAudio = false } = {}) {
  if (!keepAudio) stopSpeech();
  clearTimeout(timer);
  if (currentCard()) run.choices ??= optionsFor(currentCard(), shuffle);
  if (run.stage === 'drive' && run.legacyDrive && run.round < 6 && !run.choices) {
    const item = roadQuestions()[run.round];
    run.choices = shuffle([item.han, ...item.alternatives]);
  }
  scene.innerHTML = renderers[run.stage]();
  if (focus) $('scene-title').focus({ preventScroll: true });
  if (focus) journey.scrollTop = 0;
  cleanupTracing = null;
  if ($('trace')) {
    const word = currentWord();
    cleanupTracing = setupTracing($('trace'), Math.min(run.stroke, word.strokes.length), (count) => {
      run.stroke = count;
      checkpoint();
      $('trace-count').textContent = traceProgress(count, word.strokes.length);
      if (count === word.strokes.length) {
        stopSpeech();
        $('trace-instruction').hidden = true;
        $('trace-actions').innerHTML = primary(localize('Back to cards', '回到字卡'), 'back-cards');
        $('trace-actions').querySelector('button').focus({ preventScroll: true });
      }
    });
  }
}

function playStageCue() {
  if (run.stage === 'film') playFilm();
  if (run.stage === 'discover' && (run.tracing !== null || !run.revealed.length)) hearInstructions();
  if (currentCard() && !run.hit && ['listen', 'build', 'gap'].includes(currentCard().mode) && state.sound) hearCard();
  if (run.stage === 'story') readStory();
  if (run.stage === 'stickers') hearInstructions();
  if (state.sound && run.stage === 'drive' && !run.legacyDrive && ['trail', 'lantern'].includes(run.mission.mode) && !missionFinished(run.mission)) {
    hearMissionWord(missionTarget(run.mission));
  }
  if (run.stage === 'drive' && run.legacyDrive && run.round < 6) {
    if (run.driving && !run.hit) hearRoad();
    else hearInstructions();
  }
}

function pinyinHint(word) {
  return localize(`Pinyin hint: ${word.py}`, `听音提示：${word.py}`);
}

function hearVocabulary(word, replayLabel) {
  playSceneAudio(wordTrack(word), word.han, replayLabel, { hint: pinyinHint(word) });
}

function placeSticker(kind) {
  if (run.stage !== 'stickers' || !['cat', 'car'].includes(kind) || run.placed.includes(kind)) return;
  const alreadyCollected = hasSticker(run.index);
  run.placed.push(kind);
  checkpoint();
  renderScene(false);
  if (!alreadyCollected && hasSticker(run.index)) {
    scene.querySelector('.sticker-reward').classList.add('celebrating');
    $('sticker-reward-title').focus();
    if (state.sound) {
      narration.src = '/audio/sticker-reward.wav';
      narration.play().catch(() => { /* The reward is shown even when audio cannot play. */ });
    }
    return;
  }
  scene.querySelector('.pick-sticker, [data-action="advance"]')?.focus({ preventScroll: true });
}

function hearRoad() {
  if (run.hit) return;
  const item = roadQuestions()[run.round];
  if (!item) return;
  const label = localize('Hear the sign again', '再听路牌');
  hearVocabulary(item, label);
}

function hearMissionWord(index) {
  const item = run.mission?.items[index];
  if (item) hearVocabulary(item, localize('Hear the clue', '听线索'));
}

function chooseMission(button) {
  if (run.stage !== 'drive' || run.legacyDrive) return;
  const { mission: action, missionIndex } = button.dataset;
  if (action === 'hear') {
    if (!state.sound) setSound(true);
    return hearMissionWord(Number(missionIndex));
  }

  const game = run.mission;
  const result = playMission(game, action, Number(missionIndex));
  const { answer } = result;
  if (answer) {
    for (const match of result.matches ?? [result]) noteAnswer(match.answer, match.firstTry);
    if (missionFinished(game)) {
      run.earnedSticker = !hasSticker(run.index);
      run.placed = ['cat', 'car'];
    }
  }
  checkpoint();
  renderScene(false, { keepAudio: !answer });

  const sameControl = `[data-mission="${action}"]${missionIndex === undefined ? '' : `[data-mission-index="${missionIndex}"]`}:enabled`;
  const nextControl = missionFinished(game) ? '[data-action="begin-review"]'
    : game.mode === 'memory' && game.flipped.length === 2 ? '[data-mission="reset"]'
    : game.mode === 'sort' && game.selected !== null && action === 'pick' ? '[data-mission="bin"]:enabled'
    : game.mode === 'pattern' && action === 'preview' && !game.preview ? '[data-mission="pick"]:enabled'
    : sameControl;
  const next = scene.querySelector(nextControl) ?? scene.querySelector('[data-mission="pick"]:enabled') ?? $('mission-status');
  next.focus({ preventScroll: true });

  if (answer && state.sound) {
    if (['trail', 'lantern'].includes(game.mode) && !missionFinished(game)) hearMissionWord(missionTarget(game));
    else hearVocabulary(answer, localize('Hear the word', '听词语'));
  }
}

function readStory() {
  playSceneAudio(storyTrack(currentLesson()), currentLesson().story, localize('Read the page aloud', '朗读整页'));
}

function startDrive() {
  run.driving = true;
  run.hit = false;
  renderScene(false);
  scene.querySelector('.lane')?.focus({ preventScroll: true });
  hearRoad();
}

function chooseLane(lane) {
  if (!run.driving || run.hit) return;
  const item = roadQuestions()[run.round];
  const target = item.han;
  run.lane = lane;
  scene.querySelector('.road-car').style.setProperty('--lane', lane);
  const button = scene.querySelector(`[data-lane="${lane}"]`);
  if (run.choices[lane] !== target) {
    run.missed.add(lane);
    scene.querySelector('.lane.miss')?.classList.remove('miss');
    button.classList.add('miss');
    $('road-status').textContent = localize('Listen again and try another lane.', '再听一遍，试试另一条车道。');
    return;
  }

  run.hit = true;
  $('road').classList.remove('moving');
  scene.querySelectorAll('[data-lane]').forEach((option) => { option.disabled = true; });
  scene.querySelector('[data-action="hear-road"]').disabled = true;
  button.classList.remove('miss');
  button.classList.add('hit');
  const firstTry = run.missed.size === 0;
  if (firstTry && !run.starred.includes(run.round)) run.starred.push(run.round);
  noteAnswer(item, firstTry);
  $('road-status').textContent = localize(`Right sign! · ★ ${run.starred.length}`, `读对了这块路牌！ · ★ ${run.starred.length}`);
  run.round++;
  checkpoint();
  timer = setTimeout(() => {
    resetRound();
    if (run.round === 6) renderScene();
    else startDrive();
  }, roadCueDelay(wordTrack(item)));
}

function complete() {
  if (run.index === state.completed.length) {
    state.completed.push(dayAfter());
    state.resume = null;
    save();
  }
  go('finish');
  renderMap();
}

$('open-book').addEventListener('click', () => {
  state.opened = true;
  save();
  showHome(true);
  window.scrollTo(0, 0);
  $('stop-' + nextStop())?.focus({ preventScroll: true });
});
$('brand-home').addEventListener('click', () => $('cover-back').click());
$('cover-back').addEventListener('click', () => {
  state.opened = false;
  save();
  showHome(false);
  $('open-book').focus();
});
for (const select of languageControls) {
  select.addEventListener('change', () => {
    state.language = select.value;
    save();
    $('notice').textContent = '';
    updateLanguage();
    if (state.opened) renderMap();
  });
}
function showShelf(visible) {
  $('shelf').hidden = !visible;
  $('browse-books').setAttribute('aria-expanded', visible);
}

function openVolume(index) {
  activeVolume = index;
  showShelf(false);
  renderMap();
}

$('departure').addEventListener('click', event => {
  const target = event.target.closest('[data-destination]');
  if (!target) return;
  const index = Number(target.dataset.destination);
  begin(index, true, availability(index) === 'done');
});
$('previous-book').addEventListener('click', () => openVolume(activeVolume - 1));
$('next-book').addEventListener('click', () => openVolume(activeVolume + 1));
$('browse-books').addEventListener('click', () => showShelf($('shelf').hidden));
$('stops').addEventListener('click', (event) => {
  const stop = event.target.closest('[data-stop]');
  if (!stop) return;
  const index = Number(stop.dataset.stop);
  if (availability(index) !== 'done') return begin(index);
  const lesson = lessons[index];
  showPanel(lessonName(lesson), `
    ${cat(lesson.cat)}<p class="reward-copy">${vocabulary(lesson).map(item => hanzi(item.han)).join(' · ')}</p>
    <div class="panel-actions">
      <button class="secondary" data-replay="${index}">${localize('Play again', '重新玩')}</button>
      <button class="primary" data-review="${index}">${localize('Jump to review', '直接复习')} ${icon('paw')}</button>
    </div>`, stop.id);
});
$('course-sections')?.addEventListener('click', (event) => {
  const button = event.target.closest('[data-course-section]');
  if (!button) return;
  const extension = courseSections[Number(button.dataset.courseSection)];
  if (Boolean(volumes[activeVolume].extension) === extension) return;
  const current = lessons[nextStop()].volume;
  activeVolume = Boolean(volumes[current].extension) === extension ? current :
    volumes.findIndex(volume => Boolean(volume.extension) === extension);
  renderMap();
  $(`route-${activeVolume}`).focus({ preventScroll: true });
});
$('routes').addEventListener('click', (event) => {
  const target = event.target.closest('[data-route]');
  if (!target) return;
  openVolume(Number(target.dataset.route));
  $('browse-books').focus({ preventScroll: true });
});
$('sound').addEventListener('click', () => {
  setSound(!state.sound);
  notify(state.sound ? localize('Sound is on.', '发音已开启。') : localize('Sound is off.', '发音已关闭。'));
});
$('album').addEventListener('click', showAlbum);
$('progress').addEventListener('click', showProgress);
const guide = $('guide');
guide.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  parentHeld = false;
  clearTimeout(parentTimer);
  parentTimer = setTimeout(() => {
    parentHeld = true;
    showGuide();
  }, 700);
});
for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
  guide.addEventListener(type, () => clearTimeout(parentTimer));
}
guide.addEventListener('click', (event) => {
  if (event.detail === 0) showGuide();
  else if (!parentHeld) notify(localize('Press and hold “Grown-ups” to open.', '请按住「家长角」打开。'));
});
panel.addEventListener('close', () => {
  if (panel.open) return;
  if (test) {
    stopSpeech();
    test = null;
  }
  if (!journey.open) $(panelReturn)?.focus({ preventScroll: true });
});
panel.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { action, replay, testChoice } = button.dataset;
  if (button.dataset.review !== undefined) return begin(Number(button.dataset.review), false, true);
  if (replay !== undefined) return begin(Number(replay), false);
  if (testChoice !== undefined) return selectTestChoice(button);
  switch (action) {
    case 'close-panel':
      panel.close();
      break;
    case 'show-progress':
      showProgress();
      break;
    case 'start-test':
      startTest();
      break;
    case 'hear-test':
      if (!state.sound) setSound(true);
      hearVocabulary(test.questions[test.index].answer, testListenLabel());
      break;
    case 'submit-test':
      submitTestAnswer();
      break;
  }
});

journey.addEventListener('close', () => {
  if (journey.open) return;
  let index = run?.index;
  if (run?.stage === 'finish' && index + 1 === state.completed.length) index = nextStop();
  if (lessons[index]) activeVolume = lessons[index].volume;
  clearTimeout(timer);
  stopSpeech();
  run = null;
  renderMap();
  if (!panel.open) $(`stop-${index}`)?.focus({ preventScroll: true });
});

scene.addEventListener('dragstart', (event) => {
  const kind = event.target.closest('[data-sticker]')?.dataset.sticker;
  if (kind) event.dataTransfer.setData('text/plain', kind);
});
scene.addEventListener('dragover', (event) => {
  if (run?.stage === 'stickers' && event.target.closest('[data-slot]')) event.preventDefault();
});
scene.addEventListener('drop', (event) => {
  const slot = event.target.closest('[data-slot]');
  if (!slot) return;
  event.preventDefault();
  const kind = event.dataTransfer.getData('text/plain');
  if (kind === slot.dataset.slot) placeSticker(kind);
});

scene.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || !run) return;
  const { action, pick, stage, say, sticker, lane } = button.dataset;
  if (button.dataset.mission) return chooseMission(button);
  if (button.dataset.reveal !== undefined) {
    const n = Number(button.dataset.reveal);
    if (!run.revealed.includes(n)) {
      run.revealed.push(n);
      checkpoint();
      renderScene(false);
      scene.querySelector(`[data-reveal="${n}"]`).focus({ preventScroll: true });
    } else if (!state.sound) setSound(true);
    return hearVocabulary(currentLesson().words[n], localize('Hear the character', '听这个字'));
  }
  if (button.dataset.trace !== undefined) {
    run.tracing = Number(button.dataset.trace);
    run.stroke = 0;
    checkpoint();
    renderScene();
    return playTraceGuide();
  }
  if (pick !== undefined) return choose(Number(pick), button);
  if (sticker) return placeSticker(sticker);
  if (lane !== undefined) return chooseLane(Number(lane));
  if (stage && stage !== run.stage && run.stages.includes(stage) && run.stages.indexOf(stage) <= run.visited) return go(stage);
  const playsAudio = say || action?.startsWith('hear-') ||
    ['play-film', 'read-story', 'start-drive'].includes(action);
  if (playsAudio && !state.sound) setSound(true);
  if (say) return hearVocabulary({ han: say, py: button.dataset.py }, say);
  switch (action) {
    case 'home':
      journey.close();
      break;
    case 'toggle-sound':
      setSound(!state.sound);
      if (currentCard() || (run.stage === 'drive' && !run.legacyDrive)) {
        renderScene(false);
        scene.querySelector('[data-action="toggle-sound"]').focus({ preventScroll: true });
      }
      if (state.sound) playStageCue();
      break;
    case 'advance':
      advance();
      break;
    case 'play-film':
      playFilm();
      break;
    case 'back-cards':
      go('discover');
      break;
    case 'to-mission':
      go('drive');
      break;
    case 'hear-instructions':
      hearInstructions();
      break;
    case 'hear-trace':
      playTraceGuide();
      break;
    case 'demo-stroke':
      cleanupTracing?.();
      break;
    case 'hear-word':
      hearVocabulary(currentWord(), localize('Listen again', '再听一遍'));
      break;
    case 'hear-card':
      hearCard();
      break;
    case 'show-hint':
      $('clue-pinyin').hidden = false;
      $('feedback').innerHTML = `${hanzi(currentCard().item.han)} · ${currentCard().item.py}`;
      button.hidden = true;
      break;
    case 'next-item':
      nextItem();
      break;
    case 'clear-build':
      run.slots = '';
      checkpoint();
      renderScene();
      if (state.sound) hearCard();
      break;
    case 'read-story':
      readStory();
      break;
    case 'start-drive':
      startDrive();
      break;
    case 'hear-road':
      hearRoad();
      break;
    case 'hear-mission-line': {
      const line = run.mission.lines[missionTarget(run.mission)];
      speak(line.replace('＿', '……'));
      break;
    }
    case 'drive-mode': {
      run.stationary = !run.stationary;
      $('road').classList.toggle('moving', run.driving && !run.stationary && !run.hit);
      button.textContent = run.stationary
        ? localize('Turn on animation', '开启行驶动画') : localize('Turn off animation', '关闭行驶动画');
      break;
    }
    case 'begin-review':
      if (run.legacyDrive ? run.round === 6 : missionFinished(run.mission)) go('review');
      break;
    case 'continue-trip':
      begin(run.index + 1);
      break;
    case 'finish-album':
      journey.close();
      showAlbum();
      break;
  }
});

window.addEventListener('focus', () => {
  if (!journey.open && state.opened) renderMap();
});
updateLanguage();
showHome(state.opened);
