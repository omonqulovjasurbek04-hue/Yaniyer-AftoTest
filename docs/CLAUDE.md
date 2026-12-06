# Loyiha: haydovchilik imtihoniga tayyorlov sayti (prava test)

## Maqsad
O'zbekistondagi haydovchilik guvohnomasi imtihoniga tayyorlov veb-sayti.
Tillar: O'zbekcha (lotin), Ўзбекча (kirill), Русский.

## Texnologiyalar
- **Tailwind CSS 3.4** — `css/input.css` manba, `css/main.css` esa build natijasi.
- **Font Awesome 7.3.1** (CDN) + 5.15.4 (zaxira) — barcha ikonkalar uchun.
- Sof HTML/CSS/JS, ma'lumotlar `localStorage`da, backend yo'q.

## Papka tuzilishi
- `index.html` — bosh sahifa.
- `../Data/` — savollar (`bundled-data.js`), rasmlar (`images/`), videolar (`videos/`).
- `pages/`, `js/`, `css/` — sahifalar, logika, uslublar.
- `css/input.css` — Tailwind manbasi. `css/main.css` ni **qo'lda tahrirlamang**.
- `tailwind.config.js` — ranglar, shrift, radius sozlamalari.

## Build
```powershell
npm install          # birinchi marta
npm run build        # css/input.css -> css/main.css (minify)
npm run watch        # ishlab chiqishda avtomatik qayta yig'ish
```
HTML/CSS/JS o'zgargach `npm run build` ni ishga tushiring (yoki `npm run watch`).

## Dizayn qoidalari
- Fon `#141414`, karta `#1b1b1b`, hover `#232323`, ramka `#2c2c2c`, matn `#f2f2f2`, yashil `#16a34a`, to'q sariq `#f59e0b`.
- Tailwind ranglari: `bg`, `card`, `card-h`, `line`, `ink`, `mute`, `brand`, `brand-d`, `orange`, `danger`, `danger-d`.
- Shrift: Roboto. Markazda ~750px ustun. Kartalar: 1px ramka, 6px radius.
- Ikonkalar: **Font Awesome** (`<i class="i fa-solid fa-...">`). Inline SVG ishlatilmaydi.
- Ikonka qidirish: https://fontawesome.com/search
- JS ichida ikonka: `UI.icon('book')` yoki `icon('check', 'chev')`.
- Hamma sahifa telefon ekranida ham to'g'ri ishlashi kerak.
- Brend nomi va logotip — joy egallovchi ("B").

## Ma'lumotlar
- `../Data/bundled-data.js` da 1311 ta savol bor.
- Har bir savol tuzilishi: `{ id, q:{uz,kr,ru}, options:[{uz,kr,ru}], correct, image, video, topic, ticket, explanation }`.
- Biletlar: 20 tadan (65 ta to'liq bilet + 11 ta qoldiq).
- Mavzular: faylda mavzu bo'lmasa kalit so'zlar bilan ajratiladi.

## Bo'limlar (bosh sahifadagi tugmalar)
- Mashq: Mavzular, Biletlar, Sozlamali test, Maxsus testlar
- Shaxsiy: Xatolarim, Saqlanganlar (localStorage)
- O'zingizni sinang: Imtihon (20 savol, 25 daqiqa, 3-xatoda yiqiladi), Marafon, Omon qolish, Blits-test
- Nazariya: Yo'l belgilari, Qoidalar, Shpargalka

## Asosiy funksiya: video
Biletlar va Mavzularda XATO javobda savol rasmi o'rnida video avtomatik o'ynaydi
(`<video autoplay muted playsinline controls>`). Video bo'lmasa rasm qoladi.
Video manbasi: `../Data/videos/` (hozircha bo'sh).

## Ish tartibi
- Avval reja tuzing va menga ko'rsating, keyin bosqichma-bosqich yozing.
- Backend hozircha yo'q: hammasi frontend, ma'lumotlar localStorage'da.
