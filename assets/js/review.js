// خانة الإجابة، وتجهيز النص الذي تلصقه عند Claude للتقييم.
import { $, copyText, esc } from './util.js';
import { setAnswer, state, studied } from './state.js';

export const REQUEST = 'أنا أدرس MikroTik RouterOS v7. قيّم إجابتي من 10 بصراحة: اذكر الأخطاء سطرًا سطرًا ولماذا هي خطأ، ثم التصحيح، ثم النواقص والمخاطر الأمنية، ثم سؤال متابعة واحد يختبر فهمي.';

const tasks = new Map();

/** يسجل نص السؤال حتى يُنسخ مع الإجابة. */
export const registerTask = (id, kind, title, task) => tasks.set(id, { kind, title, task });

export const answerField = (id, attributes = '') =>
  `<textarea id="answer-${id}" data-input="answer" data-id="${id}" dir="auto" ${attributes}>${esc(state.lab[id]?.t || '')}</textarea>`;

const doneLabel = id => state.lab[id]?.ok ? 'تم التنفيذ ✓' : 'علّم كمنجز';

export const answerBox = id => `<label for="answer-${id}"><strong>إجابتك</strong></label>
  ${answerField(id, 'placeholder="الصق أوامرك أو النتائج هنا، واكتب ما لاحظته أو ما لم يعمل"')}
  <div class="actions"><button class="main" type="button" data-action="pack" data-id="${id}">انسخ للتقييم عند Claude</button>
  <button type="button" data-action="lab-done" data-id="${id}" aria-pressed="${Boolean(state.lab[id]?.ok)}">${doneLabel(id)}</button></div>
  <p class="hint">احذف كلمات السر والمفاتيح الخاصة وعناوين الشبكات الحقيقية قبل النسخ.</p>`;

export const actions = {
  pack({ dataset: { id } }) {
    const { kind, title, task } = tasks.get(id), answer = $(`#answer-${CSS.escape(id)}`).value.trim();
    studied();
    copyText(`${REQUEST}\n\n[${kind}] ${title}\n\nالمطلوب:\n${task.trim().replace(/\[([^\]]+)\]\(#[^)]*\)/g, '$1')}\n\nإجابتي:\n${answer || '(لم أكتب إجابة بعد)'}`, 'تم النسخ. الصقه الآن في المحادثة عند Claude');
  },
  'lab-done'(button) {
    const { id } = button.dataset, done = !state.lab[id]?.ok;
    setAnswer(id, 'ok', done);
    studied();
    button.textContent = doneLabel(id);
    button.setAttribute('aria-pressed', done);
  }
};

export const inputs = { answer: field => setAnswer(field.dataset.id, 't', field.value) };
