// أدوات عامة صغيرة يستخدمها كل الموقع.
export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = text => String(text).replace(/[&<>"']/g, c => ENTITIES[c]);

/** صيغة العدد بالعربي: مفرد، مثنى، جمع قلة، ثم تمييز منصوب. */
export function plural(n, one, two, few, many) {
  if (n === 1) return one;
  if (n === 2) return two;
  const rest = n % 100;
  return `${n} ${rest >= 3 && rest <= 10 ? few : many}`;
}

export function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

let toastTimer;
export function toast(message) {
  const element = $('#toast');
  element.textContent = message;
  element.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove('on'), 2800);
}

export async function copyText(text, message = 'تم النسخ') {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // الحافظة الحديثة تحتاج https أو localhost، وهذا بديل للعناوين الأخرى
    const area = document.createElement('textarea');
    area.value = text;
    document.body.append(area);
    area.select();
    const copied = document.execCommand('copy');
    area.remove();
    if (!copied) return toast('المتصفح منع النسخ، انسخ يدويًا');
  }
  toast(message);
}
