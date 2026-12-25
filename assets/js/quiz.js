// الأسئلة والاختبارات ومدرّب الأوامر.
import { $, $$, esc, plural, shuffle, toast } from './util.js';
import { dayKey, state, studied } from './state.js';
import { drills, questions, stages } from './content.js';
import { codeBox, inline } from './markdown.js';
import { pageHead, row } from './layout.js';

export const PASS = 70;
const EXAMS = ['الاختبارات', '#/exam'], PRACTICE = ['تدرّب', '#/practice'];
/** أفضل نتيجة في اختبار مرحلة، أو null إذا لم يدخله. */
export const bestScore = stage => state.ex.reduce((best, e) => String(e.k) === String(stage) ? Math.max(best ?? 0, e.p) : best, null);
let exam = null;

/* ---------- الأسئلة ---------- */
export const questionView = (question, index) => `<div class="question" data-question="${question.id}">
  <p>${index + 1}. ${inline(question.text)}</p>
  ${shuffle(question.options).map(o => `<button type="button" class="option" data-action="answer" data-id="${question.options.indexOf(o)}"><span>${inline(o.text)}</span></button>`).join('')}</div>`;

function reveal(element, question, picked) {
  const right = question.options[picked]?.right ?? false;
  $$('.option', element).forEach(button => {
    const index = Number(button.dataset.id);
    button.disabled = true;
    if (question.options[index].right) button.classList.add('right');
    else if (index === picked) button.classList.add('wrong');
  });
  const verdict = right ? 'صحيح.' : picked === undefined ? 'لم تجب.' : 'ليست هذه.';
  const lesson = exam && element.closest('#exam') ? ` <a href="#/lesson/${question.lesson.id}">راجع درس ${esc(question.lesson.title)}</a>` : '';
  element.insertAdjacentHTML('beforeend', `<p class="why"><strong>${verdict}</strong> ${inline(question.why)}${lesson}</p>`);
  state.q[question.id] = right ? 1 : 0;
  return right;
}

/* ---------- الاختبارات ---------- */
export const wrongQuestions = () => questions.filter(q => state.q[q.id] === 0);

function examList() {
  const rows = stages.map(({ title }, i) => {
    const best = bestScore(i);
    return row({
      href: `#/exam/${i}`, wire: i, title: `اختبار ${title}`, done: best >= PASS,
      text: best === null ? 'لم تجرّبه بعد' : `أفضل نتيجة ${best}%`, tag: best >= PASS ? 'ناجح' : 'ادخل'
    });
  });
  return `${pageHead('الاختبارات', `${questions.length} سؤالًا في البنك، تُسحب عشوائيًا ويتغير ترتيبها كل مرة. النجاح من ${PASS}%.`, { back: [PRACTICE] })}
    <section class="band"><div class="items">${rows.join('')}</div>
    <div class="actions"><a class="btn main" href="#/exam/final">الامتحان النهائي، 40 سؤالًا</a><a class="btn" href="#/exam/wrong">مراجعة أخطائي</a></div></section>`;
}

export function examPage(key) {
  if (!key) return { html: examList() };
  if (key !== 'final' && key !== 'wrong' && !stages[key]) return null;
  const name = { final: 'الامتحان النهائي', wrong: 'مراجعة أخطائي' }[key] ?? `اختبار ${stages[key].title}`, back = stages[key] ? [EXAMS, [stages[key].title, `#/stage/${key}`]] : [PRACTICE, EXAMS];
  const pool = key === 'final' ? questions : key === 'wrong' ? wrongQuestions() : questions.filter(q => String(q.lesson.stage) === key);
  if (!pool.length) {
    return { html: `${pageHead(name, 'لا توجد أسئلة هنا الآن. أي سؤال تخطئ فيه يظهر في هذه الصفحة حتى تجيبه صحيحًا.', { back })}
      <section class="band"><a class="btn main" href="#/exam">كل الاختبارات</a></section>` };
  }
  exam = { key, name, questions: shuffle(pool).slice(0, key === 'final' ? 40 : 15), answers: {}, started: Date.now(), warned: false };
  const total = exam.questions.length;
  return { html: `${pageHead(name, `${plural(total, 'سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالًا')}. أجب عنها كلها ثم سلّم، وتظهر لك الشروحات بعد التسليم.`, { back })}
    <section class="band" id="exam"><div id="examResult"></div><div class="prose">${exam.questions.map(questionView).join('')}</div>
    <div class="actions" id="examBar"><button class="main" type="button" data-action="submit-exam">سلّم الاختبار</button><span id="examCount">أجبت 0 من ${total}</span></div></section>` };
}

