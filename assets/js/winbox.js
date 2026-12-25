// خريطة WinBox: شرح كل قائمة وتبويب بترتيب البرنامج نفسه.
import { $, $$, esc, plural } from './util.js';
import { lessons, menus } from './content.js';
import { codeBox, inline } from './markdown.js';
import { pageHead, showCurrent, sideNav } from './layout.js';
import { annotate } from './glossary.js';

const ltr = text => `<bdi>${esc(text)}</bdi>`;
const count = n => plural(n, 'نافذة واحدة', 'نافذتان', 'نوافذ', 'نافذة');
const allTabs = () => menus.flatMap(menu => menu.tabs);
const where = tab => [tab.menu.en, tab.group, tab.en].filter(Boolean).map(ltr).join(' ← ');
const link = tab => `#/winbox/${tab.menu.id}/${tab.slug}`;

export const findTabs = text => allTabs()
  .map(tab => {
    const name = tab.en.toLowerCase(), title = `${tab.menu.en} ${tab.group} ${tab.en} ${tab.ar}`.toLowerCase();
    return { tab, rank: name === text ? 3 : title.includes(text) ? 2 : `${tab.path} ${tab.about} ${tab.commands.join(' ')}`.toLowerCase().includes(text) ? 1 : 0 };
  })
  .filter(result => result.rank).sort((a, b) => b.rank - a.rank).map(result => result.tab);

export const tabResult = tab => `<a href="${link(tab)}"><strong>${ltr(tab.en)}: ${esc(tab.ar)}</strong><small>من خريطة WinBox. ${where(tab)}</small></a>`;

function tabView(tab, { open = false, full = false, inLesson = false } = {}) {
  const lesson = lessons.find(l => l.id === tab.lesson);
  const more = inLesson ? `<a href="${link(tab)}">افتحها في خريطة WinBox</a>` : lesson ? `<a href="#/lesson/${lesson.id}">الدرس: ${esc(lesson.title)}</a>` : '';
  return `<details class="wb-tab" id="wb-${tab.menu.id}-${tab.slug}"${open ? ' open' : ''}><summary>${ltr(tab.en)}<small>${esc(tab.ar)}</small></summary>
    <div class="prose">${full ? `<p class="hint">${where(tab)}</p>` : ''}<p>${inline(tab.about)}</p>
      ${tab.use ? `<p><strong>متى تحتاجه؟</strong> ${inline(tab.use)}</p>` : ''}
      ${tab.commands.length ? codeBox(tab.commands.join('\n')) : ''}
      ${tab.pitfall ? `<p class="note warn"><strong>انتبه:</strong> ${inline(tab.pitfall)}</p>` : ''}
      <p class="wb-links">${tab.path ? `<span>مكانها في سطر الأوامر: <code>${esc(tab.path)}</code></span>` : ''}${more}</p></div></details>`;
}

/** نوافذ البرنامج التي تخص درسًا، تُعرض في آخره. */
export function lessonTabs(lesson) {
  const tabs = allTabs().filter(tab => tab.lesson === lesson.id);
  if (!tabs.length) return '';
  const lead = lesson.stage ? 'هذه النوافذ تخص الدرس. افتحها في برنامجك واقرأ شرحها هنا.' : 'سترى هذه النوافذ عندما تفتح WinBox في المرحلة 1. لا تحتاج إلى حفظها الآن.';
  return `<section class="lesson-tabs"><h2>أين تجد هذا في <em>WinBox؟</em></h2><p class="hint">${lead}</p>${tabs.map(tab => tabView(tab, { full: true, inLesson: true })).join('')}</section>`;
}

function menuView(menu, wanted) {
  let group = '';
  const rows = menu.tabs.map(tab => {
    const heading = tab.group !== group ? `<h3>${ltr(group = tab.group)}</h3>` : '';
    return heading + tabView(tab, { open: tab.slug === wanted });
  });
  return `<h2>${ltr(menu.en)}</h2><p class="lead">${inline(menu.about)}</p>
    <div class="actions"><button type="button" data-action="winbox-all" aria-pressed="false">افتح كل الشرح</button><small>${count(menu.tabs.length)}</small></div>
    <div id="wbTabs">${rows.join('')}</div>`;
}

function results(text) {
  const found = findTabs(text);
  if (!found.length) return '<p>لا توجد نافذة بهذا الاسم. جرّب الاسم بالإنجليزي كما يظهر في WinBox.</p>';
  const shown = found.slice(0, 40);
  return `<p class="hint">${count(found.length)}${found.length > shown.length ? '، وهذه أول 40. اكتب كلمة أدق.' : ''}</p>
    <div id="wbTabs">${shown.map((tab, i) => tabView(tab, { full: true, open: i === 0 })).join('')}</div>`;
}

let current = null;

export function winboxPage(id = menus[0].id, wanted = '') {
  current = menus.find(menu => menu.id === id);
  if (!current) return null;
  const side = sideNav({
    file: 'WinBox', label: 'قوائم WinBox',
    items: menus.map((menu, i) => ({ href: `#/winbox/${menu.id}`, mark: i + 1, title: `${ltr(menu.en)}<small>${esc(menu.ar)}</small>`, current: menu === current }))
  });
  return {
    title: `${current.en} في WinBox`,
    html: `${pageHead('خريطة WinBox', `كل قائمة وتبويب بنفس ترتيب البرنامج: ما هي، ومتى تحتاجها، وأمرها، والخطأ الشائع فيها. ${count(allTabs().length)} في ${menus.length} قائمة.`)}
      <section class="band lesson with-nav">${side}
      <div><input type="search" data-input="winbox" placeholder="ابحث عن نافذة، مثل: Leases أو Mangle" aria-label="ابحث في نوافذ WinBox" autocomplete="off">
        <div id="wbContent">${menuView(current, wanted)}</div></div></section>`,
    mount(root) {
      annotate(root);
      showCurrent(root);
      if (wanted) $(`[id="wb-${current.id}-${wanted}"]`, root)?.scrollIntoView();
    }
  };
}

export const actions = {
  'winbox-all'(button) {
    const open = button.getAttribute('aria-pressed') !== 'true';
    $$('#wbTabs details').forEach(tab => { tab.open = open; });
    button.setAttribute('aria-pressed', open);
    button.textContent = open ? 'أغلق كل الشرح' : 'افتح كل الشرح';
  }
};

export const inputs = {
  winbox(field) {
    const text = field.value.trim().toLowerCase(), content = $('#wbContent');
    content.innerHTML = text.length < 2 ? menuView(current) : results(text);
    annotate(content);
  }
};
