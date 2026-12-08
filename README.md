# Yangiyer Avtotest

Web ilovani mahalliy ishga tushirish uchun Node.js 22+, PostgreSQL va `Backend/.env.example` asosida tayyorlangan `Backend/.env` kerak. `DATABASE_URL` mavjud bazaga ulanishi va migratsiya bajarish huquqiga ega bo‘lishi kerak. Windows’da `run.bat` bog‘liqliklarni o‘rnatadi, migratsiyalarni qo‘llaydi va ikkala servisni ishga tushiradi. Web manzili `http://localhost:5173`, API porti `Backend/.env`dagi `PORT` qiymatidan olinadi (standart `5000`). Ubuntu VPS serveriga joylash uchun [server deploy qo‘llanmasi](docs/DEPLOYMENT.md)ga qarang.

| Ma’lumot | Saqlash joyi |
| --- | --- |
| Tarif narxlari va muddati, bepul biletlar, video va aloqa sozlamalari | `Data/web/settings.json`. Web va Android ishga tushganda `GET /api/content/settings.json` orqali o‘qiydi. Internet bo‘lmasa oxirgi yaroqli sozlamalar ishlatiladi. |
| Web savollari, variantlar, izohlar va mavzular | `Data/web/questions.json` |
| Kontent nashri | `Data/web/version.json`. Yangilaganda ikkala JSON faylidagi `ver`ni bir xil, oldingisidan katta Unix millisekundiga almashtiring. |
| Savol rasmlari | `Data/loyiha/img/`. O‘zgargan rasmni yangi nom bilan nashr qiling va savolda nomini yangilang. |
| Akkauntlar, sessiyalar, tarif huquqlari | Backend PostgreSQL bazasi |
| Kirgan foydalanuvchining savol natijalari, xatolari, tanlanganlari va marafoni | PostgreSQL’dagi `avtotest_progress`. Brauzer yuborilmagan o‘zgarishlarni akkaunt bo‘yicha saqlaydi. Bir bo‘lim ikki qurilmada tahrirlansa, oxirgi yozuv saqlanadi. |
| Mehmon natijalari, til, mavzu va shrift | Brauzer xotirasi |

Frontend odatda `/api` orqali so‘rov yuboradi. Vite dev server bu so‘rovlarni mahalliy backendga uzatadi. Boshqa joylashuv uchun build vaqtida `VITE_API_URL`ni sozlang. Backendga kontentni alohida diskdan berish uchun `AVTOTEST_DATA_DIR`ni o‘sha Data katalogiga yo‘naltiring.

Savol videolarining HLS paketlarini avtomatik yangilash uchun:

```powershell
$env:QUESTION_HLS_SECRET="<deployment-safe-local-secret>"
cd Backend
npm run media:watch-questions
```

Watcher `Data/videos/1_1.mp4` dan `1_20.mp4` gacha fayllarni kuzatadi. O‘zgargan yoki yangi fayl paydo bo‘lganda shu fayl uchun `Data/hls/<id>/` ichida 1080p, 720p, 480p va 360p AES-128 HLS paketini qayta chiqaradi. Real ishlashda secretni terminalda yoki backend environment’ida saqlang; source code, log yoki README ga yozmang.

Pullik web tariflari mavjud LMS paketlariga backenddagi `AVTOTEST_ODDIY_PACKAGE_ID` va `AVTOTEST_VIDEO_PACKAGE_ID` orqali bog‘lanadi. Tegishli faol enrollment bo‘lmasa, web akkaunt bepul tarifda ishlaydi. Android ilovasi ham shu API orqali kiradi va bilet ballarini sinxronlaydi. Telefonni ulash uchun [mobil qo‘llanma](Mobile/README.md)ga qarang. Google Sheets’dagi eski hisoblar uchun alohida ko‘chirish talab qilinadi.

Yangi akkaunt taxallus va parol bilan ochiladi. Taxallus 3–32 belgidan iborat va harf bilan boshlanadi. Lotin yoki kirill harflari, raqamlar, tutuq belgisi, chiziqcha va pastki chiziq ishlatiladi. Eski akkauntga avvalgi telefon yoki email orqali kirib, webdagi Profil sahifasida taxallus tanlash mumkin. Natijalar akkaunt identifikatoriga bog‘langan.
