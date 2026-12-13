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

## 2-BOSQICH NATIJALARI

| Vazifa | Holat | Fayl | Test | Izoh |
|---|---|---|---|---|
| 2.1 Watermark har 20–40 s ko'chadi | bajarildi | `Frontend/src/components/QuizVideoPlayer.jsx` (`useWatermark`) | build o'tdi; brauzerda **TEKSHIRILMADI** | Matn: `ID` + akkaunt UUID'sining oxirgi 8 belgisi (telefon raqami ishlatilmadi — shaxsiy ma'lumot). Izohda "to'liq to'siq emas" deb yozilgan. |
| 2.1 O'chirilsa/yashirilsa pauza + server hodisasi | bajarildi | shu fayl; `POST /api/content/hls/:id/tamper` (`questionHls.routes.ts`) | `videoAnomaly.test.ts` (tamper yozuvi, 401, 404) | MutationObserver (olib tashlash, style/class) + 3 s tekshiruv (display/visibility/opacity/o'lcham). 30 s da bitta xabar. Tamper faqat audit yozadi (`video.watermark_tamper`). |
| 2.2 Anomaliya aniqlash | bajarildi | `Backend/src/services/videoAnomaly.service.ts`, ulanishi `questionHls.routes.ts` | `videoAnomaly.test.ts` (5 test: segment, kalit, IP, faqat-log rejimi, oddiy ko'rish) | Chegaralar env'da. Oshsa: sessiya `revokeFamily` bilan bekor, `video.suspicious` audit yozuvi, `console.error` JSON + Sentry + ixtiyoriy `VIDEO_ALERT_WEBHOOK_URL`. Audit'da IP xesh (10 belgi) sifatida, xom IP emas. Bir sessiyaga 10 daqiqada bitta alert. |
| 2.4 Admin "shubhali akkauntlar" | bajarildi | `GET /api/admin/audit/video-suspicious?days=30` (`audit.routes.ts`, `audit:read`) | `videoAnomaly.test.ts` (oddiy user rad, admin agregatsiya) | UI yo'q (ixtiyoriy edi). Sxema migratsiyasi yo'q: "belgilash" audit log orqali. |
| 2.3 Bir vaqtda sessiyalar (B: eskisini bekor qilish) | bajarildi | `Backend/src/services/videoConcurrency.service.ts`, `questionHls.routes.ts`, `lib/media/signing.ts` (`gid`) | `videoConcurrency.test.ts` (3) | Env `VIDEO_MAX_CONCURRENT_SESSIONS` (default 2). Cheklov qurilma (sign-in sessiya) bo'yicha; yangi qurilma doim kiradi, eng eski qurilma grantlari bekor (playlist, kalit va segment 403), audit `video.session_evicted`. Xotirada: bir nechta API instansiyada cheklov instansiya bo'yicha, restartda bekor qilinganlar unutiladi (grant eng ko'pi 15 daqiqa yashaydi). |
| 2.5 Forensic watermark | **kod yo'q** | — | — | Quyida variantlar. |

Env (hammasi ixtiyoriy): `VIDEO_MAX_CONCURRENT_SESSIONS` (2), `VIDEO_ANOMALY_ENABLED` (default true), `VIDEO_ANOMALY_ACTION` (`revoke` | `log`, default revoke), `VIDEO_ANOMALY_SEGMENTS_PER_MIN` (120), `VIDEO_ANOMALY_KEYS_PER_10MIN` (60), `VIDEO_ANOMALY_IPS_PER_10MIN` (3), `VIDEO_ALERT_WEBHOOK_URL`.

Chegaralar asosi: 4 s segment = daqiqada ~15 ta (bitta sifat). 120/daq oddiy ko'rish, seek va sifat almashtirishdan ancha yuqori, lekin yuklovchi uchun past. **Real trafikda tekshirilmagan** — avval `VIDEO_ANOMALY_ACTION=log` bilan kuzatishni tavsiya qilaman. Ehtiyot: bir uy/ofis NAT orqasida 3 dan ortiq IP kam uchraydi, lekin mobil tarmoq o'zgarishi (Wi-Fi ↔ 4G) IP'ni almashtiradi; `IPS_PER_10MIN=3` yolg'on signal berishi mumkin.

### 2.3 Tavsiya: bir vaqtda faol video sessiyalar chegarasi
Variantlar:
- **A. Yangisini rad etish** — chegara oshsa yangi `/access` 409 qaytaradi. Plyus: oddiy, ko'rayotgan foydalanuvchiga halaqit bermaydi. Minus: foydalanuvchi telefonni yopib qo'ygan bo'lsa, eski "faol" sessiya TTL (15 daq) tugaguncha yangisini bloklaydi — yolg'on rad.
- **B. Eskisini bekor qilish** — yangi grant eng eski faol grantni o'chiradi. Plyus: foydalanuvchi doim ko'ra oladi (yangi qurilmaga o'tish tabiiy); ulashilgan akkaunt egasi hamma joyda uzilib turadi, bu ulashishga qarshi tabiiy bosim. Minus: ikki kishi bir akkauntda bir-birini uzib turadi (bu aslida maqsad).

**Tavsiyam: B** (eskisini bekor qilish), default 2, `VIDEO_MAX_CONCURRENT_SESSIONS` env. Sabab: kam yolg'on rad, mijoz shikoyati kamroq. Amalga oshirish: Redis (yoki xotira) da `userId -> {sessionId, expiresAt}` ro'yxati; bekor qilingan grantning playlist/kalit so'rovi `stillEntitled`da 403 oladi (segmentlar 15 daqiqagacha ishlashi mumkin — kalit yangilanishi bilan to'xtaydi). **Qaror: B tanlandi va amalga oshirildi (yuqoridagi jadval).**

### 2.5 Forensic (ko'rinmas) watermark — arxitektura taklifi (kod yo'q)
Maqsad: sizib chiqqan videodan qaysi akkaunt manba ekanini aniqlash.

| Variant | Qanday ishlaydi | Taxminiy narx | Plyus / minus |
|---|---|---|---|
| 1. A/B segment (o'z kuchimiz) | Har segment 2 ta variantda kodlanadi (ko'rinmas kichik farq); foydalanuvchiga A/B ketma-ketlik beriladi, ketma-ketlik = akkaunt ID kodi. | Servis puli yo'q; saqlash ~2× (20 klip uchun kichik), muhandislik ~2–4 hafta | Arzon. Lekin AES-128 bilan oldindan shifrlangan bitta kalit modeliga mos kelmaydi (segmentlarni sessiyaga qarab tanlash kerak, kalit baribir umumiy). Qayta kodlashga chidamlilik past. |
| 2. Tashqi forensic xizmat (masalan NAGRA, Verimatrix, Irdeto, Friend MTS) | Provayder A/B watermark + DRM bilan paketlaydi. | Odatda minimal oylik kelishuv va daqiqa/ko'rish bo'yicha; ommaviy narx yo'q, ko'p hollarda oyiga yuzlab–minglab USD. **Aniq narx taklif so'rovi orqali**, men tasdiqlay olmayman. | Eng chidamli, lekin qimmat va bu loyiha hajmiga (20 qisqa klip) ortiqcha. |
| 3. Server-tomonida har-sessiya ko'rinadigan/yarim ko'rinadigan overlay (ffmpeg) | Har grant uchun yangi kodlash. | CPU juda og'ir | Real vaqtda amaliy emas. |

**Tavsiyam:** hozir hech biri. Videolar qisqa savol tushuntirishlari, Bilet 1 esa bepul; forensic watermark narxi foydasidan oshadi. Pullik video katalogi kengayganda 2-variant (xizmat) ni ko'rib chiqing. Yangi tashqi xizmat tanlovi sizniki.

## 3-BOSQICH NATIJALARI

| Vazifa | Holat | Fayl | Test | Izoh |
|---|---|---|---|---|
| 3.1 Player deterrentlari | bajarildi | `Frontend/src/components/QuizVideoPlayer.jsx` | `vite build` o'tdi | `controlsList="nodownload noremoteplayback noplaybackrate"`, `disablePictureInPicture`, `disableRemotePlayback`, o'ng tugma va drag o'chiq (oldin qilingan). Kommentda "faqat deterrent" yozilgan. `blob:` URL'larni hls.js/MSE yaratadi, ularni DevTools'dan yashirib bo'lmaydi; himoya cookie va kalitda. |
| 3.2 Android FLAG_SECURE | kod yozildi, **TEKSHIRILMADI** | `Mobile/android/app/src/main/java/uz/pravatest/app/MainActivity.java`, `res/values/bools.xml`, `src/debug/res/values/bools.xml` | yo'q | `onCreate` da `FLAG_SECURE`. Release'da yoqilgan, debug'da o'chiq (`secure_screen` bool). Gradle build ishga tushmadi: `cap sync` qilinmagan (`capacitor-cordova-android-plugins` papkasi yo'q), qurilmada ham sinalmadi. iOS loyihasi yo'q. |
| 3.3 Mobilda faqat HLS+grant | talab qo'llanmaydi | — | `grep` | `Mobile/www` da faqat `data/questions.js` va rasmlar; `<video>`, `.mp4`, `.mov`, `hls` yo'q. Ilovada video ham, offline yuklab olish ham yo'q. |
| 3.4 Token Keystore'da, `allowBackup=false` | qisman | `Mobile/android/app/src/main/AndroidManifest.xml` | yo'q | `allowBackup="false"` qilindi. Token localStorage'da emas: access token xotirada, refresh token httpOnly cookie (`Frontend/src/lib/api.js:44`). Keystore'ga ko'chirish uchun yangi Capacitor plagin kerak; cookie WebView'ning o'z saqlagichida turadi. Plagin tanlovi sizniki. |

Muhim: mobil ilova hozir videosiz oflayn ilova, savollar `www/data/questions.js` da APK ichida ochiq. FLAG_SECURE butun ilovaga qo'llanadi (bitta WebView), shuning uchun savollar skrinshoti ham bloklanadi — foydalanuvchilar bundan shikoyat qilishi mumkin. Video mobilga qo'shilgunga qadar bu himoya hech narsani qoplamaydi. Qaror sizniki: qoldirish yoki `bools.xml` da `false` qilish.

Eslatma: `Mobile/android` release `minifyEnabled false`; `Data/Yangiyer-Avtotest/Mobile` — eski nusxa, tegilmadi.

## 4-BOSQICH: DRM TAYYORGARLIGI

| Vazifa | Holat | Fayl | Test | Izoh |
|---|---|---|---|---|
| 4.1 Backend DRM-adapter interfeysi | bajarildi, default o'chiq | `Backend/src/lib/media/drm.ts` | `tests/drm.test.ts` (3) | `DrmProvider`, `noDrm`, `registerDrmProvider`, `VIDEO_DRM_PROVIDER` (default `none`; noma'lum nom ham `none`). Hech bir vendor ulanmagan, `/access` va player yo'liga hali ulanmagan. |
| 4.1 Frontend DRM-adapter | bajarildi, default o'chiq | `Frontend/src/lib/drmAdapter.js` | yo'q | `registerDrmAdapter`, `drmOptions(playback)`; player'ga ulanmagan, shuning uchun hozirgi ijroga ta'sir qilmaydi. |
| 4.2 Multi-DRM taqqoslama | taklif | quyida | — | **Narxlar tasdiqlanmagan**: ommaviy narxni tekshirmadim; aniq narx taklif so'rovi orqali. Tanlov sizniki. |
| 4.3 SD/HD siyosati | taklif, default o'chiq | quyida | — | Kod yozilmagan. |

### 4.2 Multi-DRM xizmatlari (men tanlamayman; ma'lumot hozirgi bilimimga asoslangan, qaror oldidan rasmiy sahifalardan tekshiring)

| Xizmat | Narx modeli (taxminiy) | Integratsiya | HLS/CMAF | O'zbekiston CDN tezligi |
|---|---|---|---|---|
| EZDRM | Oylik reja + hajm bo'yicha, kichik loyihaga mos deb tanilgan | O'rta: litsenziya serveri + token, paketlash o'zingizda (Shaka Packager/FFmpeg) | CENC (CMAF) va FairPlay | Xizmatning o'zida CDN yo'q; CDN'ni o'zingiz tanlaysiz |
| PallyCon (INKA) | Hajm bo'yicha, Osiyoda keng | O'rta: SDK + paketlash servisi bor | HLS (FairPlay) va DASH | Osiyo CDN hamkorlari; O'zbekiston uchun o'lchanmagan |
| castLabs DRMtoday | Odatda enterprise (taklif asosida) | O'rta-yuqori | Barcha tizimlar | Alohida CDN |
| BuyDRM KeyOS | Hajm bo'yicha, taklif asosida | O'rta | Barcha tizimlar | Alohida CDN |
| VdoCipher / boshqa "hosting + DRM" | Videolar soni/trafik bo'yicha, hamma narsa bitta joyda | Past: tayyor player, lekin video ularning platformasida (vendor lock-in; sizning HLS/watermark/grant tizimingiz chetlab o'tiladi) | O'zlarida | O'zlarining CDN'i |

Tavsiya yo'nalishi (qaror emas): savol videolari qisqa va Bilet 1 bepul, shuning uchun DRM hozir shart emas; kerak bo'lsa "litsenziya serveri + sizning HLS'ingiz" modeli (EZDRM/PallyCon turi) mavjud kodga eng yaxshi mos keladi, chunki `drm.ts` adapteri shunga mo'ljallangan. O'zbekistonda CDN tezligini faqat real o'lchov (masalan, Cloudflare va boshqa CDN'dan sinov klipini yuklash) ko'rsatadi: **TEKSHIRILMADI**.

