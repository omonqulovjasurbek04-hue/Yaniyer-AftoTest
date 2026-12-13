# VIDEO_PROTECTION.md — savol videolari himoyasi

Branch: `security/video-protection` (`security/full-audit` ustidan). Holat: 0- va 1-bosqich bajarildi, 2–5-bosqich boshlanmagan.

**100% himoya yo'q.** Brauzer ijro etgan videoni ekran yoki kamera bilan yozib olish har doim mumkin. Maqsad: to'g'ridan-to'g'ri yuklab olishni yopish, ommaviy ko'chirishni qimmatlashtirish, sizib chiqsa kimligini aniqlash.

Tekshiruv chegarasi: mahalliy `tsc`, `eslint`, `vitest` (prisma mock'lari bilan; DB'ga bog'liq testlar o'tkazib yuboriladi) va `vite build`. Production, haqiqiy bucket va brauzerda haqiqiy video bilan TEKSHIRILMADI.

## Kontent haqida
- Savol tushuntirish videolari. Serverda faqat Bilet 1 ning 20 ta klipi bor (`1_1`…`1_20`): 27 s – 262 s, o'rtacha ~122 s, jami ~40 daqiqa (HLS playlistlaridagi `#EXTINF` yig'indisi).
- 1311 savolning hammasida `vid` bor; qolgan 1291 tasi avval ommaviy GitHub manzilidan (`videoFallbackBase`, `.mov`) olinardi. Tekshiruvda o'sha manzil 404 qaytardi. Endi frontend ularni umuman ko'rsatmaydi.
- Bilet 1 videolari **bepul** (egasi tasdiqlagan, `Data/web/settings.json` → `freeVideoTickets: [1]`).

## 0-bosqich: boshlang'ich holat (qisqa)
| # | Topilma | Dalil |
|---|---|---|
| 0.1 | Video faqat `Quiz.jsx` → `QuizVideoPlayer`; HLS'siz videolar to'g'ridan-to'g'ri `.mov` URL bilan | `Frontend/src/lib/questions.js:57-66` (o'chirildi) |
| 0.2 | Frontend Bilet 1 ni bepul deydi, server esa hammasini faqat video tarifga berardi | `Quiz.jsx:172`, `access.service.ts` |
| 0.3 | access/playlist/segment/key: cookie + asset + same-origin + `private, no-store` | `questionHls.routes.ts` |
| 0.4 | Grant: kind, assetId, userId, sessionId, exp; tarif grant ichida yo'q, TTL ichida qayta tekshirilmaydi | `lib/media/signing.ts` |
| 0.5 | AES kalit har video uchun bitta (secret + id), sessiyaga bog'lanmagan | `lib/media/questionHls.ts:27` |
| 0.6 | Savol HLS server diskidan; `render.yaml` da `STORAGE_DRIVER: local` | `deploy/render.yaml:71` |
| 0.7 | Rad etishlar loglanadi; segment/key sanalmaydi | `questionHls.routes.ts` |
| 0.8 | Android: `FLAG_SECURE` yo'q, `allowBackup="true"` | `MainActivity.java`, `AndroidManifest.xml` |

