// تقدّم المتعلم، محفوظ في متصفحه فقط.
import { toast } from './util.js';

const KEY = 'mtk1';
const blank = () => ({
  done: {},   // الدروس المكتملة
  q: {},      // الأسئلة: 1 صحيح، 0 خطأ
  lab: {},    // إجابات المختبرات والتكاليف: { t: النص, ok: منجز }
  chk: {},    // متطلبات التكاليف
  iv: {},     // أسئلة المقابلات المتقنة
  dr: {},     // الأوامر المتقنة
  gl: {},     // كلمات القاموس المحفوظة
  ex: [],     // نتائج الاختبارات
  days: [],   // أيام الدراسة
  pace: 2,
  theme: '',
  level: ''   // zero أو basic أو pro
});

function read() {
  try {
    return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return blank();
  }
}

export const state = read();

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    toast('تعذّر الحفظ في هذا المتصفح');
  }
}

export function replaceState(data) {
  Object.assign(state, blank(), data);
  save();
}

export const resetState = () => replaceState({ theme: state.theme });

export function dayKey(date = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** يسجل أن اليوم يوم دراسة، ثم يحفظ. */
export function studied() {
  const today = dayKey();
  if (!state.days.includes(today)) state.days.push(today);
  save();
}

export function streak() {
  const date = new Date();
  let days = 0;
  if (!state.days.includes(dayKey(date))) date.setDate(date.getDate() - 1);
  while (state.days.includes(dayKey(date))) {
    days++;
    date.setDate(date.getDate() - 1);
  }
  return days;
}

export function setAnswer(id, field, value) {
  state.lab[id] = { ...state.lab[id], [field]: value };
  save();
}
