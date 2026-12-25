// مطر الرموز خلف الصفحات، مثل موقع M.H.Jmian. يعمل في الوضع الليلي فقط.
const GLYPHS = '01<>{}[]/$;:=+*#@', COLUMN = 24, SIZE = 14, FRAME = 80;

export function startRain() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  canvas.id = 'rain';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  let drops = [];

  const resize = () => {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    ctx.font = `${SIZE}px Consolas, monospace`;
    drops = Array.from({ length: Math.ceil(innerWidth / COLUMN) }, (_, i) => drops[i] ?? -Math.random() * 90);
  };
  const draw = () => {
    if (document.hidden || document.documentElement.dataset.theme !== 'dark') return;
    // نمحو جزءًا بسيطًا كل مرة فيبقى ذيل خلف كل قطرة
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, .09)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#39ff14';
    drops = drops.map((row, i) => {
      if (row >= 0) ctx.fillText(GLYPHS[Math.floor(Math.random() * GLYPHS.length)], i * COLUMN, row * SIZE);
      return row * SIZE > canvas.height ? -Math.random() * 60 : row + 1;
    });
  };
  addEventListener('resize', resize);
  resize();
  setInterval(draw, FRAME);
}
