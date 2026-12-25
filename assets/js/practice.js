// قسم التدريب: المختبرات والتكاليف والمقابلات والمرجع والتقدّم.
import { $, copyText, esc, plural, shuffle, toast } from './util.js';
import { dayKey, replaceState, resetState, save, state, studied } from './state.js';
import { doneIn, drills, interviews, lessons, lessonsOf, projects, stages } from './content.js';
import { codeBox, inline, markdown } from './markdown.js';
import { meter, pageHead, row } from './layout.js';
import { answerBox, answerField, registerTask, REQUEST } from './review.js';
import { wrongQuestions } from './quiz.js';
import { annotate } from './glossary.js';

const PRACTICE = ['تدرّب', '#/practice'];
const card = (href, title, text) => `<a class="tile" href="${href}"><h3>${title}</h3><p>${text}</p></a>`;

export function practicePage() {
  const mistakes = wrongQuestions().length;
  return { html: `${pageHead('تدرّب', 'اختر ما تحتاجه الآن. إذا كنت في البداية، يكفيك أن تكمل الدروس بالترتيب.')}
    <section class="band"><h2>أثناء الدراسة</h2><div class="tiles">
      ${card('#/labs', 'المختبرات', 'كل التجارب العملية في مكان واحد.')}
      ${card('#/exam', 'الاختبارات', `اختبار لكل مرحلة وامتحان نهائي.${mistakes ? ` عندك ${plural(mistakes, 'خطأ واحد', 'خطآن', 'أخطاء', 'خطأ')} للمراجعة.` : ''}`)}
      ${card('#/tools', 'الأدوات', 'رحلة الحزمة، وحاسبة الشبكات، ومدرّب الأوامر.')}</div>
    <h2>بعد كل مرحلة</h2><div class="tiles">
      ${card('#/projects', 'التكاليف', 'مشاريع كاملة كأنها لزبون حقيقي.')}
      ${card('#/interview', 'أسئلة المقابلات', `${interviews.length} سؤالًا مع أجوبة، ومقابلة تجريبية.`)}</div>
    <h2>ارجع إليها دائمًا</h2><div class="tiles">
      ${card('#/winbox', 'خريطة WinBox', 'شرح كل قائمة وتبويب في البرنامج، مع الأمر والخطأ الشائع.')}
      ${card('#/ref', 'المرجع السريع', 'الأوامر وأرقام المنافذ.')}
      ${card('#/progress', 'تقدّمي', 'إنجازك، والنسخة الاحتياطية.')}</div></section>` };
}

/* ---------- المختبرات والتكاليف ---------- */
export function labsPage() {
  const list = lessons.filter(l => l.lab);
  const labRow = ({ id, title, lab, stage }) => {
    const answer = state.lab[id];
    return row({ href: `#/lesson/${id}/lab`, wire: stage, title: esc(lab.title), text: `من درس ${esc(title)}`, done: answer?.ok, tag: answer?.ok ? 'منجز' : answer?.t ? 'فيه إجابة' : 'لم يبدأ' });
  };
  return { html: `${pageHead('المختبرات العملية', `${plural(list.length, 'مختبر واحد', 'مختبران', 'مختبرات', 'مختبرًا')}. تجارب المقدمة على لابتوبك مباشرة، والباقي على راوتر افتراضي.`, { back: [PRACTICE] })}
    <section class="band">${stages.map((s, i) => `<h2>${s.title}</h2><div class="items">${list.filter(l => l.stage === i).map(labRow).join('')}</div>`).join('')}</section>` };
}

