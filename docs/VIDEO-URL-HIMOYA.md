# Video URL va fayllarni himoyalash

## Tekshirilgan holat

- Frontend Video.js orqali savol videosini o‘ynatadi. Render hozir 20 ta MP4 manbadan foydalanadi; HLS paketlari lokal `Data/hls` ichida, production’da yo‘q.
- `/api/content/hls/:id/access` login yoki mehmon sessiyasini tekshirib, bitta video uchun odatda 5 daqiqalik (server sozlamasida ko‘pi bilan 15 daqiqalik) imzolangan manzil beradi. MP4 va HLS manifest/segment so‘rovlari shu grant bilan bog‘langan.
- 2026-12-06 tekshiruvda GitHub raw’dagi `Data/videos/1_1.mp4` anonim `HEAD` so‘roviga `200 OK` qaytardi. Repo ommaviy turganida backend himoyasini shu manba orqali chetlab o‘tish mumkin. Bu eng katta qolgan xavf.

## Joriy yechim

Grant bilan birga backend `HttpOnly`, `Secure` (production), `SameSite=Strict` cookie beradi. Video URL tokeni va cookie bir foydalanuvchi sessiyasiga imzolangan. Backend MP4, HLS master, variant playlist va har bir segmentda ikkisini tekshiradi; URLning o‘zi boshqa brauzerda ishlamasligi kerak. Brauzer boshqa saytdan so‘rov yuborsa `Sec-Fetch-Site` tekshiruvi uni rad etadi. Javoblar `private, no-store`, tokenlar server logida yashiriladi.

Shifrlangan savol HLS playlisti uchun `key.bin` ham shu URL va cookie tekshiruvidan o‘tadi. `media:encrypt-questions` skripti AES-128 paket tayyorlash uchun qo‘shildi. 2026-12-06 tekshiruvda 46 ta lokal variant playlistidan faqat `1_1` paketidagi bittasi shifrlangan; qolgan paketlar hali shifrlanmagan. Bu paketning kaliti production server kaliti bilan mosligi ham tasdiqlanmagan. Skriptni playback serverdagi ayni `QUESTION_HLS_SECRET` yoki `MEDIA_SIGNING_SECRET` bilan, avval alohida sinovda ishga tushirish kerak; kalitni Git’ga yozmang.

Bu cookie va URLni birga ko‘chirgan texnik foydalanuvchini yoki ekran yozuvini to‘liq to‘xtatmaydi. Grant 15 daqiqagacha amal qiladi; sessiya bekor qilingandan keyin eski grant shu muddat tugaguncha ishlashi mumkin. Mehmon uchun ochiq Bilet 1 videolari pullik kurs kontenti bilan bir xil maxfiylik darajasida emas.

## Nima yordam bermaydi

- `video.src` va Network so‘rovini foydalanuvchi brauzeridan mutlaqo yashirib bo‘lmaydi. Player video baytlarini olishi shart.
- `fetch(...).blob()` bilan `blob:` URL chiqarish Elements panelida asl URLni berkitadi, ammo Network so‘rovi va video baytlari ko‘rinadi. U butun MP4ni xotiraga yuklaydi, `Range` orqali izlashni va HLS sifat almashtirishni buzadi; shu sabab Video.js playerga qo‘shilmadi.
- MP4 faylni `images.png` deb nomlash yoki `image/png` deb yuborish shifrlash emas: player dekodlashda xato qilishi mumkin, haqiqiy kontent turi tekshiruvda baribir bilinadi. URLning oxiri nomsiz bo‘lishi mumkin, lekin access tekshiruvi asosiy himoyadir.
- Backendda shifrlab, keyin backendda qayta ochib MP4 yuborish brauzerga keladigan baytlarni himoyalamaydi. HTTPS yo‘ldagi trafikni shifrlaydi. HLS AES-128 segmentlarni saqlashda shifrlashi mumkin, ammo playerga kerakli kalitni vakolatli sessiyaga yetkazish shart; bu DRM emas.
- Imzolangan URL muddat tugaguncha ko‘chirilgan cookie bilan ishlashi mumkin. HLS kaliti bir marta berilgach, foydalanuvchi uni va segmentlarni saqlab qolishi mumkin; kalit endpointidagi muddat oldin olingan baytlarni yo‘q qilmaydi.
- F12, o‘ng tugma, CORS yoki Referer bloklari mustaqil himoya emas.

## Keyingi zarur ishlar

1. Repozitoriyni private qilish bo‘yicha egasi qarorini olish. Manba MP4/HLS fayllarni Git tarixidan ham olib, yopiq object storage’ga ko‘chirish kerak. Git tarixini qayta yozish hamma klonlarga ta’sir qiladi va alohida reja talab etadi. Oldin ommaviy bo‘lgan fayllar nusxalari yoki keshlari yo‘qolishini kafolatlab bo‘lmaydi.
2. 20 ta HLS paketini yopiq storage’ga joylash, backendda manifest/segmentlarni shu storage’dan ruxsat bilan uzatish va sifat tanlashni real brauzerlarda sinash. `Data/hls` production’da bo‘lmaguncha sifat menyusi chiqmaydi.
3. Lokal HLS paketlarni AES-128 bilan qayta tayyorlash, yopiq storage’ga o‘tkazish va kalit endpointi bilan real brauzerda sinash. Yuqori qiymatli pullik kontent uchun Widevine/FairPlay/PlayReady DRM xizmatini alohida baholash; narx va qurilma mosligini oldindan tekshirish.
4. Anonim, boshqa sessiya, muddati o‘tgan va ko‘chirilgan URL holatlarini staging’da sinash; real mobil/Safari playback va 15 daqiqalik muddat oxirini tekshirish.

Asos: `docs/skills/video-protection/SKILL.md`, `docs/skills/video-protection/VIDEO-ANTI-COPY-ADDONS.md`, `docs/skills/api-security/SKILL.md` va loyiha backend kodi.
