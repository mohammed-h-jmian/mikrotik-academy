// الصفحة الرئيسية: رحلة داخل عالم الشبكات، ثم خطة اليوم.
import { $, $$, esc, plural } from './util.js';
import { save, state, streak } from './state.js';
import { doneIn, isDone, lessons, lessonsOf, nextLesson, stages } from './content.js';
import { accentTitle, meter, prompt } from './layout.js';

const LEVELS = [
  ['zero', 'لا أعرف شيئًا عن الشبكات', 'نبدأ من: ما هي الشبكة؟'],
  ['basic', 'أعرف ما هو IP والراوتر', 'نبدأ من: أول راوتر MikroTik'],
  ['pro', 'أعمل في الشبكات', 'اختر أي محطة مباشرة']
];

const levelPicker = () => `<p class="ask">ما مستواك الآن؟</p><div class="levels">${LEVELS.map(([id, title, text]) =>
  `<button type="button" data-action="level" data-id="${id}"><b>${title}</b><small>${text}</small></button>`).join('')}</div>`;

function resume() {
  const next = nextLesson(), started = Object.keys(state.done).length;
  if (!next) return '<div class="actions"><a class="btn main" href="#/exam/final">أنهيت كل الدروس، ادخل الامتحان النهائي</a></div>';
  return `<p class="ask">خطوتك القادمة</p><a class="btn main big" href="#/lesson/${next.id}">${started ? 'أكمل' : 'ابدأ'}: ${esc(next.title)}</a>
    <p class="hint">${next.minutes} دقيقة، من مرحلة ${stages[next.stage].title}. <button type="button" class="link" data-action="level" data-id="">غيّر مستواي</button></p>`;
}

function stageStatus(stage) {
  const total = lessonsOf(stage).length, done = doneIn(stage);
  if (done === total) return 'done';
  return nextLesson()?.stage === stage ? 'current' : 'later';
}

function stationCard(stage) {
  const { title, plain } = stages[stage], total = lessonsOf(stage).length, done = doneIn(stage), status = stageStatus(stage);
  return `<section class="scene" id="station-${stage}" aria-label="${title}"><div class="card ${status}" data-file="stage-${stage}.rsc">
    <p class="where">${stage ? `المرحلة ${stage} من ${stages.length - 1}` : 'نقطة البداية'}${status === 'current' ? '<span class="tag now">أنت هنا</span>' : status === 'done' ? '<span class="tag done">مكتملة</span>' : ''}</p>
    <h2>${accentTitle(title)}</h2><p>${plain}</p>${meter(done, total)}<small>${done} من ${plural(total, 'درس', 'درسين', 'دروس', 'درسًا')}</small>
    <div class="actions"><a class="btn ${status === 'current' ? 'main' : ''}" href="#/stage/${stage}">${done ? 'تابع المرحلة' : 'ادخل المحطة'}</a></div></div></section>`;
}

function todayBand() {
  const left = lessons.filter(l => !isDone(l)), start = nextLesson(), upcoming = left.slice(Math.max(0, left.indexOf(start))).slice(0, state.pace);
  const days = Math.ceil(left.length / state.pace), names = ['درس واحد', 'درسان', '3 دروس', '4 دروس'];
  return `<section class="band soft" id="today"><div class="two">
    <div><h2>خطة <em>اليوم</em></h2><ul class="today">${upcoming.map(l => `<li><a href="#/lesson/${l.id}"><span>${esc(l.title)}</span><small>${l.minutes} دقيقة</small></a></li>`).join('') || '<li>لا دروس متبقية.</li>'}</ul></div>
    <div><h2>وتيرتك</h2><label for="pace">كم درسًا في اليوم؟</label>
      <select id="pace" data-input="pace">${names.map((name, i) => `<option value="${i + 1}" ${i + 1 === state.pace ? 'selected' : ''}>${name}</option>`).join('')}</select>
      <p>${left.length ? `باقي <strong>${plural(left.length, 'درس واحد', 'درسان', 'دروس', 'درسًا')}</strong>، تنهيها خلال <strong>${plural(days, 'يوم واحد', 'يومين', 'أيام', 'يومًا')}</strong>.` : 'أنهيت كل الدروس.'}
      ${streak() ? `درست ${plural(streak(), 'يومًا واحدًا', 'يومين', 'أيام', 'يومًا')} على التوالي.` : ''}</p></div></div></section>`;
}

