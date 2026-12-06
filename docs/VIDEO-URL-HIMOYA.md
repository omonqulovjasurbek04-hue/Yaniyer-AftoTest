# Video URL va fayllarni himoyalash

## Tekshirilgan holat

- Frontend Video.js orqali savol videosini o‘ynatadi. Render hozir 20 ta MP4 manbadan foydalanadi; HLS paketlari lokal `Data/hls` ichida, production’da yo‘q.
- `/api/content/hls/:id/access` login yoki mehmon sessiyasini tekshirib, bitta video uchun odatda 5 daqiqalik (server sozlamasida ko‘pi bilan 15 daqiqalik) `HttpOnly` playback cookie beradi. Playerga token yozilmagan backend proksi URL qaytadi.
- 2026-12-06 repo private qilinishidan oldin GitHub raw’dagi `Data/videos/1_1.mp4` anonim so‘rovga `200 OK` qaytargan. Repo private qilingach, shu anonim manzil `404` qaytardi. Oldin olingan nusxalar va keshlarga ta’sir qilishning iloji yo‘q.

## Joriy yechim

Backend `HttpOnly`, `Secure` (production), `SameSite=Strict` playback cookie beradi. Cookie video va sessiya ma’lumotlari bilan HMAC orqali imzolangan, muddati cheklangan hamda faqat shu videoning media yo‘liga bog‘langan. Player `/api/content/hls/session/play/1_1/master.m3u8` yoki `/api/content/hls/session/mp4/1_1` kabi proksi URL oladi; URLning o‘zi boshqa brauzerda ishlamaydi. Backend MP4, HLS master, variant playlist, segment va AES kalit so‘rovlarining har birida cookie’ni tekshiradi. Boshqa saytdan kelgan so‘rovni `Sec-Fetch-Site` tekshiruvi rad etadi. Media javoblari `private, no-store`.

Playback cookie `SameSite=Strict` va `Sec-Fetch-Site` tekshiruvi bilan bog‘langan, shuning uchun frontend va API bir origin bo‘lishi kerak (`/api` rewrite). `VITE_API_URL` boshqa originga qo‘yilsa HLS/MP4 `403` qaytaradi.

Frontendga faqat backendning `/api/content/hls/...` proksi manzili beriladi; haqiqiy serverdagi fayl yo‘li frontend konfiguratsiyasida bo‘lmaydi. MP4 uchun backend `Range` so‘rovlariga javob beradi. Cookie ichidagi token HMAC bilan **imzolangan**, shifrlanmagan: uni olgan kishi payloadni o‘qishi mumkin, lekin server kalitisiz o‘zgartira olmaydi. `fetchWithAuth` faqat belgilangan API origin va `/api` yo‘liga login tokeni/cookie qo‘shadi; tashqi media manzillariga credentials yubormaydi. Eski tokenli `/play/:token` va `/mp4/:token` endpointlari mavjud sessiyalar uchun vaqtincha saqlangan; yangi grant ularga token bermaydi.

Shifrlangan savol HLS playlisti uchun `key.bin` ham shu URL va cookie tekshiruvidan o‘tadi: server kalitni saqlamaydi, `question/1_x` nomidan HMAC bilan 16 bayt kalit hosil qiladi. 2026-12-06 da barcha 20 ta lokal paket `npm run media:encrypt-questions -- --force` bilan AES-128 qayta shifrlandi (46 variant playlist; 20/20 birinchi segment hosil qilingan kalit bilan deshifrlandi). Production’da `Data/hls` hali yo‘q va paketlar production `QUESTION_HLS_SECRET` yoki `MEDIA_SIGNING_SECRET` bilan qayta tayyorlanishi shart:

```
QUESTION_HLS_SECRET=<production-secret> npm run media:encrypt-questions -- --force
```

Skript secret berilmasa ishlamaydi; kalitni Git’ga yozmang.

Cookie’ni ham ko‘chirgan texnik foydalanuvchini yoki ekran yozuvini bu usul to‘liq to‘xtatmaydi. Cookie 15 daqiqagacha amal qiladi; sessiya bekor qilingandan keyin eski grant shu muddat tugaguncha ishlashi mumkin. Brauzer DevTools’ida media URL ko‘rinadi, ammo imzolangan token URL ichida bo‘lmaydi. Mehmon uchun ochiq Bilet 1 videolari pullik kurs kontenti bilan bir xil maxfiylik darajasida emas.

