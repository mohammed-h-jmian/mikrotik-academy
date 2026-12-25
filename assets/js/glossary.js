// القاموس: الصفحة، ولعبة الحفظ، وشرح الكلمات داخل الدروس.
import { $, $$, esc, shuffle, toast } from './util.js';
import { state, studied } from './state.js';
import { lessons, terms } from './content.js';
import { pageHead } from './layout.js';

/** عبارة إنجليزية متصلة مثل Make Static، تبقى مرتبة حتى لو صارت كلمة منها زرًا. */
const LATIN = /[A-Za-z](?:[^\u0600-\u06FF()\n]*[A-Za-z0-9])?/g;
const filter = { text: '', topic: '' };
let card = null, pattern = null, lookup = null, opener = null;

const escapePattern = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** الدرس الذي يشرح الكلمة: من المقدمة أولًا، ثم درس عنوانه يذكرها، ثم درس يعرّفها ويكررها. وإلا بلا رابط. */
function lessonFor(term) {
  if (term.lesson === undefined) {
    const word = `(?<![\\w-])${escapePattern(term.en)}(?![\\w-])`, any = new RegExp(word, 'gi');
    const defined = new RegExp(`\\*\\*[^*\\n]*${word}[^*\\n]*\\*\\*|^#+ .*${word}`, 'im');
    const uses = lessons.map(lesson => ({ lesson, text: lesson.body.join('\n') })).map(use => ({ ...use, times: use.text.match(any)?.length || 0, title: use.lesson.title.search(any) >= 0 }));
    const basics = uses.filter(use => use.lesson.stage === 0);
    term.lesson = (basics.find(use => use.title || defined.test(use.text)) || basics.find(use => use.times)
      || uses.find(use => use.title) || uses.find(use => use.times >= 3 && defined.test(use.text)))?.lesson ?? null;
  }
  return term.lesson;
}

function lessonLink(term) {
  const lesson = lessonFor(term);
  return lesson && !location.hash.startsWith(`#/lesson/${lesson.id}`) ? `<a href="#/lesson/${lesson.id}">في درس: ${esc(lesson.title)}</a>` : '';
}

const termRow = term =>`<div class="term-row">
  <div><b class="ltr">${esc(term.en)}</b><small>${esc(term.say)}</small></div>
  <div><strong>${esc(term.ar)}</strong><p>${esc(term.about)}</p>${lessonLink(term)}</div>
  <button type="button" data-action="say" data-id="${esc(term.en)}" aria-label="اسمع نطق ${esc(term.en)}">اسمع</button></div>`;

export const findTerms = text => terms.filter(t => `${t.en} ${t.say} ${t.ar}`.toLowerCase().includes(text));

function termList() {
  const text = filter.text.trim().toLowerCase();
  const found = terms.filter(t => (!filter.topic || t.topic === filter.topic) && `${t.en} ${t.say} ${t.ar} ${t.about}`.toLowerCase().includes(text));
  if (!found.length) return '<p>لا توجد هذه الكلمة. جرّب كتابتها بالإنجليزي أو جزءًا منها.</p>';
  if (text) {
    const exact = t => Number(t.en.toLowerCase() === text);
    return found.sort((a, b) => exact(b) - exact(a)).map(termRow).join('');
  }
  let topic = '';
  return found.map(t => (t.topic !== topic ? `<h2>${esc(topic = t.topic)}</h2>` : '') + termRow(t)).join('');
}

function quizCard() {
  const [answer] = shuffle(terms.filter(t => !state.gl[t.en]));
  if (!answer) return '<p>حفظت كل كلمات القاموس. ممتاز.</p>';
  const others = shuffle(terms.filter(t => t.topic === answer.topic && t !== answer)).slice(0, 2);
  card = { answer, options: shuffle([answer, ...others]) };
  return `<p>ما معنى <b class="ltr quiz-word">${esc(answer.en)}</b> <small>${esc(answer.say)}</small></p>
    ${card.options.map((t, i) => `<button type="button" class="option" data-action="word" data-id="${i}">${esc(t.ar)}</button>`).join('')}
    <div id="wordResult" aria-live="polite"></div>`;
}

const learned = () => `حفظت ${terms.filter(t => state.gl[t.en]).length} من ${terms.length}`;