export function projectsPage() {
  const sorted = [...projects].sort((a, b) => a.stage - b.stage);
  return { html: `${pageHead('التكاليف العملية', 'مشاريع كاملة بسيناريو زبون حقيقي. لكل تكليف متطلبات وتسليمات وعلامة من 100.', { back: [PRACTICE] })}
    <section class="band"><div class="items">${sorted.map(p => row({
      href: `#/project/${p.id}`, wire: p.stage, title: esc(p.title), text: `بعد مرحلة ${stages[p.stage].title}، نحو ${esc(p.duration)}`,
      done: state.lab[p.id]?.ok, tag: state.lab[p.id]?.ok ? 'منجز' : 'مفتوح' })).join('')}</div></section>` };
}

const GRADES = [['عمل كل المتطلبات', 50], ['الأمان وترتيب القواعد', 20], ['إثبات الفحص بالنتائج', 20], ['التسمية والتوثيق', 10]];

export function projectPage(id) {
  const project = projects.find(p => p.id === id);
  if (!project) return null;
  const bullets = list => list.map(item => `- ${item}`).join('\n');
  registerTask(id, 'تكليف عملي، العلامة من 100', project.title, `${project.story}\n${bullets(project.tasks)}\nالتسليمات:\n${bullets(project.deliverables)}`);
  const task = (text, i) => `<label class="check"><input type="checkbox" data-input="task" data-id="${id}.${i}" ${state.chk[`${id}.${i}`] ? 'checked' : ''}><span>${inline(text)}</span></label>`;
  return {
    title: project.title,
    html: `${pageHead(esc(project.title), `بعد مرحلة ${stages[project.stage].title}، نحو ${esc(project.duration)}.`, { back: [PRACTICE, ['التكاليف', '#/projects']] })}
      <section class="band with-aside"><div><div class="prose">${markdown(project.story)}<h2>المتطلبات</h2>${project.tasks.map(task).join('')}
        <h2>ماذا تسلّم</h2><ul>${project.deliverables.map(d => `<li>${inline(d)}</li>`).join('')}</ul></div>
      <div class="panel answer" data-file="answer.txt">${answerBox(id)}</div></div>
      <aside class="panel" data-file="score.txt"><h2>العلامة من 100</h2><ul class="today">${GRADES.map(([name, points]) => `<li><span>${name}</span><b>${points}</b></li>`).join('')}</ul>
        <div class="actions"><a class="btn" href="#/stage/${project.stage}">راجع دروس المرحلة</a></div></aside></section>`,
    mount: annotate
  };
}

/* ---------- المقابلات ---------- */
const interviewFilter = { stage: '', level: '' };
let mock = [];

function interviewItem(item) {
  registerTask(item.id, 'سؤال مقابلة عمل', item.question, 'أجب كما لو كنت في المقابلة.');
  const known = Boolean(state.iv[item.id]);
  return `<details><summary>${inline(item.question)} <small>${item.level}${known ? '، أتقنته' : ''}</small></summary><div class="reply">
    <label for="answer-${item.id}">جاوب بصوت عالٍ أو اكتب هنا قبل أن تكشف</label>${answerField(item.id)}
    <div class="actions"><button type="button" data-action="reveal">اكشف الجواب النموذجي</button><button type="button" data-action="pack" data-id="${item.id}">انسخ للتقييم</button>
    <button type="button" data-action="known" data-id="${item.id}" aria-pressed="${known}">${known ? 'أتقنته ✓' : 'أتقنته'}</button></div>
    <div class="prose why" hidden>${markdown(item.answer)}</div></div></details>`;
}

const interviewList = () => interviews
  .filter(q => (!interviewFilter.stage || String(q.stage) === interviewFilter.stage) && (!interviewFilter.level || q.level === interviewFilter.level))
  .sort((a, b) => a.stage - b.stage).map(interviewItem).join('') || '<p>لا أسئلة بهذا الاختيار.</p>';

export function interviewPage() {
  const option = (value, text, current) => `<option value="${value}" ${value === current ? 'selected' : ''}>${text}</option>`;
  const known = Object.values(state.iv).filter(Boolean).length;
  return { html: `${pageHead('أسئلة المقابلات', `${interviews.length} سؤالًا مع جواب نموذجي. جاوب أولًا، ثم اكشف وقارن.`,
      { back: [PRACTICE], extra: `<div class="actions"><a class="btn main" href="#/mock">ابدأ مقابلة تجريبية</a><span>أتقنت ${known} من ${interviews.length}</span></div>` })}
    <section class="band"><div class="filters">
      <select data-input="interview-stage" aria-label="الموضوع">${option('', 'كل المواضيع', interviewFilter.stage)}${stages.map((s, i) => option(String(i), s.title, interviewFilter.stage)).join('')}</select>
      <select data-input="interview-level" aria-label="المستوى">${option('', 'كل المستويات', interviewFilter.level)}${[...new Set(interviews.map(q => q.level))].map(l => option(l, l, interviewFilter.level)).join('')}</select></div>
    <div id="interviews">${interviewList()}</div></section>` };
}

export function mockPage() {
  mock = shuffle(interviews).slice(0, 8).sort((a, b) => a.stage - b.stage);
  return { html: `${pageHead('مقابلة تجريبية', 'ثمانية أسئلة عشوائية بلا أجوبة. اكتب كما ستتكلم أمام المدير، ثم انسخ المقابلة كاملة للتقييم.', { back: [PRACTICE, ['أسئلة المقابلات', '#/interview']] })}
    <section class="band"><div class="prose">${mock.map((q, i) => `<div class="question"><p>${i + 1}. ${inline(q.question)}</p><textarea id="mock-${i}" aria-label="جواب السؤال ${i + 1}" dir="auto"></textarea></div>`).join('')}</div>
    <div class="actions"><button class="main" type="button" data-action="copy-mock">انسخ المقابلة للتقييم</button><button type="button" data-action="reload">أسئلة جديدة</button></div></section>` };
}

/* ---------- المرجع ---------- */
const PORTS = [
  ['WinBox', 'TCP 8291'], ['SSH', 'TCP 22'], ['Telnet', 'TCP 23'], ['WebFig', 'TCP 80 / 443'], ['API / API-SSL', 'TCP 8728 / 8729'], ['FTP', 'TCP 21'],
  ['DNS', 'UDP/TCP 53'], ['DHCP', 'UDP 67 / 68'], ['NTP', 'UDP 123'], ['SNMP', 'UDP 161'], ['RADIUS', 'UDP 1812 / 1813'], ['RADIUS CoA في MikroTik', 'UDP 3799'],
  ['WireGuard الافتراضي', 'UDP 13231'], ['L2TP', 'UDP 1701'], ['IPsec', 'UDP 500 / 4500 وبروتوكول ESP'], ['PPTP', 'TCP 1723 وبروتوكول GRE'], ['BGP', 'TCP 179'],
  ['OSPF', 'بروتوكول IP رقم 89'], ['VRRP', 'بروتوكول IP رقم 112'], ['CAPsMAN', 'UDP 5246 / 5247'], ['اكتشاف الجيران MNDP', 'UDP 5678'],
  ['SSTP', 'TCP 443'], ['OpenVPN', 'UDP/TCP 1194'], ['VXLAN', 'UDP 4789'], ['EoIP', 'بروتوكول IP رقم 47 (GRE)'], ['ZeroTier', 'UDP 9993'], ['DHCPv6', 'UDP 546 / 547'],
  ['LDP', 'UDP/TCP 646'], ['BFD', 'UDP 3784 / 4784'], ['RIP', 'UDP 520'], ['IGMP', 'بروتوكول IP رقم 2'], ['PIM', 'بروتوكول IP رقم 103'], ['NetFlow / IPFIX', 'UDP 2055 / 4739'], ['SMB', 'TCP 445']
];

function commandList(text = '') {
  const found = drills.filter(d => `${d.prompt} ${d.answer} ${d.lesson.title}`.toLowerCase().includes(text.trim().toLowerCase()));
  if (!found.length) return '<p>لا نتيجة. جرّب كلمة أخرى.</p>';
  return stages.map((s, i) => {
    const list = found.filter(d => d.lesson.stage === i);
    return list.length ? `<h2>${s.title}</h2>${list.map(d => `<p>${inline(d.prompt)}</p>${codeBox(d.answer)}`).join('')}` : '';
  }).join('');
}

export function referencePage() {
  return { html: `${pageHead('المرجع السريع', 'الأوامر الأساسية وأرقام المنافذ في مكان واحد.', { back: [PRACTICE] })}<section class="band"><div class="prose">
    <div class="filters"><input type="search" data-input="commands" placeholder="ابحث في الأوامر" aria-label="ابحث في الأوامر"></div><div id="commands">${commandList()}</div>
    <h2>أرقام المنافذ</h2><div class="scroll"><table><thead><tr><th>الخدمة</th><th>المنفذ</th></tr></thead><tbody>${PORTS.map(([name, port]) => `<tr><td>${name}</td><td>${port}</td></tr>`).join('')}</tbody></table></div></div></section>` };
}

/* ---------- التقدّم ---------- */
export function progressPage() {
  const days = Array.from({ length: 28 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 27 + i); return dayKey(d); });
  const stageRow = (s, i) => `<div class="progress-row"><a href="#/stage/${i}">${s.title}</a><span>${doneIn(i)} من ${lessonsOf(i).length}</span>${meter(doneIn(i), lessonsOf(i).length)}</div>`;
  return { html: `${pageHead('تقدّمي', 'كل شيء محفوظ في هذا المتصفح فقط. خذ نسخة احتياطية قبل مسح بيانات المتصفح أو تغيير الجهاز.', { back: [PRACTICE] })}
    <section class="band two"><div><h2>المراحل</h2>${stages.map(stageRow).join('')}</div>
    <div><h2>آخر 28 يومًا</h2><div class="days">${days.map(d => `<i class="${state.days.includes(d) ? 'on' : ''}" title="${d}"></i>`).join('')}</div>
      <h2>آخر الاختبارات</h2>${state.ex.slice(-6).reverse().map(e => `<p>${esc(e.n)}: <strong>${Number(e.p)}%</strong> <small>${esc(e.d)}</small></p>`).join('') || '<p>لم تدخل أي اختبار بعد.</p>'}
      <h2>النسخ الاحتياطي</h2><div class="actions"><button class="main" type="button" data-action="export">نزّل نسخة من تقدّمي</button><label class="btn" for="importFile">استعد من ملف</label>
      <input id="importFile" type="file" accept=".json" data-input="import" hidden><button type="button" data-action="wipe">امسح تقدّمي وابدأ من جديد</button></div></div></section>` };
}

const reload = () => {
  history.replaceState(null, '');
  dispatchEvent(new HashChangeEvent('hashchange'));
};

export const actions = {
  reload,
  reveal(button) {
    const answer = $('.why', button.closest('.reply'));
    answer.hidden = !answer.hidden;
    button.textContent = answer.hidden ? 'اكشف الجواب النموذجي' : 'أخفِ الجواب';
  },
  known(button) {
    const { id } = button.dataset, known = !state.iv[id];
    state.iv[id] = known;
    studied();
    button.textContent = known ? 'أتقنته ✓' : 'أتقنته';
    button.setAttribute('aria-pressed', known);
  },
  'copy-mock'() {
    const replies = mock.map((q, i) => `س${i + 1}: ${q.question}\nجوابي: ${$(`#mock-${i}`).value.trim() || '(لا أعرف)'}`).join('\n\n');
    studied();
    copyText(`${REQUEST}\n\n[مقابلة عمل تجريبية] قيّم كل جواب من 10 ثم أعطني علامة عامة وهل توظّفني كمهندس شبكات.\n\n${replies}`, 'تم نسخ المقابلة. الصقها عند Claude');
  },
  export() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
    link.download = `mikrotik-progress-${dayKey()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  },
  wipe() {
    if (!confirm('سيُحذف كل تقدّمك وإجاباتك من هذا المتصفح. متأكد؟')) return;
    resetState();
    reload();
  }
};

export const inputs = {
  task: field => { state.chk[field.dataset.id] = field.checked; save(); },
  commands: field => { $('#commands').innerHTML = commandList(field.value); },
  'interview-stage': field => { interviewFilter.stage = field.value; $('#interviews').innerHTML = interviewList(); },
  'interview-level': field => { interviewFilter.level = field.value; $('#interviews').innerHTML = interviewList(); },
  async import(field) {
    if (!field.files[0]) return;
    try {
      const data = JSON.parse(await field.files[0].text());
      if (typeof data?.done !== 'object' || !Array.isArray(data.days) || !Array.isArray(data.ex)) throw new Error('format');
      replaceState(data);
      reload();
      toast('استعدنا تقدّمك');
    } catch {
      toast('الملف ليس نسخة احتياطية صحيحة');
    }
  }
};
