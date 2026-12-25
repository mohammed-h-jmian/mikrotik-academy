// معرض الأجهزة: كل جهاز مجسم تدوّره، وعليه أرقام تشرح أجزاءه.
import { $, $$, esc } from './util.js';
import { lessons } from './content.js';
import { mountModel, pageHead } from './layout.js';

/** at: موقع الرقم على المجسم (يمين، أعلى، أمام). */
const DEVICES = [
  { id: 'home', lesson: 'n-dev', model: 'homeRouter', name: 'راوتر البيت', en: 'Home router', about: 'العلبة التي يعطيك إياها مزود الإنترنت. فيها راوتر وسويتش وأكسس بوينت معًا.', spots: [
    { name: 'هوائيات WiFi', text: 'تبث الشبكة اللاسلكية إلى هاتفك.', at: [-3.2, 5.6, -2.2] },
    { name: 'منافذ الكابل', text: 'واحد منها للمزود، والباقي لأجهزتك.', at: [-0.6, 0.8, 2.6] },
    { name: 'أضواء الحالة', text: 'تعرف منها هل الإنترنت وWiFi يعملان.', at: [0, 1.5, 1.6] }] },
  { id: 'router', lesson: 'intro', model: 'router', turn: -0.15, name: 'راوتر MikroTik', en: 'RouterBOARD', about: 'راوتر صغير بخمسة منافذ يعمل بنظام RouterOS. كل منفذ فيه تستطيع أن تعطيه الوظيفة التي تريدها.', spots: [
    { name: 'المنفذ ether1', text: 'المعتاد أن يأتي منه الإنترنت، ونسميه WAN.', at: [-1.9, 1.15, 2.9] },
    { name: 'المنافذ ether2 إلى ether5', text: 'لأجهزتك، ونسميها LAN.', at: [1.4, 1.15, 2.9] },
    { name: 'مدخل الكهرباء', text: 'بعض الأجهزة تأخذ الكهرباء من كابل الشبكة نفسه أيضًا.', at: [-3.15, 1.15, 2.8] },
    { name: 'فتحات التهوية', text: 'لا تغطها، فالحرارة تقصر عمر الجهاز.', at: [1.4, 2.4, -0.4] }] },
  { id: 'switch', lesson: 'n-mac', model: 'switch24', name: 'سويتش 24 منفذًا', en: 'Switch', about: 'يصل أجهزة المكتب بالكابل. يوضع عادة داخل خزانة الأجهزة.', spots: [
    { name: 'منافذ الأجهزة', text: '24 منفذًا لكمبيوترات وطابعات وكاميرات.', at: [-3.2, 1.05, 2.9] },
    { name: 'منافذ SFP', text: 'لتركيب فايبر نحو سويتش آخر أو مبنى آخر.', at: [4.5, 1.05, 2.9] },
    { name: 'آذان التثبيت', text: 'يُثبت منها داخل الخزانة بالبراغي.', at: [7.1, 1.05, 2.6] }] },
  { id: 'ap', lesson: 'wifi', model: 'accessPoint', name: 'أكسس بوينت', en: 'Access point', about: 'يُركب في السقف ويبث WiFi للمكان، ويصل إليه كابل واحد من السويتش.', spots: [
    { name: 'ضوء الحالة', text: 'لونه يبين هل الجهاز متصل ويعمل.', at: [0, 4.6, 1.3] },
    { name: 'قاعدة التثبيت', text: 'هنا للعرض فقط، ومكانه الطبيعي السقف أو الحائط.', at: [0, 0.4, 1.6] }] },
  { id: 'litebeam', lesson: 'ptp', model: 'liteBeam', name: 'طبق ربط LiteBeam', en: 'Point-to-point dish', about: 'طبق خارجي من شركة Ubiquiti يربط موقعين بعيدين عبر الهواء. من MikroTik أجهزة بنفس الوظيفة مثل LHG وDISC وSXT.', spots: [
    { name: 'العاكس', text: 'يجمع الإشارة في حزمة ضيقة، مثل عاكس كشاف السيارة.', at: [2.2, 7.6, 0.9] },
    { name: 'رأس الإرسال', text: 'فيه الراديو نفسه، ويوجَّه نحو العاكس.', at: [0, 6.2, 3.7] },
    { name: 'العمود', text: 'يجب أن يكون ثابتًا تمامًا، فميل بسيط يضعف الربط.', at: [0, 2.6, -0.5] },
    { name: 'كابل PoE', text: 'كابل واحد خارجي يحمل المعلومات والكهرباء.', at: [0.5, 1, -0.4] }] },
  { id: 'tower', lesson: 'ptp', model: 'tower', name: 'برج مزود الإنترنت', en: 'Tower', about: 'يرفع الأجهزة اللاسلكية فوق المباني حتى يكون بينها خط نظر واضح.', spots: [
    { name: 'هوائيات Sector', text: 'كل واحد يغطي زاوية، والثلاثة معًا تغطي كل الاتجاهات للمشتركين.', at: [1, 14.4, 1.6] },
    { name: 'طبق الربط', text: 'يستقبل الإنترنت من البرج الرئيسي.', at: [0, 9, 3.6] },
    { name: 'ضوء التحذير', text: 'لتنبيه الطائرات في الأبراج العالية.', at: [0, 18.6, 0] },
    { name: 'هيكل البرج', text: 'التأريض هنا ضروري للحماية من الصواعق. الصعود لمختص معه معدات سلامة فقط.', at: [1.4, 4, 1.4] }] },
  { id: 'rj45', lesson: 'n-cab', model: 'rj45', name: 'رأس كابل الشبكة', en: 'RJ45', about: 'ثمانية أسلاك بترتيب T568B. اللسان إلى الأسفل والكابل نحوك، والسلك 1 على اليسار.', spots: [
    { name: 'السلك 1: أبيض برتقالي', text: 'منه يبدأ العد. بعده البرتقالي.', at: [-1.4, 2.6, -0.8] },
    { name: 'الأسلاك الوسطى', text: 'أبيض أخضر، ثم أزرق، ثم أبيض أزرق، ثم أخضر.', at: [0, 2.7, 0] },
    { name: 'السلك 8: بني', text: 'آخر سلك، وقبله الأبيض البني.', at: [1.4, 2.6, -0.8] },
    { name: 'التلامسات الذهبية', text: 'تنغرس في الأسلاك عند الكبس.', at: [0, 3.1, -2.1] }] },
  { id: 'sfp', lesson: 'n-cab', model: 'sfp', name: 'وحدة SFP للفايبر', en: 'SFP module', about: 'قطعة صغيرة تدخل في السويتش أو الراوتر لتوصيل كابل فايبر.', spots: [
    { name: 'جسم الوحدة', text: 'يدخل كاملًا في فتحة SFP.', at: [0, 2.6, -1.2] },
    { name: 'طرفا الفايبر', text: 'واحد للإرسال وواحد للاستقبال. لا تنظر داخل طرف موصول.', at: [0, 2.2, 4] },
    { name: 'كابل الفايبر', text: 'الأصفر يدل عادة على Single mode للمسافات الطويلة.', at: [1.2, 1, 7.6] }] },
  { id: 'server', lesson: 'monitor', model: 'server', name: 'سيرفر', en: 'Server', about: 'كمبيوتر قوي يعمل طوال الوقت ليخدم غيره: مواقع أو ملفات أو حسابات مشتركين.', spots: [
    { name: 'أقراص التخزين', text: 'يمكن تبديل القرص المعطل بدون إطفاء الجهاز في كثير من الأنواع.', at: [-1.5, 1.05, 3.5] },
    { name: 'زر التشغيل', text: 'لا تضغطه في موقع العمل إلا بإذن.', at: [3.8, 1.4, 3.5] }] },
  { id: 'rack', lesson: 'job', model: 'rack', name: 'خزانة الأجهزة', en: 'Rack', about: 'بيت الشبكة في الشركات. كل جهاز له مكان، والكوابل مرتبة ومرقمة.', spots: [
    { name: 'لوحة التوصيل', text: 'تنتهي فيها كوابل الجدران، ومنها كوابل قصيرة إلى السويتش.', at: [-2, 12, 2.5] },
    { name: 'السويتشات', text: 'توزع الاتصال على الأجهزة.', at: [2.6, 10, 2.5] },
    { name: 'الراوتر', text: 'يصل الشركة بالإنترنت.', at: [2.8, 8.1, 2.5] },
    { name: 'السيرفرات', text: 'تخزن الملفات وتشغل الخدمات.', at: [2.8, 5.2, 2.5] },
    { name: 'البطارية UPS', text: 'ثقيلة، لذلك توضع في الأسفل. تبقي الشبكة تعمل عند انقطاع الكهرباء.', at: [2.6, 1.6, 2.5] }] }
];

