// صفحة كل المراحل، وصفحة المرحلة، وصفحة الدرس المقسّم إلى خطوات.
import { $, $$, esc, plural, toast } from './util.js';
import { dayKey, state, studied } from './state.js';
import { doneIn, isDone, lessons, lessonsOf, nextLesson, projects, stages } from './content.js';
import { inline, markdown } from './markdown.js';
import { meter, modelHead, mountModel, pageHead, pager, showCurrent, sideNav } from './layout.js';
import { bestScore, drillView, PASS, questionView } from './quiz.js';
import { answerBox, registerTask } from './review.js';
import { annotate } from './glossary.js';
import { lessonTabs } from './winbox.js';

/** الدروس التي لها جهاز يستحق أن يُرى. */
const LESSON_MODELS = {
  'n-what': 'homeRouter', 'n-dev': 'router', 'n-cab': 'rj45', 'n-mac': 'switch24', 'n-nat': 'homeRouter', 'n-air': 'accessPoint',
  intro: 'router', bridge0: 'router', l2: 'switch24', vlan1: 'switch24', bond: 'sfp', pppoe: 'rack', wifi: 'accessPoint',
  ptp: 'liteBeam', capsman: 'accessPoint', monitor: 'server', ha: 'rack',
  'a-cloud': 'homeRouter', 'a-offload': 'switch24', 'a-mstp': 'switch24', 'a-dot1x': 'rj45', 'a-mlag': 'switch24', 'a-lte': 'tower', 'a-cont': 'router',
  'a-aaa': 'server', 'a-flow': 'server', 'a-vrf': 'router', 'a-mpls': 'rack', 'a-gpon': 'sfp'
};

const HOME = ['الرحلة', '#/'], STAGES = ['كل المراحل', '#/stages'];
const stageName = stage => stage ? `المرحلة ${stage}` : 'نقطة البداية';
const lessonCount = n => plural(n, 'درس واحد', 'درسان', 'دروس', 'درسًا');

/** صف في مسار: دائرة برقم أو علامة، وعنوان، وشرح، ومعلومة أو زر. */
const pathRow = ({ href, status, mark, title, text, note }) =>
  `<li class="${status}"><a href="${href}"><b>${status === 'done' ? '✓' : mark}</b><div><h3>${esc(title)}</h3><p>${esc(text)}</p></div>
    ${status === 'current' ? '<span class="btn main">ابدأ من هنا</span>' : `<small>${note}</small>`}</a></li>`;

export function stagesPage() {
  const here = nextLesson()?.stage;
  const rows = stages.map(({ title, plain }, i) => {
    const total = lessonsOf(i).length, done = doneIn(i);
    return pathRow({ href: `#/stage/${i}`, status: done === total ? 'done' : i === here ? 'current' : '', mark: i, title, text: plain, note: done ? `${done} من ${total}` : lessonCount(total) });
  });
  return { html: `${pageHead('كل المراحل', `${lessonCount(lessons.length)} مرتبة، وكل مرحلة تبني على التي قبلها. أنهيت ${lessons.filter(isDone).length} حتى الآن.`, { back: [HOME] })}
    <section class="band"><ol class="path">${rows.join('')}</ol></section>` };
}

/* ---------- المرحلة ---------- */
const stageLink = (stage, label) => stages[stage] && { href: `#/stage/${stage}`, label, title: stages[stage].title };

function stageAside(stage, total) {
  const done = doneIn(stage), best = bestScore(stage), complete = done === total, passed = best >= PASS;
  const tasks = projects.filter(p => p.stage === stage)
    .map(p => `<li><a href="#/project/${p.id}"><span>تكليف: ${esc(p.title)}</span><small>${state.lab[p.id]?.ok ? 'منجز' : esc(p.duration)}</small></a></li>`);
  const next = !complete ? '' : !passed ? `<a class="btn main" href="#/exam/${stage}">ادخل اختبار المرحلة</a>`
    : stages[stage + 1] ? `<a class="btn main" href="#/stage/${stage + 1}">إلى المرحلة التالية</a>` : '<a class="btn main" href="#/exam/final">الامتحان النهائي</a>';
  return `<aside class="panel" data-file="stage-${stage}.log"><h2>${complete ? 'أنهيت الدروس' : 'تقدّمك'}</h2>
    <p>${done} من ${lessonCount(total)}</p>${meter(done, total)}${next && `<div class="actions">${next}</div>`}
    <h2>بعد الدروس</h2><ul class="today"><li><a href="#/exam/${stage}"><span>اختبار المرحلة</span><small>${best === null ? 'لم تجرّبه بعد' : `أفضل نتيجة ${best}%`}</small></a></li>${tasks.join('')}</ul></aside>`;
}

export function stagePage(key) {
  const stage = Number(key), info = stages[key];
  if (!info) return null;
  const list = lessonsOf(stage), next = nextLesson(), here = next?.stage === stage ? next : list.find(l => !isDone(l));
  const steps = list.map((lesson, i) => pathRow({
    href: `#/lesson/${lesson.id}`, status: isDone(lesson) ? 'done' : lesson === here ? 'current' : '', mark: i + 1, title: lesson.title, text: lesson.goal, note: `${lesson.minutes} دقيقة`
  }));
  return {
    title: info.title,
    html: `${modelHead({ title: info.title, lead: info.plain, back: [HOME, STAGES, [stageName(stage)]], model: info.model })}
      <section class="band with-aside"><div><ol class="path">${steps.join('')}</ol>
      ${pager(stageLink(stage - 1, 'المرحلة السابقة'), stageLink(stage + 1, 'المرحلة التالية'))}</div>${stageAside(stage, list.length)}</section>`,
    mount: () => mountModel($('#headModel'), { model: info.model })
  };
}