## Nima yordam bermaydi

- `video.src` va Network so‘rovini foydalanuvchi brauzeridan mutlaqo yashirib bo‘lmaydi. Player video baytlarini olishi shart.
- `fetch(...).blob()` bilan `blob:` URL chiqarish Elements panelida asl URLni berkitadi, ammo Network so‘rovi va video baytlari ko‘rinadi. Hozir player bu usulni ishlatmaydi: MP4 fallback cookie bilan himoyalangan backend URL orqali `Range` bilan oqim sifatida olinadi. `blob` butun faylni oldindan yuklab, izlash va xotira sarfini yomonlashtiradi; HLS sifat almashtirishga ham mos emas.
- MP4 faylni `images.png` deb nomlash yoki `image/png` deb yuborish shifrlash emas: player dekodlashda xato qilishi mumkin, haqiqiy kontent turi tekshiruvda baribir bilinadi. URLning oxiri nomsiz bo‘lishi mumkin, lekin access tekshiruvi asosiy himoyadir.
- Backendda shifrlab, keyin backendda qayta ochib MP4 yuborish brauzerga keladigan baytlarni himoyalamaydi. HTTPS yo‘ldagi trafikni shifrlaydi. HLS AES-128 segmentlarni saqlashda shifrlashi mumkin, ammo playerga kerakli kalitni vakolatli sessiyaga yetkazish shart; bu DRM emas.
- Cookie’ni ko‘chirgan kishi uning muddati tugaguncha media so‘rovini qaytara olishi mumkin. HLS kaliti bir marta berilgach, foydalanuvchi uni va segmentlarni saqlab qolishi mumkin; kalit endpointidagi muddat oldin olingan baytlarni yo‘q qilmaydi.
- Backend proksi video baytlarini brauzerga uzatgani uchun ular Network panelida ko‘rinadi va texnik foydalanuvchi tomonidan saqlanishi mumkin. `stream` javobi yoki o‘ng tugmani yashirish yuklab olishni to‘liq to‘xtatmaydi. "Faqat frontend so‘rovi"ni ishonchli aniqlash mumkin emas; server foydalanuvchi sessiyasi va kontent huquqini tekshirishi kerak.
- F12, o‘ng tugma, CORS yoki Referer bloklari mustaqil himoya emas.

## Keyingi zarur ishlar

1. Repo private qilindi. Manba MP4/HLS fayllarni Git tarixidan ajratib, yopiq object storage’ga ko‘chirish kerak. Git tarixini qayta yozish hamma klonlarga ta’sir qiladi va alohida reja talab etadi. Oldin ommaviy bo‘lgan fayllar nusxalari yoki keshlari yo‘qolishini kafolatlab bo‘lmaydi.
2. 20 ta HLS paketini yopiq storage’ga joylash, backendda manifest/segmentlarni shu storage’dan ruxsat bilan uzatish va sifat tanlashni real brauzerlarda sinash. `Data/hls` production’da bo‘lmaguncha sifat menyusi chiqmaydi.
3. Lokal 20 paket AES-128 bilan qayta tayyorlandi (20/20 kalit bilan deshifrlandi); production kaliti bilan qayta paketlash, yopiq storage’ga o‘tkazish va kalit endpointi bilan real brauzerda sinash qoldi. Yuqori qiymatli pullik kontent uchun Widevine/FairPlay/PlayReady DRM xizmatini alohida baholash; narx va qurilma mosligini oldindan tekshirish.
4. Anonim, boshqa sessiya, muddati o‘tgan va ko‘chirilgan URL holatlarini staging’da sinash; real mobil/Safari playback va 15 daqiqalik muddat oxirini tekshirish.

Asos: `docs/skills/video-protection/SKILL.md`, `docs/skills/video-protection/VIDEO-ANTI-COPY-ADDONS.md`, `docs/skills/api-security/SKILL.md` va loyiha backend kodi.
