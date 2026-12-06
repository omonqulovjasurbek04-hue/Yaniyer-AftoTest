# Data - loyiha ma'lumotlari

Web va mobil ilovaning savol banki `bundled-data.js` va `web/` ichida saqlanadi.
Savol video fayllari `videos/` ichida `<bilet>_<savol>.mp4` ko'rinishida turadi.

## Savol videolari

Frontend va mobil ilova mahalliy kliplar ro'yxatini API sozlamasidan oladi.
Ro'yxat PostgreSQL'dagi `question_video_clips` metadata jadvalidan tuziladi;
MP4 baytlari PostgreSQL'ga yozilmaydi, backend faylidan Range bilan beriladi.
Mahalliy bo'lmagan kliplar avvalgi CDN manzilidan olinadi.

Yangi klip qo'shish uchun `videos/` ga MP4 fayl qo'shing va
`question_video_clips` jadvaliga uning IDsi, fayl nomi, hajmi, davomiyligi va
nashr holatini kiriting. Deploy build backend image'iga MP4 fayllarni qo'shadi.

20 ta hozirgi klipning umumiy hajmi taxminan 108 MiB. Katta kutubxona uchun
object storage ishlatish PostgreSQL free-tier kvotasini tejaydi.