/* ---------- الدرس ---------- */
function needsLine(lesson) {
  if (!lesson.needs.length) return '';
  const links = lesson.needs.map(l => `<a href="#/lesson/${l.id}">${isDone(l) ? '✓ ' : ''}${esc(l.title)}</a>`);
  return `<p class="needs"><strong>قبل هذا الدرس:</strong> ${links.join('')}</p>`;
}

function lessonSteps(lesson) {
  const steps = [
    { id: 'read', name: 'اقرأ', html: `${needsLine(lesson)}<div class="prose">${markdown(lesson.body.join('\n'))}</div>${lessonTabs(lesson)}` },
    { id: 'quiz', name: 'جاوب', html: `<h2>هل وصلت الفكرة؟</h2>${lesson.questions.map(questionView).join('')}` }
  ];
  if (lesson.lab) {
    registerTask(lesson.id, 'مختبر', `${lesson.title}: ${lesson.lab.title}`, `${lesson.lab.body.join('\n')}\nالتحقق: ${lesson.lab.checks.join(' / ')}`);
    steps.push({ id: 'lab', name: 'طبّق', html: `<h2>${esc(lesson.lab.title)}</h2><div class="prose">${markdown(lesson.lab.body.join('\n'))}
      <h3>كيف تتأكد أنه نجح</h3><ul>${lesson.lab.checks.map(c => `<li>${inline(c)}</li>`).join('')}</ul></div>${answerBox(lesson.id)}` });
  }
  if (lesson.drills.length) steps.push({ id: 'type', name: 'اكتب الأمر', html: `<h2>اكتب الأمر من ذاكرتك</h2>${lesson.drills.map(drillView).join('')}` });
  return steps;
}

function neighbour(lesson, step) {
  const other = lessons[lessons.indexOf(lesson) + step];
  if (!other) return null;
  const side = step < 0 ? 'السابق' : 'التالي';
  return { href: `#/lesson/${other.id}`, title: other.title, label: other.stage === lesson.stage ? `الدرس ${side}` : `الدرس ${side}، من مرحلة ${stages[other.stage].title}` };
}

export function lessonPage(id, wanted = 'read') {
  const lesson = lessons.find(l => l.id === id);
  if (!lesson) return null;
  const siblings = lessonsOf(lesson.stage), place = siblings.indexOf(lesson) + 1;
  const steps = lessonSteps(lesson), first = Math.max(0, steps.findIndex(s => s.id === wanted)), model = LESSON_MODELS[id];
  const panel = (step, i) => {
    const following = steps[i + 1];
    return `<div class="step" id="step-${step.id}" role="tabpanel" aria-labelledby="tab-${step.id}" ${i === first ? '' : 'hidden'}>${step.html}
      <div class="actions step-end">${i ? `<button type="button" data-action="step" data-id="${steps[i - 1].id}">رجوع: ${steps[i - 1].name}</button>` : ''}
      ${following ? `<button class="main" type="button" data-action="step" data-id="${following.id}">التالي: ${following.name}</button>`
        : `<button class="main" type="button" data-action="finish" data-id="${lesson.id}">${isDone(lesson) ? 'أكمل' : 'أنهيت الدرس'}</button>`}</div></div>`;
  };
  const side = sideNav({
    file: `stage-${lesson.stage}.rsc`, label: 'دروس المرحلة', extra: 'lesson-side',
    items: siblings.map((l, i) => ({ href: `#/lesson/${l.id}`, mark: isDone(l) ? '✓' : i + 1, title: esc(l.title), current: l === lesson }))
  });
  return {
    title: lesson.title,
    html: `${modelHead({ title: lesson.title, lead: lesson.goal, model, back: [HOME, [stages[lesson.stage].title, `#/stage/${lesson.stage}`], [`الدرس ${place} من ${siblings.length}، ${lesson.minutes} دقيقة`]] })}
      <div class="stepper"><div role="tablist" aria-label="خطوات الدرس">${steps.map((step, i) =>
        `<button type="button" role="tab" id="tab-${step.id}" aria-controls="step-${step.id}" aria-selected="${i === first}" data-action="step" data-id="${step.id}"><b>${i + 1}</b>${step.name}</button>`).join('')}</div></div>
      <div class="band lesson with-nav">${side}<article>${steps.map(panel).join('')}${pager(neighbour(lesson, -1), neighbour(lesson, 1))}</article></div>`,
    mount(root) {
      annotate(root);
      showCurrent(root);
      return mountModel($('#headModel'), { model });
    }
  };
}

export const actions = {
  step({ dataset: { id } }) {
    $$('.step').forEach(step => { step.hidden = step.id !== `step-${id}`; });
    $$('.stepper [role="tab"]').forEach(tab => tab.setAttribute('aria-selected', tab.dataset.id === id));
    const [page, lesson] = location.hash.slice(2).split('/');
    history.replaceState(history.state, '', `#/${page}/${lesson}/${id}`);
    const stepper = $('.stepper'), top = $('.lesson').getBoundingClientRect().top + scrollY;
    scrollTo(0, top - stepper.offsetHeight - $('.top').offsetHeight);
  },
  finish({ dataset: { id } }) {
    const index = lessons.findIndex(l => l.id === id), lesson = lessons[index], following = lessons[index + 1];
    const already = isDone(lesson);
    state.done[id] ||= dayKey();
    studied();
    if (!already) toast(lessonsOf(lesson.stage).every(isDone) ? `أنهيت مرحلة ${stages[lesson.stage].title}` : 'درس جديد اكتمل');
    location.hash = following?.stage === lesson.stage ? `#/lesson/${following.id}` : `#/stage/${lesson.stage}`;
  }
};
