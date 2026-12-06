/* Mobil ilova uchun ma'lumot tayyorlash: node tools/build-data.js
   - Data/bundled-data.js (asl manba, o'zgartirilmaydi) + Frontend/loyiha/js/data.js dan savollarni oladi
   - videolarni APK ga qo'shmaydi (faqat nomini yozadi — serverdan o'ynatiladi), har savol rasmini haqiqiy fayl kengaytmasi bilan topadi
   - www/data/questions.js va tools/images.json (siqiladigan rasmlar ro'yxati) yozadi */
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = path.resolve(__dirname, '..', '..');
const ROOT = path.join(REPO, 'Frontend');
const FRONT = path.join(ROOT, 'loyiha');
const DATA = path.join(REPO, 'Data');
const OUT = path.resolve(__dirname, '..', 'www');

const ctx = {}; ctx.globalThis = ctx;
for (const f of [path.join(DATA, 'bundled-data.js'), path.join(FRONT, 'js', 'data.js')]) {
  if (fs.existsSync(f)) vm.runInNewContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
}
const DB = ctx.DB;
const bank = fs.existsSync(path.join(DATA, 'web', 'questions.json'))
  ? JSON.parse(fs.readFileSync(path.join(DATA, 'web', 'questions.json'), 'utf8'))
  : null;
const sourceQuestions = DB ? DB.questions : (bank ? bank.q : null);
if (!sourceQuestions) throw new Error('Savollar manbai topilmadi: Data/web/questions.json');

const images = [], seen = new Map();
function resolveImage(p) {
  if (!p) return 0;
  const name = path.basename(p);
  const dataBase = path.join(DATA, 'images', name).replace(/\.(jpg|jpeg|png|webp)$/i, '');
  const requested = path.join(DATA, 'images', name);
  const base = dataBase;
  const candidates = [base + '.webp', requested, base + '.jpg', base + '.png', base + '.jpeg'];
  for (const src of [...new Set(candidates)]) {
    if (!/(\.jpg|\.jpeg|\.png|\.webp)$/i.test(src) || !fs.existsSync(src)) continue;
    if (seen.has(src)) return seen.get(src);
    // Format kengaytmadan, faylning haqiqiy imzosidan aniqlanadi.
    const head = Buffer.alloc(12);
    const fd = fs.openSync(src, 'r');
    fs.readSync(fd, head, 0, 12, 0);
    fs.closeSync(fd);
    const isPng = head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    const isWebp = head.toString('ascii', 0, 4) === 'RIFF' && head.toString('ascii', 8, 12) === 'WEBP';
    const ext = isWebp ? '.webp' : isPng ? '.png' : isJpeg ? '.jpg' : path.extname(src).toLowerCase();
    const name = path.basename(base) + ext;
    images.push({ src, dst: path.join(OUT, 'img', name) });
    seen.set(src, name);
    return name;
  }
  console.warn('Rasm topilmadi:', p);
  return 0;
}

// Brend: logo.webp (yoki logo.png) — rasmsiz savollarda rasm o'rnida; logo2.png — ilova ichidagi logo (kichik PNG)
const RAS = path.join(DATA, 'images');
if (fs.existsSync(path.join(RAS, 'logo.webp'))) images.push({ src: path.join(RAS, 'logo.webp'), dst: path.join(OUT, 'img', 'logo.webp') });
else if (fs.existsSync(path.join(RAS, 'logo.png'))) images.push({ src: path.join(RAS, 'logo.png'), dst: path.join(OUT, 'img', 'logo.jpg') });
if (fs.existsSync(path.join(RAS, 'logo2.png'))) images.push({ src: path.join(RAS, 'logo2.png'), dst: path.join(OUT, 'img', 'brand.png'), w: 256, png: true });

// Ixcham format: [id, bilet, raqam, savol, [variantlar], to'g'ri, rasm|0, mavzu, izoh|0, video|0]
// video — faqat fayl nomi kengaytmasiz (masalan "1_1"). Videolar APK ga kirmaydi: serverdan APP.videoBase + nom + APP.videoExt
const vidName = v => v ? path.basename(v).replace(/\.[^.]+$/, '') : 0;
const Q = DB
  ? sourceQuestions.map(q => [q.id, q.ticket, q.n, q.q.uz, q.options.map(o => o.uz), q.correct, resolveImage(q.image), q.topic, q.explanation ? q.explanation.uz : 0, vidName(q.video)])
  : sourceQuestions.map(q => [q[0], q[1], q[2], q[3], q[4], q[5], resolveImage(q[6]), q[7], q[8] || 0, vidName(q[9])]);
const topics = DB
  ? DB.topics.map(t => [t.key, t.name.uz, t.name.ru])
  : bank.topics.map(t => [t[0], t[1], t[2]]);

fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'img'), { recursive: true });
const stamp = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, 'data', 'questions.js'),
  `/* Avtomatik yaratilgan (${stamp}) — qo'lda tahrirlamang. Manba: Data/bundled-data.js. Qayta yaratish: npm run data */\n` +
  `window.QDATA = ${JSON.stringify({ built: stamp, topics, q: Q }, null, 2)};\n`);
fs.writeFileSync(path.join(__dirname, 'images.json'), JSON.stringify(images, null, 1));
console.log(`Savollar: ${Q.length}, biletlar: ${new Set(Q.map(q => q[1])).size}, mavzular: ${topics.length}, rasmlar: ${images.length}`);
