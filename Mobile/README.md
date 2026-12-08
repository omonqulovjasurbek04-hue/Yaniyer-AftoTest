# Mobil ilova (APK) — o'rnatish va yangilash qo'llanmasi

## Web akkaunti va bilet natijalari

Ilova web bilan bir xil Express API va PostgreSQL bazasidan foydalanadi. Webda tanlangan taxallus va parol bilan kiring. Biletlar oynasida akkauntning eng yaxshi ballari ko‘rinadi. Internet uzilsa, natijalar qurilmada shu akkaunt uchun navbatga yoziladi.

- **Brauzerda sinash.** Backend va webni ishga tushiring. `Mobile/` ichida `npm run preview` mobil interfeysni `http://localhost:5174` da ochadi. Web `http://localhost:5173` da ishlaydi. Ikkala server ham `Backend/.env` dagi portga murojaat qiladi.
- **Android telefon, USB orqali.** USB debugging yoqilgan telefonda `adb reverse tcp:5000 tcp:5000` bajaring. Backend kompyuterda 5000 portida ishlashi kerak. `Mobile/` ichida `npm run sync`, keyin `npm run open` orqali Android Studio’da debug ilovasini ishga tushiring. Boshqa port tanlansa, ikkala adb porti va `AVTOTEST_API_URL`ni moslang.
- **Mustaqil telefon yoki release APK.** `AVTOTEST_API_URL` muhit o‘zgaruvchisini telefon kira oladigan haqiqiy HTTPS backendning `/api` manziliga sozlab, `npm run apk` bajaring. Backend bilan bog‘lanish uchun USB talab qilinmaydi.
- **Umumiy kod.** `tools/prepare-session.js` sinxronlashdan oldin webdagi sessiya va natija modullarini APK tarkibiga joylaydi. Asl modullar `Frontend/src/lib/`da.

Quyidagi Google Sheets bo‘limlari eski APK va uning ma’muriy vositalariga tegishli.

Bu papkada uch qism bor:

| Papka | Nima | Qayerda ishlaydi |
|---|---|---|
| `www/` | O'quvchilar ilovasi: biletlar, mavzular, imtihon, marafon va h.k. Faqat rasmlar, video yo'q, to'liq offline | Telefonda (APK) |
| `apps-script/Code.gs` | Login, muddat va bloklash serveri | Google Sheets ichida |
| `admin/` | O'qituvchi paneli: login yaratish, bloklash, uzaytirish | Kompyuter brauzerida |

`tools/` ichida savollar va rasmlarni tayyorlaydigan skriptlar bor.

---

## 1. Google Sheets serverini sozlash (bir marta)

1. Google Drive'da yangi **Google Sheets** yarating, nomi masalan "Prava test — o'quvchilar".
2. **Kengaytmalar → Apps Script** ni oching. `Code.gs` dagi hamma narsani o'chirib, shu papkadagi `apps-script/Code.gs` ni joylang va saqlang.
3. Yuqoridagi funksiyalar ro'yxatidan **setup** ni tanlab **▶ Run** bosing. Google ruxsat so'raydi, ruxsat bering.
   Uchta varaq yaratiladi: **Oquvchilar**, **Sozlamalar**, **Jurnal**.
4. **Deploy → New deployment** → turi **Web app**:
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
   - **Deploy** bosing va chiqqan `https://script.google.com/macros/s/…/exec` manzilini nusxalang.
5. **Sozlamalar** varag'idagi `adminKey` qiymati admin panel paroli bo'ladi. Uni hech kimga bermang.

> Kodni keyin o'zgartirsangiz: **Deploy → Manage deployments → ✎ → Version: New version → Deploy**. Manzil o'zgarmaydi.

### Legacy parollarni hashga o'tkazish

Google Sheets'dagi eski `Parol` ustuni ochiq matn bo'lishi mumkin. Kod yangilangandan so'ng Apps Script'da
`migratePlaintextPasswordsToHash` funksiyasini bir marta ishga tushiring. Bu funksiya faqat ochiq matn
parollarni HMAC-SHA256 bilan saltlangan hashga o'tkazadi va uni idempotent ravishda qayta ishga tushirishga
xavfsiz. Migratsiyadan keyin Google Sheets hujjatini ham maxfiy tuting.

