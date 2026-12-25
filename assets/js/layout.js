// قطع واجهة مشتركة بين الصفحات.
import { $, esc } from './util.js';

/** آخر كلمة في العنوان بالكهرماني، كما في موقع M.H.Jmian. */
export const accentTitle = title => title.replace(/ (\S+)$/, ' <em>$1</em>');

/** سطر أوامر يبيّن مكانك في الموقع. */
export const prompt = command => `<p class="prompt" aria-hidden="true"><b>mjmian@academy</b>:~$ ${esc(command)}<i class="caret"></i></p>`;

/** روابط الرجوع. كل عنصر: [العنوان، الرابط]، وما ليس له رابط يظهر كمعلومة فقط. */
export const crumbs = items => `<nav class="crumbs" aria-label="مكانك في الموقع">${items.map(([title, href]) =>
  href ? `<a href="${href}">${esc(title)}</a>` : `<span>${esc(title)}</span>`).join('')}</nav>`;

/** pageHead: الصفحات الرئيسية فيها سطر أوامر، والصفحات الداخلية فيها روابط رجوع. */
export const pageHead = (title, lead, { extra = '', back } = {}) =>
  `<section class="band deep">${back ? crumbs(back) : prompt(`cd ${decodeURIComponent(location.hash.slice(2))}`)}<h1>${accentTitle(title)}</h1><p class="lead">${lead}</p>${extra}</section>`;

/** ترويسة فيها مجسم جهاز. back: روابط الرجوع، model: اسم المجسم. */
export function modelHead({ title, lead, back, model }) {
  return `<section class="band deep model-head${model ? '' : ' no-model'}"><div>
      ${crumbs(back)}<h1>${accentTitle(esc(title))}</h1><p class="lead">${esc(lead)}</p></div>
    ${model ? '<div class="viewer" id="headModel"></div>' : ''}</section>`;
}

/** قائمة جانبية لاصقة. كل عنصر: { href, mark, title, current } و title نص HTML جاهز. */
export const sideNav = ({ file, label, items, extra = '' }) =>
  `<nav class="side${extra && ` ${extra}`}" data-file="${file}" aria-label="${label}"><div>${items.map(({ href, mark, title, current }) =>
    `<a href="${href}"${current ? ' aria-current="page"' : ''}><b>${mark}</b><span>${title}</span></a>`).join('')}</div></nav>`;

/** يُظهر العنصر الحالي داخل القائمة الجانبية. */
export function showCurrent(root) {
  const strip = $('.side > div', root), here = strip && $('[aria-current]', strip);
  if (!here) return;
  strip.scrollLeft += here.getBoundingClientRect().right - strip.getBoundingClientRect().right;
  strip.scrollTop = here.offsetTop - strip.offsetTop - strip.clientHeight / 2;
}

/** السابق والتالي في آخر الصفحة. كل طرف: { href, label, title } أو لا شيء. */
export const pager = (previous, next) => `<nav class="pager" aria-label="السابق والتالي">${[[previous, 'prev'], [next, 'next']].map(([item, side]) =>
  item ? `<a class="${side}" href="${item.href}"><small>${esc(item.label)}</small><b>${esc(item.title)}</b></a>` : '').join('')}</nav>`;

export const row = ({ href, wire, title, text, tag = '', done = false }) =>
  `<a class="item wire${wire}" href="${href}"><i></i><div><h3>${title}</h3><p>${text}</p></div>${tag && `<span class="tag${done ? ' done' : ''}">${tag}</span>`}</a>`;

export const meter = (value, total) =>
  `<div class="meter" role="img" aria-label="${value} من ${total}"><i style="width:${total ? value / total * 100 : 0}%"></i></div>`;

/** يحمّل المكتبة ثلاثية الأبعاد عند الحاجة فقط، ويكمل الموقع بدونها إذا تعذرت. */
export function mountModel(container, options) {
  let cleanup, cancelled = false;
  if (!container) return () => {};
  import('./3d/viewer.js')
    .then(({ createViewer }) => { if (!cancelled) cleanup = createViewer(container, options); })
    .catch(() => container.classList.add('no-3d'));
  return () => { cancelled = true; cleanup?.(); };
}
