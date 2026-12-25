// صفحة الأدوات: رحلة الحزمة، وحاسبة الشبكات، ومدرّب الأوامر.
import { $ } from './util.js';
import { state } from './state.js';
import { drills } from './content.js';
import { pageHead } from './layout.js';
import { trainer } from './quiz.js';

const JOURNEYS = {
  'جهاز يتصفح الإنترنت': {
    chain: 'forward',
    steps: [
      ['دخول من bridge', 'الحزمة من 192.168.88.10 إلى 1.1.1.1 دخلت من واجهة LAN.'],
      ['raw prerouting', 'أول محطة، قبل تتبع الاتصال. مناسبة لإسقاط الهجمات بأقل استهلاك للمعالج.'],
      ['Connection tracking', 'الراوتر ينشئ اتصالًا جديدًا حالته new، والردود بعدها established.'],
      ['mangle prerouting', 'هنا تضع علامات الاتصال والتوجيه، مثل PCC لتوزيع الحمل.'],
      ['dstnat', 'لا توجد قاعدة تطابق، فيبقى عنوان الوجهة كما هو.'],
      ['قرار التوجيه', 'الوجهة ليست عنوانًا على الراوتر، إذن الحزمة عابرة وتذهب إلى سلسلة forward.'],
      ['mangle forward', 'مكان مناسب لتعليم الحزم من أجل Queue Tree.'],
      ['filter forward', 'هنا تسمح أو تمنع المستخدمين من الخروج.'],
      ['mangle postrouting', 'آخر فرصة لتعليم الحزمة.'],
      ['srcnat', 'masquerade يبدّل المصدر من 192.168.88.10 إلى عنوان WAN.'],
      ['Queues', 'تحديد السرعة عبر Queue Tree global ثم Simple Queue.'],
      ['خروج من ether1', 'الحزمة خرجت بعنوان عام، والرد سيُعاد تلقائيًا بفضل تتبع الاتصال.']
    ]
  },
  'مهاجم يحاول دخول WinBox': {
    chain: 'input',
    steps: [
      ['دخول من ether1', 'الحزمة من الإنترنت إلى عنوان WAN على منفذ 8291.'],
      ['raw prerouting', 'إذا كان المهاجم في قائمة حظر يمكن إسقاطه هنا.'],
      ['Connection tracking', 'اتصال جديد حالته new.'],
      ['mangle prerouting', 'لا شيء هنا.'],
      ['dstnat', 'لا توجد قاعدة port forward لهذا المنفذ.'],
      ['قرار التوجيه', 'الوجهة هي الراوتر نفسه، فتذهب إلى سلسلة input وليس forward.'],
      ['mangle input', 'لا شيء هنا.'],
      ['filter input', 'القاعدة drop لكل ما لا يأتي من LAN تسقط الحزمة. انتهت الرحلة، والراوتر بأمان.']
    ]
  },
  'زائر يفتح سيرفر داخلي': {
    chain: 'dstnat ثم forward',
    steps: [
      ['دخول من ether1', 'طلب من الإنترنت إلى عنوان WAN على منفذ 443.'],
      ['raw prerouting', 'مرّ.'],
      ['Connection tracking', 'اتصال جديد.'],
      ['mangle prerouting', 'مرّ.'],
      ['dstnat', 'قاعدة dst-nat تبدّل الوجهة إلى 192.168.88.10. لهذا يحدث DNAT قبل التوجيه.'],
      ['قرار التوجيه', 'الوجهة صارت داخل LAN، إذن تذهب إلى forward.'],
      ['filter forward', 'يجب السماح بالاتصالات التي حالتها connection-nat-state=dstnat، وإلا سقطت هنا مع أن NAT صحيح.'],
      ['srcnat', 'masquerade يطابق الخروج من WAN فقط، فلا يتغير المصدر ويرى السيرفر عنوان الزائر الحقيقي.'],
      ['خروج من bridge', 'وصل الطلب إلى السيرفر.']
    ]
  },
  'الراوتر نفسه يرسل ping': {
    chain: 'output',
    steps: [
      ['عملية محلية', 'أمر ping من الراوتر إلى 8.8.8.8. لا يوجد prerouting لأن الحزمة لم تدخل من واجهة.'],
      ['قرار التوجيه', 'يختار الراوتر المسار وعنوان المصدر.'],
      ['raw output', 'مرّ.'],
      ['Connection tracking', 'اتصال جديد.'],
      ['mangle output', 'هنا تضع routing mark لترافيك الراوتر نفسه.'],
      ['filter output', 'عادة تُترك مفتوحة.'],
      ['mangle postrouting', 'مرّ.'],
      ['srcnat', 'العنوان أصلًا عنوان WAN.'],
      ['خروج من ether1', 'الرد سيعود عبر سلسلة input بحالة established، ولهذا تحتاج قاعدة تسمح بها.']
    ]
  }
};