## 2. Admin panel (kompyuterda)

`admin/index.html` ni brauzerda oching, keyin **Ulanish** ni bosing va ikkita qiymatni kiriting:
- **Apps Script manzili** (`…/exec`);
- **adminKey**.

Panelda quyidagilarni qilasiz:
- **Yangi login:** "Tasodifiy" tugmasi login va parol yaratadi → "Qo'shish". Bir guruh uchun "Bir nechta yaratish" tugmasi bor. Yaratilgan ro'yxatni nusxalab yoki chop etib o'quvchilarga berasiz.
- **Jadval:** kim kirgani, ismi va familiyasi, telefoni, birinchi kirish, oxirgi faollik, ilova versiyasi va qolgan kunlar.
- **Bloklash / Ochish**, **+ kun** (muddatni uzaytirish), **Qurilma ↺** (o'quvchi telefonini almashtirganda), **Parol**, **✕** (o'chirish).
- **Ilova yangilanishi:** yangi APK versiyasi va havolasi (4-bo'limga qarang).

Xuddi shu ma'lumotlar Google Sheets'da ham turadi, xohlasangiz qo'lda tahrirlash mumkin.

## 3. Login qanday ishlaydi

1. O'quvchi ilovani birinchi marta ochadi → **login, parol, ism va familiya** kiritadi. **Bu safar internet kerak.**
2. Server login qaysi qurilmaga biriktirilganini yozadi. Muddat **birinchi kirgan kundan** boshlab hisoblanadi (standart 30 kun; har login uchun alohida berish mumkin).
3. Shundan keyin ilova **internetsiz** ishlaydi. Muddat telefonning o'zida tekshiriladi.
4. Muddat tugasa, ilova qulflanadi: "Foydalanish muddati tugadi".
5. Telefon soatini orqaga surib aldash ishlamaydi: ilova ko'rgan eng katta vaqtni eslab qoladi, vaqt orqaga ketsa qulflanadi.
6. Internet bo'lsa, ilova har 6 soatda serverni jim tekshiradi. Shu yo'l bilan **bloklash**, **uzaytirish** va **yangi versiya xabari** yetib keladi. O'quvchi **Profil → Yangilash** ni bosib ham tekshira oladi.
7. Bitta login faqat **bitta telefonda** ishlaydi. Boshqa telefondan kirib bo'lmaydi: "boshqa qurilmaga biriktirilgan" xabari chiqadi. O'quvchi telefonini almashtirsa, admin paneldan **Qurilma ↺** bosasiz.

## 4. APK yig'ish

Hammasi sozlangan: `android/` loyihasi yaratilgan, imzo kaliti `keystore/` papkasida. APK yig'ish uchun bitta buyruq yetadi:

```powershell
cd C:\YANGIYER_AVTO_TEST\mobile
npm run apk
```

Natija: `dist\PravaTest-<versiya>.apk`. Skript avval tekshiradi: `config.js` va `build.gradle` dagi versiyalar bir xilmi, `devSkipLicense` o'chirilganmi.

APK ni o'quvchilarga Telegram yoki Google Drive orqali yuboring. Ular "Noma'lum manbalardan o'rnatish"ga ruxsat berib o'rnatadi.

⚠️ **`keystore/` papkasini yo'qotmang.** Ichida imzo kaliti (`prava-release.jks`) va paroli (`keystore.properties`) bor. Papkani fleshka va shaxsiy Google Drive'ga zaxiralang. Keyingi har bir yangilanish **aynan shu kalit** bilan imzolanishi shart. Aks holda o'quvchilarning telefoni yangi APK ni eski ilova ustidan o'rnatmaydi.

Texnik izoh: Android Studio ichidagi Java 25 bilan ishlashi uchun Gradle **9.5.1** ga qotirilgan (`android/gradle/wrapper/gradle-wrapper.properties`). 9.6 va undan yangisi Capacitor'dagi AGP 8.x bilan ishlamaydi, shuning uchun Android Studio "Gradle'ni yangilang" desa, **rozi bo'lmang**.

Boshqa kompyuterda noldan sozlash: `npm install` → `npx cap add android` → Gradle versiyasini 9.5.1 qilish → `android/app/build.gradle` ga imzo sozlamasini qo'shish (hozirgi fayldan nusxa oling) → `powershell -ExecutionPolicy Bypass -File tools\make-icons.ps1` (ikonka, splash va qora tema).

**Logo:** ilova ikonkasi va ilova ichidagi logo `Data/images/logo2.png` dan olinadi. Manbada rasmi yo'q savollarda (396 ta) `Data/images/logo.png` banneri ko'rsatiladi. Logoni almashtirsangiz: `npm run data`, `tools\make-icons.ps1`, keyin `npm run apk`.

## 5. Yangi savol, bilet yoki rasm qo'shilganda (yangilanish chiqarish)

1. Asosiy loyihadagi manbalarni yangilang: `Data/bundled-data.js` va `Data/images/`.
2. `mobile` papkasida `npm run data` ni ishga tushiring. Savollar qayta yig'iladi, yangi rasmlar siqiladi.
3. Versiyani **ikki joyda** oshiring:
   - `www/js/config.js` → `version: '1.1.0'`;
   - `android/app/build.gradle` → `versionCode` ni 1 ga oshiring (masalan 1 → 2) va `versionName "1.1.0"` qiling.
4. `npm run apk`. U o'sha kalit bilan imzolaydi va `dist\PravaTest-1.1.0.apk` ni yaratadi.
5. APK ni Google Drive'ga yuklang → **Bo'lishish → Havolaga ega har kim** → havolani nusxalang.
6. Admin panel → **Ilova yangilanishi**: versiya `1.1.0`, APK havolasi, xabar ("Yangi biletlar qo'shildi") → **Saqlash**.
7. Internetga ulangan o'quvchilarda "Yangi versiya mavjud" chiqadi → **Yuklab olish** → o'rnatish. **Natijalari, xatolari va logini saqlanib qoladi.**

## 6. Cheklovlar (bilib qo'ying)

- **Bloklash faqat internet orqali yetib boradi.** Telefon hech qachon internetga ulanmasa, ilova muddati tugaguncha ishlayveradi. Muddat esa internetsiz ham tugaydi.
- **Savollar APK ichida turadi.** Muddat tugaganda ilova qulflanadi, lekin fayllarni telefondan o'chira olmaydi. Texnik bilimi bor odam APK ni ochib savollarni chiqarib olishi mumkin, bunga to'liq himoya yo'q. `config.js` da `wipeOnLock: true` qilsangiz, qulflanganda o'quvchining natijalari ham o'chadi.
- **Ilovani o'chirib qayta o'rnatish:** o'sha telefonda qurilma ID o'zgarmaydi (bir xil keystore bilan imzolangan bo'lsa), o'quvchi qayta kira oladi. Yangi telefonga o'tsa, **Qurilma ↺** kerak.
- **Parollar Sheets'da ochiq matnda turadi**, chunki o'qituvchi ularni ko'rib berishi kerak. Jadvalni hech kim bilan bo'lishmang.
- Google Apps Script bepul limitlari yuzlab o'quvchi uchun yetadi.

## 7. Kompyuterda sinab ko'rish (APK siz)

`www/index.html` ni Chrome'da oching (F12 → telefon rejimi). Serverga ulanmasdan sinash uchun `config.js` da vaqtincha `devSkipLicense: true` qiling. **APK yig'ishdan oldin uni `false` ga qaytaring!**

## Fayllar

```
mobile/
  www/                 ilova (APK ichiga shu kiradi)
    index.html
    css/app.css
    js/config.js       ← versiya, server manzili
    js/i18n.js         3 til
    js/store.js        natijalar (telefonda)
    js/license.js      login, muddat, bloklash
    js/app.js          ekranlar va test
    data/questions.js  avtomatik yaratiladi (npm run data)
    img/               911 ta siqilgan rasm (~69 MB), avtomatik yaratiladi
  apps-script/Code.gs  Google Sheets serveri
  admin/               o'qituvchi paneli
  tools/               build-data.js, compress-images.ps1
  package.json, capacitor.config.json
```