function submitExam(button) {
  const total = exam.questions.length, left = total - Object.keys(exam.answers).length;
  if (left && !exam.warned) {
    exam.warned = true;
    button.textContent = 'سلّم رغم ذلك';
    return toast(`باقي ${plural(left, 'سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالًا')} بلا إجابة`);
  }
  const right = exam.questions.filter(q => reveal($(`[data-question="${q.id}"]`), q, exam.answers[q.id])).length;
  const percent = Math.round(right / total * 100), minutes = Math.max(1, Math.round((Date.now() - exam.started) / 60000));
  state.ex.push({ k: exam.key, n: exam.name, p: percent, d: dayKey() });
  studied();
  const stage = Number(exam.key), passed = percent >= PASS;
  const next = !stages[exam.key] ? '' : !passed ? `<a class="btn main" href="#/stage/${stage}">راجع دروس المرحلة</a>`
    : stages[stage + 1] ? `<a class="btn main" href="#/stage/${stage + 1}">المرحلة التالية: ${stages[stage + 1].title}</a>` : '<a class="btn main" href="#/exam/final">الامتحان النهائي</a>';
  $('#examResult').innerHTML = `<span class="score">${percent}%</span>
    <p><strong>${passed ? 'ناجح.' : 'تحتاج مراجعة.'}</strong> ${right} صحيحة من ${total} خلال ${plural(minutes, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة')}. الشروحات تحت كل سؤال، والأخطاء محفوظة في المراجعة.</p>
    <div class="actions">${next}${right < total ? '<a class="btn" href="#/exam/wrong">راجع أخطاءك</a>' : ''}<a class="btn" href="#/exam">كل الاختبارات</a></div>`;
  $('#examBar').remove();
  scrollTo(0, 0);
}

/* ---------- مدرّب الأوامر ---------- */
function parseCommand(text) {
  const tokens = text.trim().match(/(?:"[^"]*"|\[[^\]]*\]|\{[^}]*\}|[^\s"[{])+/g) || [];
  const path = [], options = {};
  for (const token of tokens) {
    const option = token.match(/^([a-z][\w.-]*)=(.*)$/is);
    if (option) {
      // ترتيب القيم المفصولة بفواصل لا يغيّر المعنى
      options[option[1].toLowerCase()] = option[2].replace(/"/g, '').toLowerCase().split(',').sort().join(',');
    } else {
      const whole = /^["[\d]/.test(token);
      path.push(...(whole ? [token.replace(/"/g, '')] : token.split('/')).filter(Boolean).map(part => part.toLowerCase()));
    }
  }
  return { path, options };
}

export function checkCommand(input, expected) {
  if (!input.trim()) return { errors: ['اكتب الأمر أولًا.'], notes: [] };
  const given = parseCommand(input), wanted = parseCommand(expected), errors = [];
  if (given.path.join(' ') !== wanted.path.join(' ')) {
    errors.push(`المسار أو الفعل غير مطابق: كتبت «${given.path.join(' ') || 'لا شيء'}». راجع القائمة التي يُنفّذ منها الأمر.`);
  }
  for (const [name, value] of Object.entries(wanted.options)) {
    if (!(name in given.options)) errors.push(`ناقص الخيار ${name}`);
    else if (given.options[name] !== value) errors.push(`قيمة ${name} غير صحيحة`);
  }
  const notes = Object.keys(given.options).filter(name => !(name in wanted.options)).map(name => `أضفت ${name} وهو غير مطلوب هنا، تأكد أنك تقصده.`);
  return { errors, notes };
}

export const drillView = drill => `<div class="drill" data-drill="${drill.id}">
  <label for="${drill.id}">${inline(drill.prompt)} ${state.dr[drill.id] ? '<span class="tag done">أتقنته</span>' : ''}</label>
  <input id="${drill.id}" autocomplete="off" autocapitalize="off" spellcheck="false">
  <div class="actions"><button type="button" data-action="check-drill">تحقق</button><button type="button" data-action="show-drill">أظهر الحل</button></div>
  <div class="feedback" aria-live="polite"></div></div>`;

export function trainer() {
  const pending = shuffle(drills.filter(d => !state.dr[d.id])).slice(0, 5);
  return pending.length ? pending.map(drillView).join('') : '<p>أتقنت كل الأوامر. ممتاز.</p>';
}

const drillParts = button => {
  const element = button.closest('.drill');
  return { element, drill: drills.find(d => d.id === element.dataset.drill), feedback: $('.feedback', element) };
};

export const actions = {
  answer(button) {
    const element = button.closest('.question'), question = questions.find(q => q.id === element.dataset.question), picked = Number(button.dataset.id);
    if (!button.closest('#exam')) {
      reveal(element, question, picked);
      return studied();
    }
    $$('.option', element).forEach(option => option.setAttribute('aria-pressed', option === button));
    exam.answers[question.id] = picked;
    $('#examCount').textContent = `أجبت ${Object.keys(exam.answers).length} من ${exam.questions.length}`;
  },
  'submit-exam': submitExam,
  'check-drill'(button) {
    const { element, drill, feedback } = drillParts(button), { errors, notes } = checkCommand($('input', element).value, drill.answer);
    if (!errors.length) state.dr[drill.id] = 1;
    studied();
    feedback.className = `feedback ${errors.length ? 'wrong' : 'right'}`;
    feedback.innerHTML = errors.length ? `<ul>${errors.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : esc(['صحيح.', ...notes].join(' '));
  },
  'show-drill'(button) {
    const { drill, feedback } = drillParts(button);
    feedback.className = 'feedback';
    feedback.innerHTML = codeBox(drill.answer);
  },
  'new-drills': () => { $('#trainer').innerHTML = trainer(); }
};
