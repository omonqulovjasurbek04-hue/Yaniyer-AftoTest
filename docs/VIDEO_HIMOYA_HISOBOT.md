# Video himoyasi bo'yicha hisobot (eavto-test-uz-y3zp.onrender.com)

**Sana:** 2026-12-06
**Natija:** mehmon hisobi bilan Bilet 1 dagi 20 ta videoning hammasi taxminan 2 daqiqada to'liq MP4 sifatida yuklab olindi.

## Qanday yuklab olindi (qadam-baqadam)

1. `POST /api/auth/guest` orqali mehmon sifatida kirildi. Ro'yxatdan o'tish yoki parol kerak bo'lmadi.
2. Har bir savol uchun ilova `POST /api/content/hls/1_N/access` so'rovini yuboradi. Javobda `{"url":"/api/content/hls/mp4/<JWT>","type":"mp4"}` keladi.
3. Shu `url` sahifa ichidan oddiy `fetch()` bilan chaqirildi. Server **butun MP4 faylni** (`200`, `video/mp4`) qaytardi.
4. Olingan blob `<a download>` orqali diskka saqlandi.
5. 2–4-qadamlar 1 dan 20 gacha bo'lgan barcha savollar uchun skript bilan avtomatik takrorlandi.

**Tekshirildi va ishlaydi:** sessiya cookie'sisiz terminaldan (`curl`) shu link `403` qaytaradi. Sessiya va token bog'lanishi to'g'ri ishlaydi. Muammo boshqa joyda.

## Ochiq tomonlar

| # | Muammo | Nima uchun xavfli |
|---|---|---|
| 1 | Video **shifrlanmagan oddiy MP4** sifatida bitta fayl bo'lib beriladi | Linkni olgan har kim to'liq, tayyor faylni oladi |
| 2 | Token **bir necha marta ishlatiladi** (`<video>` ishlatgan linkni `fetch()` qayta yuklay oldi) | Bitta token bilan faylni xohlagancha yuklash mumkin |
| 3 | `/mp4/` endpointi so'rovni `<video>` elementi yuborganmi yoki skriptmi, farqlamaydi | Brauzer konsolidan ommaviy yuklash mumkin |
| 4 | `/access` endpointida **rate limit yo'q** | 20 ta video taxminan 2 daqiqada, ketma-ket olindi |
| 5 | `assetId` **ketma-ket va oldindan ma'lum** (`1_1` … `1_20`) | Skript barcha videolarni oson aylanib chiqadi |
| 6 | **Mehmon** hisobi bepul videolarga to'liq kira oladi | Ro'yxatdan o'tmasdan, cheksiz mehmon sessiyasi ochish mumkin |
| 7 | Videoda foydalanuvchiga xos **watermark yo'q** | Video tarqalib ketsa, kim chiqarganini aniqlab bo'lmaydi |

## Nimani yopish kerak (muhimlik tartibida)

**Muhim haqiqat:** brauzer ijro eta oladigan har qanday videoni 100% himoyalab bo'lmaydi. Ekranni yozib olish har doim mumkin. Maqsad yuklab olishni **qiyin, sekin va izlanadigan** qilish.

1. **MP4 o'rniga shifrlangan HLS (AES-128) ishlatish.** Videoni 4–6 soniyalik segmentlarga bo'lish va kalitni `/key` endpointi orqali qisqa muddatli token bilan berish kerak. Shunda bitta `fetch` bilan butun faylni olib bo'lmaydi. Kuchli yuklovchilar (`ffmpeg`, `yt-dlp`) uchun bu baribir to'siq emas, lekin oddiy usul yopiladi.
2. **Haqiqiy himoya kerak bo'lsa, DRM ishlatish** (Widevine + FairPlay, masalan Bunny Stream, Cloudflare Stream, Mux, VdoCipher orqali). Bu yuklab olishni haqiqatan to'xtatadigan yagona usul.
3. **Token bir martalik va qisqa bo'lsin.** Token birinchi so'rovdan keyin bekor qilinsin (yoki faqat Range so'rovlariga ruxsat berilsin), TTL 60–120 soniyadan oshmasin. Tokenni IP yoki User-Agent'ga ham bog'lash mumkin.
4. **Rate limit qo'yish.** `/access` va `/mp4` uchun bitta foydalanuvchiga, masalan, daqiqasiga 5–6 ta yangi video. Undan oshsa vaqtincha bloklash va log yozish kerak.
5. **Mehmon hisobini cheklash.** Bir IP yoki qurilmadan ochiladigan mehmon sessiyalari sonini cheklash, mehmonga esa faqat 1–2 ta namunaviy video berish kerak.
6. **Ko'rinadigan, foydalanuvchiga xos watermark** (ID yoki taxallus) qo'shish, server tomonda yoki player ustida harakatlanuvchi overlay qilib. Bu yuklashni to'xtatmaydi, lekin tarqatganni topishga yordam beradi.
7. *(Yordamchi, yolg'iz o'zi yetarli emas)* `/mp4` da `Sec-Fetch-Dest: video` sarlavhasini tekshirish. Bu konsoldagi oddiy `fetch()` ni to'xtatadi, lekin sarlavhani soxtalashtirish oson.

**Tavsiya:** tez natija uchun 3, 4, 5-bandlar (bir kunlik ish). To'liq himoya uchun 2-band (DRM xizmati).
