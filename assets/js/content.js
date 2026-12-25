// قراءة المحتوى من مجلد content وتحويله إلى بيانات.
import { state } from './state.js';

/** plain: ماذا سيفهم المبتدئ من المرحلة، بلا كلمات تقنية. */
export const stages = [
  { title: 'الشبكات من الصفر', plain: 'كيف يصل هاتفك إلى الإنترنت؟ تتعلم كل كلمة تقنية من البداية، بتجارب على جهازك فقط.', model: 'homeRouter' },
  { title: 'الأساسيات والمختبر', plain: 'تشغّل أول راوتر MikroTik على لابتوبك مجانًا، وتدخل عليه وتحميه.', model: 'router' },
  { title: 'تشغيل شبكة كاملة', plain: 'توصل الأجهزة بالراوتر، وتجعل الإنترنت يعمل عليها كلها.', model: 'router' },
  { title: 'السويتشنج وVLAN', plain: 'تقسم شبكة واحدة إلى عدة شبكات، حتى لا يصل الضيف إلى أجهزة الموظف.', model: 'switch24' },
  { title: 'الجدار الناري', plain: 'تقرر من يدخل ومن يُمنع، وتصد من يحاول الاختراق.', model: 'router' },
  { title: 'التوجيه وتعدد الخطوط', plain: 'تختار الطريق الأفضل، وتشغّل خط إنترنت ثانيًا عند انقطاع الأول.', model: 'rack' },
  { title: 'خدمات المشتركين', plain: 'تعمل مثل شركة الإنترنت: حسابات وسرعات وكروت للمشتركين.', model: 'rack' },
  { title: 'VPN واللاسلكي', plain: 'تربط مكانين بعيدين عبر الهواء أو عبر نفق آمن، وتصمم WiFi قويًا.', model: 'liteBeam' },
  { title: 'الاحتراف والتشغيل', plain: 'تراقب الشبكات وتصلح أعطالها، وتستعد لأول وظيفة أو زبون.', model: 'rack' },
  { title: 'المستوى المتقدم', plain: 'تدخل شبكات الشركات الكبيرة ومزودي الإنترنت: MPLS وMulticast وIPv6 وغيرها. اختر منها ما تحتاجه.', model: 'server' }
];

export const lessons = [], questions = [], drills = [], projects = [], interviews = [], terms = [], menus = [];

/** ما يجب أن تعرفه قبل كل درس. دروس المقدمة متتابعة، فلا تحتاج إلى هذا. */
const NEEDS = {
  ip: 'n-ip n-bin', cli: 'lab', secure: 'cli', backup: 'cli',
  bridge0: 'n-mac secure', addr: 'ip bridge0', dhcp: 'n-serv addr', dns: 'n-serv dhcp', nat: 'n-nat addr',
  l2: 'n-mac bridge0', vlan0: 'ip l2', vlan1: 'vlan0', inter: 'vlan1', bond: 'l2',
  flow: 'n-port nat', filter: 'flow', nat2: 'nat filter', mangle: 'flow', harden: 'secure filter',
  static: 'ip addr', failover: 'nat static', pcc: 'mangle failover', ospf: 'static', bgp: 'ospf',
  queue: 'nat', qtree: 'mangle queue', pppoe: 'addr queue', hotspot: 'dhcp dns', radius: 'pppoe hotspot',
  wg: 'filter static', l2tp: 'wg', s2s: 'static wg', wifi: 'n-air vlan1', ptp: 'wifi', capsman: 'vlan1 wifi',
  monitor: 'cli', script: 'cli backup', trouble: 'n-layer flow', ha: 'dhcp static',
  'a-v6': 'ip ha', 'a-v6fw': 'filter a-v6', 'a-cert': 'cli', 'a-tls': 'l2tp a-cert', 'a-l2vpn': 'bridge0 s2s', 'a-cloud': 'wg',
  'a-cake': 'queue qtree', 'a-dns': 'dns nat2', 'a-fw': 'filter mangle', 'a-offload': 'vlan1 flow', 'a-mstp': 'l2 vlan1', 'a-dot1x': 'vlan1 radius',
  'a-mlag': 'bond a-mstp', 'a-lte': 'failover', 'a-cont': 'backup nat2', 'a-aaa': 'radius', 'a-flow': 'monitor', 'a-api': 'script a-cert',
  'a-ecmp': 'static ospf', 'a-vrf': 'inter static', 'a-mpls': 'ospf', 'a-vpls': 'bgp a-vrf a-mpls', 'a-igmp': 'l2 vlan1', 'a-pim': 'ospf a-igmp', 'a-gpon': 'n-cab pppoe'
};

const FILES = [...stages.map((_, i) => `stage${i}`), 'projects', 'interview', 'glossary', 'winbox1', 'winbox2', 'winbox3'];

async function fetchText(name) {
  const response = await fetch(`content/${name}.md`);
  if (!response.ok) throw new Error(`${name}.md (${response.status})`);
  return (await response.text()).replace(/\r/g, '');
}