export function homePage() {
  const html = `<div class="world" id="world">
      <div class="world-view"><div class="wordmark" aria-hidden="true"><span>mj</span><span class="outline">mian</span></div><nav class="stops" aria-label="محطات الرحلة">${['البداية', ...stages.map(s => s.title)].map((title, i) =>
        `<button type="button" data-action="fly" data-id="${i}"><span>${title}</span></button>`).join('')}</nav></div>
      <div class="scenes"><section class="scene" aria-label="البداية"><div class="card hero" data-file="terminal">${prompt('./start')}<h1><span>ادخل عالم</span> <em>الشبكات</em></h1>
        <p class="lead">${plural(stages.length, 'محطة', 'محطتان', 'محطات', 'محطة')} على طريق واحد، من هاتفك وراوتر البيت حتى الأبراج ومراكز البيانات. انزل بالصفحة وسافر بينها.</p>
        <div id="start">${state.level || Object.keys(state.done).length ? resume() : levelPicker()}</div><p class="hint"><a href="#/stages">أو شاهد كل المراحل في قائمة واحدة</a></p></div></section>
      ${stages.map((_, i) => stationCard(i)).join('')}</div></div>
    ${todayBand()}
    <section class="band"><h2>كيف تتعلم <em>هنا؟</em></h2><ol class="how">
      <li><b>اقرأ</b><p>درس قصير بأمثلة من الحياة. أي كلمة تحتها نقاط، اضغط عليها لتعرف معناها.</p></li>
      <li><b>جاوب</b><p>ثلاثة أسئلة سريعة تكشف لك هل فهمت أم تحتاج إعادة.</p></li>
      <li><b>طبّق</b><p>تجربة بيدك، ثم تنسخ إجابتك وتلصقها عند Claude ليصحح لك.</p></li></ol>
      <div class="actions"><a class="btn" href="#/stages">كل المراحل</a><a class="btn" href="#/devices">تعرّف على الأجهزة ثلاثية الأبعاد</a><a class="btn" href="#/glossary">افتح القاموس</a></div></section>`;
  return { html, mount: mountWorld };
}

/** موقعنا في الرحلة: 0 للنظرة العامة، ثم محطة لكل مرحلة، مع كسور بينها. */
function journeyProgress(scenes) {
  const middle = innerHeight / 2, centers = scenes.map(s => { const r = s.getBoundingClientRect(); return r.top + r.height / 2; });
  if (middle <= centers[0]) return 0;
  const next = centers.findIndex(c => c > middle);
  if (next < 0) return scenes.length - 1;
  return next - 1 + (middle - centers[next - 1]) / (centers[next] - centers[next - 1]);
}

function mountWorld() {
  const container = $('.world-view'), scenes = $$('.scene'), stops = $$('.stops button'), wordmark = $('.wordmark');
  let cleanup, cancelled = false;
  const getProgress = () => journeyProgress(scenes);
  const markStop = () => {
    const progress = getProgress(), current = Math.round(progress);
    wordmark.style.opacity = Math.max(0, 1 - progress * 2.5);
    stops.forEach((stop, i) => i === current ? stop.setAttribute('aria-current', 'step') : stop.removeAttribute('aria-current'));
  };
  addEventListener('scroll', markStop, { passive: true });
  markStop();
  Promise.all([import('./3d/world.js'), document.fonts?.load('700 48px Changa', 'شبكة').catch(() => {})])
    .then(([{ createWorld }]) => {
      if (cancelled) return;
      cleanup = createWorld(container, {
        titles: stages.map((s, i) => i ? `${i}. ${s.title}` : s.title),
        status: stages.map((_, i) => stageStatus(i)),
        getProgress,
        onSelect: stage => { location.hash = `#/stage/${stage}`; }
      });
      container.classList.add('ready');
    })
    .catch(error => { console.warn('العرض ثلاثي الأبعاد غير متاح:', error); });
  return () => {
    cancelled = true;
    removeEventListener('scroll', markStop);
    cleanup?.();
  };
}

const flyTo = index => $$('.scene')[index]?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });

export const actions = {
  fly: button => flyTo(Number(button.dataset.id)),
  level(button) {
    state.level = button.dataset.id;
    save();
    $('#start').innerHTML = state.level ? resume() : levelPicker();
  }
};

export const inputs = {
  pace(field) {
    state.pace = Number(field.value);
    save();
    $('#today').outerHTML = todayBand();
    $('#pace').focus({ preventScroll: true });
  }
};