Qaror uchun savollar: DRM'ni qaysi kontentga qo'llaymiz (faqat pullik)? Safari/iOS (FairPlay) kerakmi? Oylik byudjet?

### 4.3 Sifat cheklovi (taklif, default o'chiq)
DRM bor qurilmada (Widevine L1/FairPlay) 720p–1080p, DRM yo'q yoki zaif (L3, emulyator, brauzer) qurilmada faqat 360p–480p (SD). Mijoz DRM darajasini yashira oladi, shuning uchun qaror serverda: litsenziya serveri qaytargan xavfsizlik darajasiga qarab. `availableQualities()` (`questionHls.routes.ts`) va `master.m3u8` filtri orqali amalga oshadi. DRM tanlanmaguncha amalga oshirib bo'lmaydi, shuning uchun yozilmadi.

## 5-BOSQICH: HUQUQIY

| Vazifa | Holat | Fayl | Izoh |
|---|---|---|---|
| 5.1 Shartlarga video bandi (uz lotin + rus) | qoralama | `docs/legal/TERMS-VIDEO-CLAUSE.draft.md` | Nusxalash/yuklab olish/tarqatish, himoyani chetlab o'tish, akkaunt ulashish taqiqi, bloklash, watermark va so'rovlarni qayd etish haqida ogohlantirish. Rus matni men tomonimdan yozilgan, ona tilida so'zlovchi va yurist tekshirishi shart. Saytga ulanmagan. |
| 5.2 Sizib chiqish incident rejasi | qoralama | `docs/legal/LEAK-INCIDENT-PLAN.md` | Dalil saqlash, `ID xxxxxxxx` bo'yicha akkauntni topish (SQL), audit logdagi izlar, cheklash, takedown xati shabloni. DMCA AQSh qonuni: O'zbekiston tartibini yurist belgilaydi. Watermark akkauntni ko'rsatadi, shaxsni emas. |