function parseStage(text, stage) {
  let lesson, section = '', inCode = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('```')) inCode = !inCode;
    if (!inCode && parseMarker(line)) continue;
    if (section === 'body') lesson.body.push(line);
    else if (section === 'lab') lesson.lab.body.push(line);
  }

  function parseMarker(line) {
    const header = line.match(/^# (\S+) \| (.+?) \| (\d+) \| (.+)/);
    if (header) {
      const [, id, title, minutes, goal] = header;
      lesson = { id, title, minutes: Number(minutes), goal, stage, body: [], lab: null, drills: [], questions: [] };
      lessons.push(lesson);
      section = 'body';
      return true;
    }
    if (!lesson) return true;
    const [marker, rest] = [line.slice(0, 3), line.slice(3)];
    if (marker === '@@ ') {
      lesson.lab = { title: rest, body: [], checks: [] };
      section = 'lab';
    } else if (marker === '@= ') {
      lesson.lab.checks.push(rest);
      section = '';
    } else if (marker === '!! ') {
      const [prompt, answer] = rest.split(' => ');
      const drill = { id: `${lesson.id}d${lesson.drills.length}`, prompt, answer, lesson };
      lesson.drills.push(drill);
      drills.push(drill);
      section = '';
    } else if (marker === '?? ') {
      const question = { id: `${lesson.id}.${lesson.questions.length}`, text: rest, options: [], why: '', lesson };
      lesson.questions.push(question);
      questions.push(question);
      section = 'question';
    } else if (section === 'question') {
      const question = lesson.questions.at(-1);
      if (/^[+-] /.test(line)) question.options.push({ text: line.slice(2), right: line[0] === '+' });
      else if (line.startsWith('= ')) question.why = line.slice(2);
    } else {
      return false;
    }
    return true;
  }
}

function parseProjects(text) {
  text.split(/^# /m).slice(1).forEach((block, i) => {
    const [header, ...lines] = block.split('\n');
    const [title, stage, duration] = header.split(' | ');
    const pick = mark => lines.filter(l => l.startsWith(mark)).map(l => l.slice(mark.length));
    projects.push({
      id: `p${i + 1}`, title, stage: Number(stage), duration,
      story: lines.filter(l => l && !/^(\* |= )/.test(l)).join('\n'),
      tasks: pick('* '), deliverables: pick('= ')
    });
  });
}

function parseInterviews(text) {
  let stage = 0, level = '';
  for (const line of text.split('\n')) {
    if (line.startsWith('# ')) {
      [stage, level] = line.slice(2).split(' | ');
    } else if (line.startsWith('? ')) {
      interviews.push({ id: `i${interviews.length}`, stage: Number(stage), level, question: line.slice(2), answer: '' });
    } else if (line.trim() && interviews.length) {
      interviews.at(-1).answer += `${line.replace(/^= /, '')}\n`;
    }
  }
}

function parseGlossary(text) {
  let topic = '';
  for (const line of text.split('\n')) {
    if (line.startsWith('# ')) {
      topic = line.slice(2);
    } else if (line.includes(' | ')) {
      const [en, say, ar, about] = line.split(' | ');
      terms.push({ en, say, ar, about, topic });
    }
  }
}

/** قوائم WinBox: # قائمة، = مجموعة، + نافذة، ? متى تحتاجها، $ أمر، ! خطأ شائع. */
function parseWinbox(text) {
  let menu, group = '', tab;
  for (const line of text.split('\n')) {
    const mark = line.slice(0, 2), rest = line.slice(2);
    if (mark === '# ') {
      const [id, en, ar, about] = rest.split(' | ');
      menu = { id, en, ar, about, tabs: [] };
      menus.push(menu);
      group = '';
    } else if (mark === '= ') {
      group = rest;
    } else if (mark === '+ ') {
      const [en, ar, path, lesson] = rest.split(' | ');
      const slug = `${group} ${en}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `t${menu.tabs.length + 1}`;
      tab = { menu, group, en, ar, path: path === '-' ? '' : path, lesson, slug, about: '', use: '', commands: [], pitfall: '' };
      menu.tabs.push(tab);
    } else if (mark === '? ') {
      tab.use = rest;
    } else if (mark === '$ ') {
      tab.commands.push(rest);
    } else if (mark === '! ') {
      tab.pitfall = rest;
    } else if (line.trim()) {
      tab.about += (tab.about && ' ') + line;
    }
  }
}

export async function loadContent() {
  const texts = await Promise.all(FILES.map(fetchText));
  stages.forEach((_, i) => parseStage(texts[i], i));
  const [projectText, interviewText, glossaryText, ...winboxTexts] = texts.slice(stages.length);
  parseProjects(projectText);
  parseInterviews(interviewText);
  parseGlossary(glossaryText);
  winboxTexts.forEach(parseWinbox);
  for (const lesson of lessons) lesson.needs = (NEEDS[lesson.id]?.split(' ') ?? []).map(id => lessons.find(l => l.id === id));
}

export const lessonsOf = stage => lessons.filter(l => l.stage === stage);
export const isDone = lesson => Boolean(state.done[lesson.id]);
export const doneIn = stage => lessonsOf(stage).filter(isDone).length;

/** من اختار أنه يعرف الأساسيات يبدأ من المرحلة 1، وتبقى المقدمة متاحة له. */
export function nextLesson() {
  const first = state.level && state.level !== 'zero' ? 1 : 0;
  return lessons.find(l => l.stage >= first && !isDone(l)) || lessons.find(l => !isDone(l));
}
