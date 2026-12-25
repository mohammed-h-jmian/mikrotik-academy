// محوّل نصوص بسيط لملفات مجلد content.
import { esc } from './util.js';

const LINK = /\[([^\]]+)\]\((https?:[^)\s]+|#\/[^)\s]*)\)/g;
/** رقم موجب أو سالب مثل -90، حتى لا تنتقل الإشارة إلى الجهة الأخرى داخل النص العربي. */
const SIGNED = /(?<![\w.:\/)-])[+-]\d+(?:\.\d+)?(?![\w-])/g;
const COMMAND = /^(\s*)((?:\/[a-z][\w/ -]*?(?=$| (?:add|set|print|remove|enable|disable|export|save|monitor|setup)\b| [\w.-]+=| \[))?)(.*)$/;

const formatText = text => esc(text)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(SIGNED, '<bdi dir="ltr">$&</bdi>')
  .replace(LINK, (_, label, url) => `<a href="${url}"${url.startsWith('#') ? '' : ' target="_blank" rel="noopener"'}>${label}</a>`);

const formatParts = text => text
  .split(/(`[^`]+`)/)
  .map(part => part.length > 2 && part.startsWith('`') ? `<code>${esc(part.slice(1, -1))}</code>` : formatText(part))
  .join('');

/** نص بلا عربية، مثل عنوان IPv6، يُعرض من اليسار إلى اليمين. */
export const inline = text => /[\u0600-\u06FF]/.test(text) ? formatParts(text) : `<bdi dir="ltr">${formatParts(text)}</bdi>`;

function highlight(line) {
  if (/^\s*#/.test(line)) return `<span class="code-note">${esc(line)}</span>`;
  const [, indent, path, rest] = line.match(COMMAND);
  const options = esc(rest).replace(/(^|\s)([a-z][\w.-]*)=/g, '$1<span class="code-key">$2</span>=');
  return esc(indent) + (path && `<span class="code-path">${esc(path)}</span>`) + options;
}

export const codeBox = text =>
  `<div class="code"><button type="button" data-action="copy-code">نسخ</button><pre tabindex="0">${text.split('\n').map(highlight).join('\n')}</pre></div>`;

/** مخطط بسيط: عقدة;تفصيل ~اسم الوصلة~ عقدة */
function diagram(line) {
  const parts = line.split(/\s*~([^~]*)~\s*/).map((part, i) => {
    if (i % 2) return `<i><b>${esc(part)}</b></i>`;
    const [name, detail] = part.split(';');
    return `<span>${esc(name)}${detail ? `<small>${esc(detail)}</small>` : ''}</span>`;
  });
  return `<div class="diagram" tabindex="0">${parts.join('')}</div>`;
}

function table(rows) {
  const cells = rows.map(row => row.slice(1).replace(/\|\s*$/, '').split('|').map(cell => inline(cell.trim())));
  const [head, ...body] = cells;
  return `<div class="scroll" tabindex="0"><table><thead><tr>${head.map(c => `<th>${c}</th>`).join('')}</tr></thead>
    <tbody>${body.map(row => `<tr>${row.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export function markdown(source) {
  const lines = source.split('\n');
  const takeWhile = test => {
    const taken = [];
    while (lines.length && test(lines[0])) taken.push(lines.shift());
    return taken;
  };
  let html = '';
  while (lines.length) {
    const line = lines[0];
    let match;
    if (!line.trim()) {
      lines.shift();
    } else if (line.startsWith('```')) {
      lines.shift();
      html += codeBox(takeWhile(l => !l.startsWith('```')).join('\n'));
      lines.shift();
    } else if (line.startsWith('|')) {
      html += table(takeWhile(l => l.startsWith('|')));
    } else if (/^- /.test(line)) {
      html += `<ul>${takeWhile(l => /^- /.test(l)).map(l => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
    } else if (/^\d+\. /.test(line)) {
      html += `<ol>${takeWhile(l => /^\d+\. /.test(l)).map(l => `<li>${inline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
    } else if ((match = line.match(/^(##+) (.+)/))) {
      html += `<h${match[1].length}>${inline(match[2])}</h${match[1].length}>`;
      lines.shift();
    } else if (line.startsWith('%% ')) {
      html += diagram(line.slice(3));
      lines.shift();
    } else if ((match = line.match(/^(!?)> (.+)/))) {
      html += `<p class="note${match[1] ? ' warn' : ''}">${inline(match[2])}</p>`;
      lines.shift();
    } else {
      html += `<p>${inline(line)}</p>`;
      lines.shift();
    }
  }
  return html;
}
