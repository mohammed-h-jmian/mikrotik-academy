// نقطة البداية: تحميل المحتوى، والتنقل بين الصفحات، وتوزيع الأحداث.
import { $, $$, copyText, esc } from './util.js';
import { save, state } from './state.js';
import { lessons, loadContent } from './content.js';
import * as home from './home.js';
import * as lesson from './lesson.js';
import * as devices from './devices-page.js';
import * as glossary from './glossary.js';
import * as practice from './practice.js';
import * as quiz from './quiz.js';
import * as review from './review.js';
import * as tools from './tools.js';
import * as winbox from './winbox.js';
import { startRain } from './rain.js';
import { pageHead } from './layout.js';

const SITE = 'mjmian', TAGLINE = 'أكاديمية مايكروتيك';

const pages = {
  '': home.homePage,
  stages: lesson.stagesPage,
  stage: lesson.stagePage,
  lesson: lesson.lessonPage,
  devices: devices.devicesPage,
  glossary: glossary.glossaryPage,
  practice: practice.practicePage,
  labs: practice.labsPage,
  projects: practice.projectsPage,
  project: practice.projectPage,
  interview: practice.interviewPage,
  mock: practice.mockPage,
  ref: practice.referencePage,
  progress: practice.progressPage,
  exam: quiz.examPage,
  tools: tools.toolsPage,
  winbox: winbox.winboxPage
};

/** أي رابط في القائمة يُضاء لكل صفحة. */
const section = name => ['', 'stages', 'stage', 'lesson'].includes(name) ? '' : ['devices', 'glossary', 'winbox'].includes(name) ? name : 'practice';

const missingPage = () => ({ html: `${pageHead('هذه الصفحة غير موجودة', 'ربما تغيّر الرابط أو كُتب ناقصًا. اختر من هنا:', { back: [['الرحلة', '#/']] })}
  <section class="band"><div class="actions"><a class="btn main" href="#/stages">كل المراحل</a><a class="btn" href="#/practice">تدرّب</a><a class="btn" href="#/glossary">القاموس</a></div></section>` });

let unmount = null;
/** مكان القراءة في كل صفحة زرتها، حتى يعيدك زر الرجوع إليه. */
const positions = [];
let entry = null;
history.scrollRestoration = 'manual';

function route() {
  if (location.hash && !location.hash.startsWith('#/')) return;
  const [name, ...parameters] = decodeURIComponent(location.hash.slice(2)).split('/');
  if (entry !== null) positions[entry] = scrollY;
  entry = history.state?.entry ?? null;
  const returning = entry !== null && entry in positions;
  if (entry === null) history.replaceState({ entry: entry = positions.push(0) - 1 }, '');
  const known = Object.hasOwn(pages, name), page = (known && pages[name](...parameters)) || missingPage();
  const main = $('#main');
  glossary.closeTip();
  unmount?.();
  main.innerHTML = page.html;
  const title = page.title ?? (name && $('h1', main)?.textContent);
  document.title = title ? `${title} | ${SITE}` : `${SITE} | ${TAGLINE}`;
  $$('#nav a').forEach(link => {
    if (link.getAttribute('href') === `#/${section(known ? name : '')}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  scrollTo(0, 0);
  unmount = page.mount?.(main) || null;
  if (returning) scrollTo(0, positions[entry]);
}

/* ---------- البحث والمظهر ---------- */
function search(text) {
  const query = text.trim().toLowerCase();
  if (query.length < 2) return '';
  const words = glossary.findTerms(query).slice(0, 4).map(t =>
    `<a href="#/glossary/${encodeURIComponent(t.en)}"><strong>${esc(t.en)}: ${esc(t.ar)}</strong><small>من القاموس. ${esc(t.about)}</small></a>`);
  const windows = winbox.findTabs(query).slice(0, 5).map(winbox.tabResult);
  const found = lessons.map(l => {
    const body = l.body.join(' '), at = body.toLowerCase().indexOf(query), inTitle = `${l.title} ${l.goal}`.toLowerCase().includes(query);
    return { l, rank: inTitle ? 2 : at >= 0 ? 1 : 0, excerpt: at >= 0 ? body.slice(Math.max(0, at - 40), at + 90) : l.goal };
  }).filter(r => r.rank).sort((a, b) => b.rank - a.rank)
    .map(({ l, excerpt }) => `<a href="#/lesson/${l.id}"><strong>${esc(l.title)}</strong><small>${esc(excerpt.replace(/\]\([^)]*\)?|[`*#|>[]/g, ''))}</small></a>`);
  return [...words, ...windows, ...found].join('') || '<p>لا نتيجة.</p>';
}

function applyTheme() {
  const theme = state.theme || 'dark';
  document.documentElement.dataset.theme = theme;
  $('#themeButton').textContent = theme === 'dark' ? 'نهار' : 'ليل';
  dispatchEvent(new Event('themechange'));
}

/* ---------- الأحداث: كل زر يحمل data-action، وكل حقل يحمل data-input ---------- */
const actions = {
  'copy-code': button => copyText($('pre', button.parentNode).textContent),
  search: () => { $('#search').showModal(); $('#search input').focus(); },
  theme() {
    state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    save();
    applyTheme();
  }
};
const inputs = { search: field => { $('#searchResults').innerHTML = search(field.value); } };
for (const module of [home, lesson, devices, glossary, practice, quiz, review, tools, winbox]) {
  Object.assign(actions, module.actions);
  Object.assign(inputs, module.inputs);
}

document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (button?.dataset.action !== 'term' && !event.target.closest('#tip')) glossary.closeTip();
  if (button) actions[button.dataset.action]?.(button);
  if (event.target.closest('#searchResults a')) $('#search').close();
});
document.addEventListener('input', event => inputs[event.target.dataset.input]?.(event.target));
document.addEventListener('keydown', event => {
  const drill = event.key === 'Enter' && event.target.closest?.('.drill input');
  if (drill) $('[data-action="check-drill"]', drill.closest('.drill')).click();
  if (event.key === 'Escape') glossary.closeTip(true);
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !$('#search').open) {
    event.preventDefault();
    actions.search();
  }
});

applyTheme();
startRain();
try {
  await loadContent();
  addEventListener('hashchange', route);
  route();
} catch (error) {
  console.error(error);
  $('#main').innerHTML = `<section class="band"><h1>تعذّر تحميل الدروس</h1><p>تأكد من اتصالك بالإنترنت ثم حدّث الصفحة. التفاصيل: ${esc(error.message)}</p><div class="actions"><button class="main" type="button" onclick="location.reload()">حدّث الصفحة</button></div></section>`;
}