export function devicesPage(id) {
  const device = id ? DEVICES.find(d => d.id === id) : DEVICES[0];
  if (!device) return null;
  const lesson = lessons.find(l => l.id === device.lesson);
  return {
    title: device.name,
    html: `${pageHead('الأجهزة عن قرب', 'اسحب الجهاز لتدويره، واضغط على الأرقام لتعرف كل جزء.')}
      <nav class="device-tabs" aria-label="اختر جهازًا">${DEVICES.map(d => `<a href="#/devices/${d.id}" ${d === device ? 'aria-current="page"' : ''}>${d.name}</a>`).join('')}</nav>
      <section class="band device"><div class="viewer large" id="device" tabindex="0" aria-label="مجسم ${device.name}. استخدم الأسهم للتدوير."></div>
      <div><h2>${device.name}</h2><p class="ltr en">${esc(device.en)}</p><p>${device.about}</p>
        <ol class="spots">${device.spots.map((s, i) => `<li><button type="button" data-action="spot" data-id="${i}"><b>${i + 1}</b><span><strong>${s.name}</strong>${s.text}</span></button></li>`).join('')}</ol><div class="actions"><a class="btn" href="#/lesson/${lesson.id}">تعلّم عنه: ${esc(lesson.title)}</a></div></div></section>`,
    mount() {
      $('.device-tabs [aria-current]').scrollIntoView({ inline: 'center', block: 'nearest' });
      scrollTo(0, 0);
      return mountModel($('#device'), { model: device.model, turn: device.turn, spots: device.spots, onSpot: selectSpot });
    }
  };
}

function selectSpot(index) {
  $$('.spots button').forEach((button, i) => button.setAttribute('aria-pressed', i === index));
  $$('.spot').forEach((spot, i) => spot.classList.toggle('on', i === index));
}

export const actions = { spot: button => selectSpot(Number(button.dataset.id)) };