const journey = { name: Object.keys(JOURNEYS)[0], step: 0 };

function journeyView() {
  const { chain, steps } = JOURNEYS[journey.name], { step } = journey;
  const stop = ([name], i) => `<button type="button" data-action="journey" data-id="${i}" ${i === step ? 'aria-current="step"' : i < step ? 'class="past"' : ''}><span>${name}</span></button>`;
  return `<p>المسار: <strong>${chain}</strong></p><div class="journey">${steps.map(stop).join('')}</div><p class="note">${steps[step][1]}</p>
    <div class="actions"><button type="button" data-action="journey" data-id="${step - 1}" ${step ? '' : 'disabled'}>السابق</button>
    <button class="main" type="button" data-action="journey" data-id="${step + 1}" ${step < steps.length - 1 ? '' : 'disabled'}>الخطوة التالية</button></div>`;
}

export function subnet(text) {
  const match = text.trim().match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)\/(\d+)$/);
  if (!match) return null;
  const octets = match.slice(1, 5).map(Number), prefix = Number(match[5]);
  if (octets.some(o => o > 255) || prefix > 32) return null;
  const size = 2 ** (32 - prefix), address = octets.reduce((sum, o) => sum * 256 + o);
  const first = Math.floor(address / size) * size, last = first + size - 1, small = prefix > 30;
  const dotted = n => [24, 16, 8, 0].map(shift => Math.floor(n / 2 ** shift) % 256).join('.');
  return {
    'عنوان الشبكة': `${dotted(first)}/${prefix}`,
    'القناع': dotted(2 ** 32 - size),
    'أول عنوان جهاز': dotted(small ? first : first + 1),
    'آخر عنوان جهاز': dotted(small ? last : last - 1),
    'البث Broadcast': small ? 'لا يوجد' : dotted(last),
    'عدد الأجهزة': String(small ? size : size - 2)
  };
}

function subnetView(text) {
  const result = subnet(text);
  if (!result) return '<p class="feedback wrong">اكتب العنوان بهذا الشكل: 192.168.88.10/24</p>';
  return Object.entries(result).map(([name, value]) => `<div><small>${name}</small><b>${value}</b></div>`).join('');
}

export function toolsPage() {
  const example = '192.168.88.10/26';
  return { html: `${pageHead('الأدوات التفاعلية', 'افهم الجدار الناري بالعين، واحسب الشبكات، ودرّب أصابعك على كتابة الأوامر.', { back: [['تدرّب', '#/practice']] })}
    <section class="band"><h2>رحلة الحزمة داخل الراوتر</h2><p class="lead">اختر حالة وامشِ مع الحزمة خطوة خطوة.</p>
      <div class="filters"><select data-input="journey-name" aria-label="الحالة">${Object.keys(JOURNEYS).map(n => `<option ${n === journey.name ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div id="journey">${journeyView()}</div></section>
    <section class="band soft"><h2>حاسبة الشبكات</h2>
      <div class="filters"><input class="ltr" data-input="subnet" value="${example}" aria-label="عنوان الشبكة"></div><div class="facts" id="subnet">${subnetView(example)}</div></section>
    <section class="band"><h2>مدرّب الأوامر</h2><p class="lead">أتقنت ${Object.keys(state.dr).length} من ${drills.length}. ترتيب الخيارات لا يهم، والصيغتان <code>/ip address</code> و<code>/ip/address</code> مقبولتان.</p>
      <div class="actions"><button type="button" data-action="new-drills">خمسة أوامر جديدة</button></div><div id="trainer" class="prose">${trainer()}</div></section>` };
}

export const actions = {
  journey({ dataset: { id } }) {
    journey.step = Math.max(0, Math.min(JOURNEYS[journey.name].steps.length - 1, Number(id)));
    $('#journey').innerHTML = journeyView();
    $('#journey [aria-current]').focus({ preventScroll: true });
  }
};

export const inputs = {
  'journey-name': field => { Object.assign(journey, { name: field.value, step: 0 }); $('#journey').innerHTML = journeyView(); },
  subnet: field => { $('#subnet').innerHTML = subnetView(field.value); }
};