Ikkala hujjat `[qavs]` ichida to'ldirilishi kerak bo'lgan joylarga ega va yurist tekshiruvisiz nashr qilinmasligi kerak. Maxfiylik siyosatidagi (`PRIVACY-POLICY.draft.md`) video so'rovlarini qayd etish bandi hali alohida yangilanmagan.

## QOLDIQ XAVFLAR
- Ekran yozish va kamera bilan olish to'xtatilmaydi (web'da DRM yo'q).
- Ruxsati bor foydalanuvchi grant amal qilayotganda kalit va segmentlarni saqlab, `ffmpeg` bilan yig'ishi mumkin (AES-128 HLS cheklovi).
- Kalit har video uchun bitta: bir marta sizib chiqsa, o'sha videoning barcha nusxalari ochiladi.
- Bilet 1 bepul: istalgan ro'yxatdan o'tgan (va mehmon) foydalanuvchi 20 ta klipni ko'ra oladi; rate limit 8/daq.
- Anomaliya chegaralari evristik: sekin, chegara ostida yig'ish (masalan, 1 segment/soniya) ushlanmaydi. Chegaralarni real trafik bo'yicha sozlash kerak.
- Watermark faqat frontend overlay: to'liq to'siq emas. Yashirilsa video pauza bo'ladi va serverga xabar ketadi, lekin API'ni to'g'ridan-to'g'ri chaqiruvchi yoki ekranni yozuvchi buni aylanib o'tadi; tamper xabari ishonchsiz mijozdan keladi, shuning uchun u faqat audit yozuvi.
- Redis sozlanmasa, anomaliya hisoblagichlari har API jarayoni uchun alohida (bir nechta instansiyada chegara amalda oshadi).
- Android `FLAG_SECURE` yozilgan, lekin build va qurilmada sinalmagan; kamera bilan olishni to'xtatmaydi.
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
5. 2.3: B tanlandi. Chegara default 2 mosmi? Ko'p instansiyada Redis'ga ko'chirish kerakmi?
6. Anomaliya rejimi: boshida `log` (faqat kuzatish) yoki darhol `revoke`?