export function glossaryPage(word = '') {
  Object.assign(filter, { text: word, topic: '' });
  const topics = [...new Set(terms.map(t => t.topic))];
  return {
    html: `${pageHead('قاموس الشبكات', 'كل كلمة بالإنجليزي، ونطقها بحروف عربية، ومعناها، وشرح بسيط لها.')}
      <section class="band with-aside glossary"><div>
        <div class="filters"><input type="search" data-input="term-search" value="${esc(word)}" placeholder="ابحث بالعربي أو الإنجليزي" aria-label="ابحث في القاموس">
        <select data-input="term-topic" aria-label="الموضوع"><option value="">كل المواضيع</option>${topics.map(t => `<option>${esc(t)}</option>`).join('')}</select></div>
        <div id="termList">${termList()}</div></div>
      <aside class="panel" data-file="memorize.sh"><h2>احفظ الكلمات</h2><p id="learned">${learned()}</p><div id="wordCard">${quizCard()}</div>
        <button type="button" data-action="next-word">كلمة أخرى</button></aside></section>`
  };
}

/** يجعل أول ظهور لكل كلمة معروفة قابلًا للضغط. */
export function annotate(root) {
  if (!pattern) {
    lookup = new Map(terms.map(t => [t.en.toLowerCase(), t]));
    const names = terms.map(t => escapePattern(t.en)).sort((a, b) => b.length - a.length);
    pattern = new RegExp(`(?<![\\w-])(${names.join('|')})(?![\\w-])`, 'gi');
  }
  const seen = new Set(), nodes = [];
  for (const block of $$('.prose', root)) {
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      if (!walker.currentNode.parentElement.closest('code,pre,a,button,h2,h3,.diagram')) nodes.push(walker.currentNode);
    }
  }
  for (const node of nodes) {
    const fresh = [...node.data.matchAll(pattern)].filter(m => !seen.has(m[0].toLowerCase()) && seen.add(m[0].toLowerCase()));
    if (!fresh.length) continue;
    const fragment = document.createDocumentFragment();
    const phrases = [...node.data.matchAll(LATIN)].map(m => [m.index, m.index + m[0].length]);
    let from = 0, phrase = null, end = 0;
    const closePhrase = () => {
      if (phrase) phrase.append(node.data.slice(from, end));
      if (phrase) from = end;
      phrase = null;
    };
    for (const match of fresh) {
      const stop = match.index + match[0].length;
      if (phrase && match.index >= end) closePhrase();
      if (!phrase) {
        const [start, finish] = phrases.find(([a, b]) => a <= match.index && b >= stop) || [match.index, stop];
        fragment.append(node.data.slice(from, start), phrase = document.createElement('bdi'));
        phrase.dir = 'ltr';
        [from, end] = [start, finish];
      }
      const button = document.createElement('button');
      Object.assign(button, { type: 'button', className: 'term', textContent: match[0] });
      Object.assign(button.dataset, { action: 'term', id: match[0].toLowerCase() });
      phrase.append(node.data.slice(from, match.index), button);
      from = stop;
    }
    closePhrase();
    fragment.append(node.data.slice(from));
    node.replaceWith(fragment);
  }
}

export function closeTip(returnFocus = false) {
  if ($('#tip').hidden) return;
  $('#tip').hidden = true;
  if (returnFocus && opener?.isConnected) opener.focus();
}

function speak(text) {
  if (!('speechSynthesis' in window)) return toast('المتصفح لا يدعم النطق');
  const speech = new SpeechSynthesisUtterance(text);
  const voice = speechSynthesis.getVoices().find(v => v.lang.startsWith('en'));
  if (voice) speech.voice = voice;
  speech.lang = 'en-US';
  speech.rate = 0.85;
  speechSynthesis.cancel();
  speechSynthesis.speak(speech);
}

export const actions = {
  say: button => speak(button.dataset.id),
  term(button) {
    opener = button;
    $('#tipBody').innerHTML = termRow(lookup.get(button.dataset.id));
    $('#tip').hidden = false;
    $('#tip [data-action="close-tip"]').focus({ preventScroll: true });
  },
  'close-tip': () => closeTip(true),
  word(button) {
    const right = card.options[button.dataset.id] === card.answer;
    $$('#wordCard .option').forEach((option, i) => {
      option.disabled = true;
      if (card.options[i] === card.answer) option.classList.add('right');
      else if (option === button) option.classList.add('wrong');
    });
    if (right) state.gl[card.answer.en] = 1;
    studied();
    $('#wordResult').innerHTML = `<p class="why"><strong>${right ? 'صحيح.' : 'ليست هذه.'}</strong> ${esc(card.answer.about)}</p>`;
    $('#learned').textContent = learned();
  },
  'next-word': () => { $('#wordCard').innerHTML = quizCard(); }
};

const refresh = () => { $('#termList').innerHTML = termList(); };
export const inputs = {
  'term-search': field => { filter.text = field.value; refresh(); },
  'term-topic': field => { filter.topic = field.value; refresh(); }
};
