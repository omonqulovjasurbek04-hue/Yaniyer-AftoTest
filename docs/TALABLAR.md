# Yangiyer Avtotest — talablar va amalga oshirilganlar

Haydovchilik guvohnomasi imtihoniga tayyorlov: web sayt va Android ilova.
Bu hujjat buyurtmachining barcha talablarini va ular qanday bajarilganini bir joyda jamlaydi.

**Holat belgilari:** ✅ tayyor · ⚠️ tayyor, lekin sozlash kerak · ⏳ keyingi bosqich

---

## 1. Umumiy

| | |
|---|---|
| Maqsad | O'zbekistondagi haydovchilik nazariy imtihoniga tayyorlov |
| Tillar | O'zbekcha (lotin), Ўзбекча (kirill), Русский |
| Savollar | 1311 ta · 66 ta bilet (20 tadan, oxirgisida 11 ta) · 20 ta mavzu |
| Backend | Yo'q. Natijalar telefonda (`localStorage`); login va litsenziya — Google Apps Script |

**Til qoidasi:** savollar faqat lotinda yoziladi, kirill avtomatik o'giriladi (`toCyr`). Rus tilida interfeys ruscha, savol matni o'zbekcha qoladi.

### Repo tuzilishi

| Papka | Nima |
|---|---|
| `Frontend/` | Web sayt (oddiy HTML/CSS/JS, build kerak emas) |
| `Mobile/` | Android ilova (Capacitor 8) + admin panel + Apps Script + savol qo'shish dasturi |
| `Backend/`, `deploy/` | Alohida loyiha (bu hujjatga kirmaydi) |
| `TheAbdullayevDev/videos` (alohida repo) | Video darsliklar (`videos/`, Git LFS) va yangilangan savollar bazasi (`content/`) |

---

## 2. Dizayn

- ✅ **Umumiy (web va ilovaning ichki ekranlari):** fon `#141414`, karta `#1b1b1b`, hover `#232323`, ramka `#2c2c2c`, matn `#f2f2f2`, yashil `#16a34a`, to'q sariq `#f59e0b`. Shrift Roboto, ikonlar inline SVG (stroke 1.8). Telefon ekraniga moslashgan.
- ✅ **Ilova bosh sahifasi, tariflar ekrani** — qora-oltin uslub (`#07070a`, oltin `#d4af37` / `#f3d98b`): raqamli bo'limlar ro'yxati, progress chizig'i, "Bilet N" tugmasi. Shrift internetsiz ishlashi uchun Roboto qoldi.
- ✅ Brend nomi/logotipi — joy egallovchi. Boshqa saytning nomi, logotipi, matni ishlatilmaydi.

---

## 3. Web sayt (`Frontend/`)

- ✅ Bo'limlar: Mavzular, Biletlar, Sozlamali test, Maxsus testlar · Xatolarim, Saqlanganlar · Imtihon (20 savol, 25 daqiqa, 3-xatoda yiqiladi), Marafon, Omon qolish, Blits-test · Yo'l belgilari, Qoidalar, Shpargalka.
- ✅ Biletlar va Mavzularda XATO javobda savol rasmi o'rnida video avtomatik o'ynaydi (`<video autoplay muted playsinline controls>`); video bo'lmasa rasm qoladi.
- ✅ 20 ta savol videosi `Data/videos/` ichida; backend `/api/content/videos/<id>.mp4` orqali uzatadi va HTTP Range so'rovlarini qo'llaydi.
- ✅ PostgreSQL faqat video metama'lumotlarini saqlaydi; MP4 fayllari ma'lumotlar bazasiga yuklanmaydi.

---

## 4. Android ilova (`Mobile/`)

### 4.1 Ekranlar

| Ekran | Tarkibi |
|---|---|
| Kirish | Login + parol + ism familiya, til tanlash, **"Bepul sinab ko'rish"** |
| Bosh sahifa | Headerda o'rtada til (UZ / ЎЗ / RU), o'ngda umumiy foiz. Salomlashuv, natija, qolgan kunlar, "Bilet N". 12 ta bo'lim: Biletlar, Mavzular, Maxsus testlar, Imtihon, Marafon, Omon qolish, Blits-test, Xatolarim, Saqlanganlar, Yo'l belgilari, Shpargalka, Tariflar |
| Test | Savol raqamlari paneli, rasm/video, F1…F6 variantlar, izoh, taymer, saqlash (☆), surish bilan o'tish, rasmni kattalashtirish |
| Profil | Faqat o'quvchi ma'lumoti (ism, login, muddat), tarif, eng pastda versiya. Tepada o'ngda ⚙ |
| Sozlamalar | Avtomatik o'tish, javoblarni aralashtirish, imtihon ko'rinishi · til · matn o'lchami (namuna bilan) · **Savollarni yangilash** · ilovani yangilash · natijalarni tozalash |

