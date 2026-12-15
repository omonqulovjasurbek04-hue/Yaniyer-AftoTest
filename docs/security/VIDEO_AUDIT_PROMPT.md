# Yaniyer-AftoTest video, rasm va ma’lumotlar himoyasi

**Ishlatish tartibi.** Avval quyidagi 10 skill va video auditi promptidan foydalaning. Keyin fayl oxiridagi qo‘shimcha promptni o‘sha agentga bering. Birinchi natija video ijro huquqlari haqida, ikkinchisi test javoblari, rasmlar, darsliklar va foydalanuvchi ma’lumotlari haqida dalil beradi.

## Loyiha uchun 10 ta GitHub skill

Tartib ushbu loyihadagi audit ketma-ketligiga asoslangan.

1. [audit-context-building](https://github.com/trailofbits/skills/tree/master/plugins/audit-context-building) — Pleyerdan private storage’gacha bo‘lgan kod yo‘lini topish.
2. [spec-to-code-compliance](https://github.com/trailofbits/skills/tree/master/plugins/spec-to-code-compliance) — Bilet 1 va premium tarif qoidalarini kod bilan solishtirish.
3. [insecure-defaults](https://github.com/trailofbits/skills/tree/master/plugins/insecure-defaults) — Yetishmagan sozlama video ruxsatini ochib yuborishini aniqlash.
4. [static-analysis](https://github.com/trailofbits/skills/tree/master/plugins/static-analysis) — Kalitlar client bundle yoki logga chiqadigan kod yo‘llarini ko‘rish.
5. [property-based-testing](https://github.com/trailofbits/skills/tree/master/plugins/property-based-testing) — Tarif, vaqt va sessiya holatlari uchun o‘zgarmas ruxsat qoidalarini sinash.
6. [webapp-testing](https://github.com/anthropics/skills/tree/main/skills/webapp-testing) — Lokal brauzerda qonuniy ijro va obuna tugagandagi interfeysni tekshirish.
7. [sharp-edges](https://github.com/trailofbits/skills/tree/master/plugins/sharp-edges) — Storage va media API’laridagi xato ishlatilishi oson parametrlarni topish.
8. [differential-review](https://github.com/trailofbits/skills/tree/master/plugins/differential-review) — PR video himoyasining qaysi qismiga ta’sir qilishini tekshirish.
9. [supply-chain-risk-auditor](https://github.com/trailofbits/skills/tree/master/plugins/supply-chain-risk-auditor) — Lockfile’dagi player va storage kutubxonalarini baholash.
10. [post-patch-validation](https://github.com/trailofbits/skills/tree/master/plugins/post-patch-validation) — Tuzatishdan keyin boshqa video yo‘llari va normal ijroni qayta tekshirish.

## Agentga beriladigan prompt

```text
Yaniyer-AftoTest reposida video himoyasini bahola. Ishni lokal kod, soxta akkauntlar, sun’iy video va alohida test bazasida bajar. Render yoki Neon production credentialini yuklama. Avtomatik hujum, himoyani chetlab o‘tish va haqiqiy videoni ajratib olish audit doirasidan tashqarida.

1. Tekshirilayotgan commitni yoz. Backend, Frontend, Mobile va deploy ichidan playback boshlanishi, tarif qarori, playlist, segment, kalit va storage chaqiruvini top. Har bir nazorat uchun fayl va funksiya ko‘rsat.
2. Bilet 1 uchun bepul ijro va qolgan biletlar uchun premium ijro matritsasini tuz. Mehmon, obunasiz, faol obunali, obunasi tugagan va sessiyasi bekor qilingan foydalanuvchini alohida qator qil. Bepul bilet siyosatini premium biletga tatbiq etma.
3. Matritsani lokal unit va integratsion testlar bilan tekshir. Rad etilgan holatda himoyalangan media baytlari qaytmasligini, ruxsatli holatda sun’iy video ijrosi va vaqt bo‘yicha o‘tkazish ishlashini tasdiqla. Sessiya tugashi, logout, parallel qurilma limiti va tarif tekshiruvi xatosini ham qamra.
4. Asl MP4, private bucket siyosati, HLS shifrlash, cookie, cache va loglarni tekshir. Kalit yoki token qiymatini chiqarmagin. Storage siyosati haqidagi konfiguratsiya va amalda tasdiqlangan sozlamani ajrat.
5. Watermark, Android FLAG_SECURE va haqiqiy DRM litsenziyasini alohida bahola. DRM mock testi yoki watermark mavjudligi asosida video nusxalanmaydi degan xulosa chiqarmagin.
6. Backend/tests ichidagi tegishli testlarni ishga tushir. Tasdiqlangan nuqson uchun minimal tuzatish va regressiya testi yoz. Ruxsatli foydalanuvchi ijrosini ham qayta tekshir. O‘tkazib yuborilgan test va unavailable qurilmani NOT TESTED deb belgilagin.
7. Hisobot jadvali: talab | muhit | kutilgan | amaldagi | PASS/FAIL/NOT TESTED | dalil | qolgan xavf. Yakunda uch savolga alohida javob ber: obunasiz odam premium kontentga kira oladimi; asl fayl yopiqmi; qonuniy tomoshabinning ko‘rinadigan tasvirni yozib tarqatish xavfi qanday? Har xulosaga mos dalil yoki aniq tekshiruv cheklovini yoz.
```

## Media qanday saqlanadi?

| Obyekt | Fayl saqlanadigan joy va format | PostgreSQL’da saqlanadigan qism |
|---|---|---|
| Original video | Alohida yopiq S3 prefiksida MP4. O‘qish faqat konvertatsiya va zarur admin vazifalariga beriladi. | Ichki obyekt identifikatori va unga tegishli dars yoki savol |
| Ijro nusxasi | Private bucket ichida versiyalangan HLS paketi: master.m3u8, sifat playlistlari va shifrlangan segmentlar. Web va mobil uchun bir xil server ruxsat siyosati. | VideoAsset.storageKey, format, durationSec, sizeBytes. QuestionVideoClip uchun mavjud filename → paket bog‘lanishini saqlash va tekshirish |
| Savol rasmi | Yopiq original va ko‘rsatish uchun alohida WebP/JPEG hosilasi. Yo‘l belgisi va kichik yozuvlar o‘qilishi tekshiriladi. | Savol bilan bog‘lanish va barqaror ichki havola. Question.imageUrl orqali original oshkor bo‘lmasligini tekshirish |
| Darslik | Yopiq storage’da PDF. Faqat ruxsatli foydalanuvchiga tasdiqlangan foydalanish turi bo‘yicha beriladi. | FileAsset.storageKey, mimeType, sizeBytes, courseId, isPublic |

Bu maqsadli arxitektura. Prisma sxemasidagi QuestionVideoClip.mimeType standarti video/mp4 bo‘lishi haqiqiy ijro manbaini isbotlamaydi. Uni backend marshruti bilan solishtiring. Media baytlari va Base64 videoni PostgreSQL’ga joylamang. Kalit materialini paketdan alohida secret manager’da saqlang. Mavjud shifrlangan paketlarda kalit almashtirish uchun yangi versiyani tayyorlab, ijroni sinab, keyin faol versiyani almashtiring.

## Qo‘shimcha prompt — web va mobil ilovani himoyalash

```text
Yaniyer-AftoTest reposida quyidagi ishlarni ketma-ket bajar. Lokal sintetik ma’lumot va test hisoblardan foydalan. Production’ga avtomatik so‘rov yuborma. Dalil sifatida token, kalit, asl media yoki shaxsiy yozuvni hisobotga kiritma.

1. Mehmon, talaba A, talaba B, o‘qituvchi va admin uchun ruxsat jadvalini tuz. Har biriga tegishli bilet, premium video, savol rasmi, darslik, profil, test urinishi va natijani kirit. Biznes talabi noma’lum bo‘lsa, aynan o‘sha katakni belgila.
2. Backend’da savol yuborish, javob qabul qilish va natija ko‘rsatish bosqichlarini kuzat. Question.correctIndex bazada kerak. Imtihon davomida API faqat ko‘rsatiladigan savol va variantlarni qaytarsin. Bahoni server hisoblasin. Mashq rejimida javob berilgandan keyingi izohni saqla. Frontend build, mobil bundle va offline katalogda butun savollar banki yoki javob kaliti bormi, statik tekshir. Offline rejim javoblarni qurilmada talab qilsa, mahsulot cheklovi sifatida yoz.
3. Sintetik shaxsiy ma’lumot bilan ikki hisobni ajrat. Ro‘yxat, tafsilot, fayl, progress va eksportda server egasi yoki roli bo‘yicha tekshirayotganini tasdiqla. Keraksiz shaxsiy maydonlarni javobdan olib tashla. Admin huquqlari va MFA holatini tekshir.
4. Rasmlar, PDF va video uchun e’lon qilinganlik hamda tarif tekshiruvini har bir yetkazish yo‘lida qidir. Ochiq reklama rasmlari bilan yopiq o‘quv materiallarini ajrat. Preview, thumbnail, mobil cache va service worker boshqa hisobga kontent bermasligini sinov bilan tasdiqla. HTTP cache hamda ilova ichidagi saqlash siyosatini alohida bahola.
5. Yuklangan rasmlarni serverda dekodla, hajm va piksel chegarasini tekshir, keraksiz EXIF’ni olib tashla va hosila yarat. Originalga private ruxsat ber. Watermark kerak bo‘lsa anonim reference ishlat. Muhim yo‘l belgilarini yopmasligini va kichik ekranda ham o‘qilishini tekshir.
6. Premium videoda private origin, segment va kalitga server ruxsati, sessiyani bekor qilish va shaxsga bog‘langan watermark’ni tekshir. AES-128 HLS va litsenziyali DRM holatini alohida yoz. Yuqori qiymatli darslar uchun Widevine/FairPlay tanlansa, litsenziya serveri, mos paketlash va haqiqiy qurilmada ijroni qabul mezoni qil. DRM majburiy bo‘lgan darsda ochiq MP4 fallback bo‘lmasin.
7. Web’da cookie va maxfiy javoblar keshi, mobil ilovada refresh token saqlanishi, logout paytida cache tozalanishi, Android release ekran himoyasi va iOS mavjudligini tekshir. Skrinshot cheklovi va watermark’ni faqat mavjud platformada o‘lchangan darajada bahola.
8. Ommaviy yig‘ishga qarshi sahifalash, hisob bo‘yicha limitlar, hajm chegaralari va anomaliya loglarini ko‘rib chiq. Oddiy talabaning videoni oldinga o‘tkazishi yoki savollar orasida yurishi bloklanmasligini lokal regressiya testi bilan isbotla.
9. Tasdiqlangan xatolarni avval ruxsatsiz original yoki shaxsiy ma’lumot chiqishi, keyin javob kaliti, cache va monitoring tartibida tuzat. Har tuzatishdan so‘ng ruxsatsiz holat rad etilishi va ruxsatli holat ishlashini sinab ko‘r. Alohida test muhitida backup’dan metadata va mos media paketini tiklab ijrosini tekshir; imkon bo‘lmasa NOT TESTED yoz.
10. Natijani resurs | kimga ruxsat | qayerda tekshirildi | dalil | holat | zarur tuzatish shaklida saqla. Mahalliy tekshiruv, production sozlamasi va real qurilma sinovi natijalarini ajrat. Yakunda «Kim nimani olishi mumkin?» savoliga har bir resurs uchun bir jumlada javob ber.
```
