# Render savol videolari: production chiqarish

`Data/hls/` 20 ta shifrlangan savol videosidan iborat (2.82 GiB, 2 588 fayl). Papka Git'dan chiqarilgan va Render buildiga kirmaydi. API production'da `STORAGE_DRIVER=s3` bilan `question/1_1/...` dan `question/1_20/...` gacha private S3 bucket'dan o'qiydi. `key.bin` bucket'ga yuklanmaydi; API uni `QUESTION_HLS_SECRET` dan hosil qiladi.

## Tayyorlash

1. Neon Object Storage'da **private** bucket yarating. Render va upload kompyuterida bir xil bucket, endpoint, region va S3 kalitlarini ishlating. Hech qaysi kalitni Git'ga qo'shmang.
2. Render API Environment'da `STORAGE_DRIVER=s3`, `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, `S3_FORCE_PATH_STYLE`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` va `QUESTION_HLS_SECRET` ni sozlang. Render'dagi `QUESTION_HLS_SECRET` mahalliy HLS paketlarini tayyorlashda ishlatilgan qiymat bilan **aynan bir xil** bo'lishi kerak. Aks holda video deshifrlanmaydi.
3. Mahalliy `Backend/.env` da shu S3 sozlamalari va `QUESTION_HLS_SECRET` ni o'rnating. Bu fayl Git'dan chiqarilgan.
4. `cd Backend && npm run media:sync-questions -- --dry-run` bilan 20 paket va AES kalit mosligini tekshiring.
5. `cd Backend && npm run media:sync-questions` bilan 2 588 faylni yuklang. Skript mavjud va hajmi bir xil obyektlarni o'tkazib yuboradi; uzilsa qayta ishlatish mumkin. Oxirida 20 ta `question/1_x/master.m3u8` obyekti borligini tekshiring.
6. Kod deployi tugagach, Render API `/api/health/live` va sayt `/quiz/ticket/1` ni tekshiring. Bilet 1 videolari ochilishi, playlist va segmentlar bir xil origin orqali qaytishi kerak.

Render'dagi eski API deploy `STORAGE_DRIVER=local` bo'lgani uchun ishga tushmagan. `S3_*` kalitlari bo'lmasa yangi API ham ishga tushmaydi. Neon bucket va HLS obyektlari bo'lmasa API ishga tushishi mumkin, ammo video mavjud deb ko'rinmaydi.