Test qoidalari: imtihon — 20 tasodifiy savol, 1500 s, 3-xatoda to'xtaydi (≤2 xato = o'tdi) · Blits — 180 s · Omon qolish — birinchi xatogacha · Marafon — barcha savollar, joyi saqlanadi · bilet "o'tdi" = ≤2 xato.

### 4.2 Litsenziya (login)

- ✅ O'qituvchi admin panelda login/parol yaratadi; birinchi kirishda (internet kerak) login qurilmaga biriktiriladi, keyin ilova **to'liq offline**.
- ✅ Muddat birinchi kirishdan hisoblanadi. Server vaqti bilan farq saqlanadi; telefon soatini orqaga surish → qulf.
- ✅ Internet bo'lsa har 6 soatda tekshiruv: bloklash, uzaytirish, yangi APK versiyasi shu orqali yetib boradi.
- ✅ Bir login = bitta qurilma. Boshqa qurilmada kirilsa, eskisi "qayta kirish kerak" bo'ladi.

### 4.3 Tariflar

| | Bepul | 1 oylik (`oddiy`) | 15 kunlik · Premium (`video`) |
|---|---|---|---|
| Narx | — | 500 000 so'm | 689 000 so'm |
| Login | kerak emas | kerak | kerak |
| Biletlar | 1 va 2 | hammasi | hammasi |
| Boshqa bo'limlar | Xatolarim, Saqlanganlar | hammasi | hammasi |
| Videolar | faqat 1-bilet | faqat 1-bilet | hammasi |

- ✅ **1-bilet videolari hamma uchun tekin** (`APP.freeVideoTickets: [1]`), bepul biletlar soni `APP.freeTickets: 2`.
- ✅ Yopiq bo'lim/bilet — qulf belgisi, bosilsa Tariflar ekrani.
- ✅ Tariflar ekrani: ikkita karta, joriy tarif belgisi, **"Sotib olish"** → Telegram (tarif, login, ism xabarga yoziladi).
- ✅ Admin panel: login yaratishda tarif tanlanadi (muddat avtomatik 15/30 kun), jadvalda "Tarif" ustuni va almashtirish tugmasi. Google Sheets'da "Tarif" ustuni (bo'sh = `oddiy`).
- ⚠️ `APP.telegram` hali bo'sh — Telegram akkauntini yozish kerak.
- ⚠️ `Code.gs` o'zgargan — Apps Script'da **Deploy → Manage deployments → New version** qilish kerak.

### 4.4 Video darsliklar

- ✅ Video faqat **Biletlar** bo'limida.
- ✅ Xato javobdan keyin video rasm o'rnida avtomatik o'ynaydi (ovozsiz).
- ✅ Video ochiq biletlarda rasm chap pastida **▶ Video** tugmasi — javobdan oldin ham ko'rish mumkin; ✕ bilan rasmga qaytadi. O'ynayotgan video qayta chizishda to'xtamaydi.
- ✅ Video yopiq bo'lsa, xato javobdan keyin rasm pastida **kichik** oyna: "Video darslik — Premium tarifda" + "Sotib olish" (rasm ko'rinib turadi).
- ✅ **Oldindan yuklash:** bilet ochilganda barcha videolari orqa fonda yuklanadi (2 parallel, joriy savoldan boshlab), faqat ilova xotirasida (galereyaga emas). Biletdan chiqilganda o'chiriladi. Tepada `⬇ 5/20`.
- ✅ Manzil: `APP.videoBase + "<bilet>_<savol>" + APP.videoExt`. Hozir (sinov): `https://media.githubusercontent.com/media/TheAbdullayevDev/videos/main/videos/` + `.mov`.
  `raw.githubusercontent.com` **ishlamaydi** — LFS faylda ko'rsatkich qaytaradi.
- ✅ Siqish: 720p H.264 + AAC, `faststart`, nom va `.mov` kengaytma o'zgarmaydi. 1-bilet: **680 MB → 108 MB**.
- ⚠️ GitHub'da hozircha faqat 1-bilet videolari bor. GitHub LFS oylik trafik limiti ko'p foydalanuvchiga yetmaydi → o'z serveri kerak (`videoBase` ni almashtirish kifoya).

### 4.5 Savollarni yangilash (APK chiqarmasdan)

- ✅ **Savol qo'shish dasturi** (`Mobile/editor/`, `savol-qoshish.bat`) — kompyuterda, `http://localhost:5577`:
  biletlar ro'yxati, qidiruv, savol qo'shish/tahrirlash/o'chirish, variantlar va to'g'ri javob, rasm (1280 px gacha avtomatik kichraytiriladi), mavzu (yangisi ham), izoh, bilet/tartib raqami, video nomi, kirillcha ko'rinish. **"E'lon qilish"** → `videos` repodagi `content/` ga git push.