## 1-bosqich natijalari
| Vazifa | Daraja | Holat | Fayllar | Testlar | Izoh |
|---|---|---|---|---|---|
| 1.1 Bepul allowlist (Bilet 1), qolganiga video tarif | Kritik | bajarildi | `Backend/src/routes/questionHls.routes.ts` | `tests/videoFreeTickets.test.ts` | Ro'yxat `settings.json` dan o'qiladi; o'qib bo'lmasa hech biri bepul emas (fail-closed). |
| 1.1 Grant ichiga entitlement (`ent: free/paid`) | Kritik | bajarildi | `lib/media/signing.ts`, `questionHls.routes.ts` | `videoFreeTickets.test.ts` | Faqat audit uchun; ruxsat har safar serverda qayta hisoblanadi. |
| 1.1 Tarif bekor qilinsa / sessiya o'chirilsa grant ishlamasin | Kritik | bajarildi | `questionHls.routes.ts` (`stillEntitled`) | `retest-video-entitlement.test.ts` (2 ta yangi) | Playlist (`.m3u8`) va `key.bin` da qayta tekshiriladi, har segmentda emas: allaqachon olingan segmentlar va kalit qoladi. |
| 1.2 Production'da `STORAGE_DRIVER=local` taqiqlanadi | Kritik | bajarildi | `Backend/src/config/env.ts`, `deploy/render.yaml`, `deploy/.env.production.example` | `tests/config.test.ts` (17 o'tdi) | **Diqqat:** S3 kalitlari Render'da bo'lmasa, merge'dan keyin servis ishga tushmaydi. Savol HLS'i baribir diskdan beriladi, bu guard faqat dars media'siga taalluqli. |
| 1.3 To'g'ridan-to'g'ri MP4/MOV yo'li yo'q | Kritik | bajarildi | `Backend/src/app.ts`, `questionHls.routes.ts`, `Frontend/src/lib/questions.js`, `Frontend/src/pages/Quiz.jsx`, `Frontend/src/lib/runtimeSettings.js`, `Data/web/settings.json` | `publicVideos.test.ts`, `retest-video-entitlement.test.ts` | `/api/content/videos/*` va `/session/mp4`, `/mp4/:token` endi 404. Ommaviy `videoFallbackBase` olib tashlandi. |
| 1.4 Kalit: cookie, no-store, nosniff, cross-site rad | Yuqori | bajarildi | `questionHls.routes.ts` | `publicVideos.test.ts`, `videoFreeTickets.test.ts`, `retest-video-entitlement.test.ts` | Cookie'siz, eskirgan, soxta imzo, boshqa user/asset, cross-site — rad etiladi. |
| 1.4 Har kalit so'rovi audit logga | Yuqori | bajarildi | `questionHls.routes.ts` | `videoFreeTickets.test.ts` | `question_video.key`; audit yozuvi xato bersa ijro to'xtamaydi. |
| 1.4 Kalit har (video + sessiya) uchun alohida | Yuqori | bajarilmadi | — | — | Oldindan shifrlangan HLS'da imkonsiz: kalit segmentlarga bog'langan. Variantlar "Ochiq savollar"da. |

To'liq backend: 239 test o'tdi, 259 o'tkazib yuborildi (DB yo'q), xato yo'q. `vite build` o'tdi.

## QOLDIQ XAVFLAR
- Ekran yozish va kamera bilan olish to'xtatilmaydi (web'da DRM yo'q).
- Ruxsati bor foydalanuvchi grant amal qilayotganda kalit va segmentlarni saqlab, `ffmpeg` bilan yig'ishi mumkin (AES-128 HLS cheklovi).
- Kalit har video uchun bitta: bir marta sizib chiqsa, o'sha videoning barcha nusxalari ochiladi.
- Bilet 1 bepul: istalgan ro'yxatdan o'tgan (va mehmon) foydalanuvchi 20 ta klipni ko'ra oladi; rate limit 8/daq.
- Segment so'rovlari sanalmaydi va limitlanmaydi (2-bosqich).
- Watermark faqat frontend overlay; DevTools bilan yashirish mumkin, video pauza qilinmaydi (2.1 da).
- Android'da `FLAG_SECURE` yo'q (3-bosqich).
- Production'da HLS fayllari git'da yo'q; deploy ularsiz bo'lsa video umuman chiqmaydi.

## QO'LDA QILINADIGANLAR
- Render dashboard: `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` (va bucket private ekanini) o'rnatish — aks holda merge'dan keyin API ishga tushmaydi.
- `QUESTION_HLS_SECRET` ni production'da o'rnatish va HLS paketlarini aynan shu secret bilan qayta yaratish.
- `Data/hls` ni production'ga yetkazish (hozir git'da yo'q): private bucket yoki boshqa usul (kod o'zgarishi kerak bo'lishi mumkin).
- `AVTOTEST_VIDEO_PACKAGE_ID` ni o'rnatish (pullik klip qo'shilganda kerak).
- Live brauzerda tekshirish: bepul foydalanuvchi Bilet 1 videosini ko'radi; tarif bekor qilingach playlist 403.
- Cloudflare/CDN va DRM xizmatini tanlash (4-bosqich).

## OCHIQ SAVOLLAR
1. Har sessiyaga alohida kalit kerakmi? Variantlar: (a) hozirgicha qoldirish; (b) har so'rovda segmentlarni qayta shifrlash (CPU og'ir); (c) DRM. Tavsiya: (a), sabab — klip qisqa va Bilet 1 bepul.
2. Qolgan 1291 video qayerda? Ular serverga HLS sifatida chiqarilsa, qaysi biletlar pullik bo'ladi?
3. Video tarif (689 000 so'm) hozir serverda mavjud bo'lmagan videolarni sotadi — tariflar sahifasini yangilash kerakmi?
4. HLS fayllarini production'ga qanday yetkazamiz (private bucket + server orqali proksi, yoki boshqa)?
5. 2.3 bo'yicha: bir vaqtda faol video sessiyalari chegarasidan oshganda eskisini bekor qilishmi yoki yangisini rad etishmi? (2-bosqichda tavsiya beriladi.)