- ✅ Telefon internetga ulanganda `content/version.json` ni tekshiradi → "Yangi savollar bor" (bosh sahifa va Sozlamalar).
- ✅ Sozlamalar → **"Savollarni yangilash"**: `questions.json` va faqat yangi rasmlar (IndexedDB'ga) yuklanadi, keyin offline ishlaydi. Natijalar, xatolar, saqlanganlar saqlanadi (savol ID o'zgarmaydi).
- ✅ Manzil: `APP.contentBase` (hozir `raw.githubusercontent.com/.../videos/main/content/`, kesh ~5 daqiqa).
- ⏳ APK yig'ilganda ichiga eski baza tushadi — e'lon qilingan eng so'nggi bazani APK'ga ham qo'shish.

---

## 5. Ma'lumot formati

**Web (`bundled-data.js` → `js/data.js`):**
`{ id, q:{uz,kr,ru}, options:[{uz,kr,ru}], correct, image, video, topic, ticket, explanation }`

**Ilova va savol qo'shish dasturi (ixcham):**
```
[id, bilet, raqam, savol, [variantlar], to'g'ri_indeks, rasm|0, mavzu, izoh|0, video|0]
```
`content/questions.json`: `{ ver, built, topics: [[kalit, uz, ru], ...], q: [...] }` · `content/version.json`: `{ ver, built, count }`.
Yangi rasm nomi har safar yangi (`<id>-<vaqt>.jpg`) — telefon uni "yangi" deb yuklab oladi.

---

## 6. Sozlamalar (`Mobile/www/js/config.js`)

| Kalit | Ma'nosi | Hozir |
|---|---|---|
| `version` | APK versiyasi (`build.gradle` bilan bir xil) | `1.0.0` |
| `api` | Apps Script `/exec` manzili | sozlangan |
| `checkEveryHours` | Litsenziya tekshiruvi oralig'i | 6 |
| `wipeOnLock` | Muddat tugasa natijalarni o'chirish | `false` |
| `contentBase` | Savollar bazasi manzili | GitHub `content/` |
| `telegram` | "Sotib olish" akkaunti | ⚠️ bo'sh |
| `videoBase`, `videoExt` | Video manzili va kengaytmasi | GitHub LFS, `.mov` |
| `freeTickets`, `freeVideoTickets` | Bepul biletlar, tekin videoli biletlar | `2`, `[1]` |
| `plans` | Tariflar: kalit, kun, narx, video | 15 kun/689 000/video · 30 kun/500 000 |
| `devSkipLicense` | Sinov uchun loginsiz. **APK'da doim `false`** | `false` |

---

## 7. Buyruqlar (`Mobile/` papkasida)

| Vazifa | Buyruq |
|---|---|
| Savollarni qayta yig'ish | `node tools/build-data.js` (`npm run data` — rasmlarni ham siqadi) |
| Imzolangan APK | `npm run apk` → `dist/PravaTest-<versiya>.apk` |
| Sinov nusxasi (eski ilova yonida) | `npm run apk -- -V2` → "Prava test v2", `uz.pravatest.app.v2` |
| Videolarni siqish | `videolarni-siqish.bat [bilet|all]` (ffmpeg o'zi yuklanadi, tayyorlari o'tkaziladi) |
| Savol qo'shish | `savol-qoshish.bat` |
| GitHub'ga: ilova → `Mobile/` | `github-yuklash.bat ["izoh"]` |
| GitHub'ga: sayt → `Frontend/` | `..\web-github-yuklash.bat ["izoh"]` |
| Telefonga o'rnatish (Wi-Fi) | `adb install -r dist\...apk` (`ADB_MDNS_OPENSCREEN=1` — avtomatik ulanish) |

---

## 8. Xavfsizlik

- APK imzolash kaliti (`Mobile/keystore/`, `*.jks`, `keystore.properties`) **repoga kirmaydi** — yuklash skripti topsa to'xtaydi. Kalit yo'qolsa ilovani yangilab bo'lmaydi → alohida zaxirada saqlang.
- Admin kalit (`adminKey`) faqat Google Sheets'da va admin brauzerida.
- Repo private; `config.js` dagi Apps Script manzili repo a'zolariga ko'rinadi.

---

## 9. Ochiq masalalar

1. ⚠️ `APP.telegram` ni to'ldirish.
2. ⚠️ Yangilangan `Code.gs` ni deploy qilish (tariflar shundan keyin ishlaydi).
3. ⚠️ Savol qo'shish dasturida birinchi "E'lon qilish" (`content/` hali GitHub'da yo'q).
4. ⚠️ Qolgan biletlar videolarini siqish va yuklash; doimiy video serveri.
5. ⏳ Web saytda videolarni server manzilidan o'ynatish.
6. ⏳ APK'ni e'lon qilingan eng so'nggi savollar bazasi bilan yig'ish.
