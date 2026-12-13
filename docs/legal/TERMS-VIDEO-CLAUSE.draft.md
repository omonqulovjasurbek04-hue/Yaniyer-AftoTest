# Video kontent bandi / Пункт о видеоконтенте (LOYIHA — yurist tekshiruvi kerak)

> Shablon. Mavjud `TERMS.draft.md` ning 4–6-bandlariga qo'shimcha sifatida. Nashr qilishdan oldin yurist tekshirishi va [qavs] ichidagi joylarni to'ldirishi shart. Ma'lumotlarni qayta ishlash tavsifi `PRIVACY-POLICY.draft.md` bilan mos bo'lishi kerak.

## O'zbekcha (lotin)

**Video va test kontenti.**
1. Platformadagi savol tushuntirish videolari, savollar, rasmlar va boshqa materiallar [operator] mulki yoki litsenziya asosida ishlatiladi. Ular faqat shaxsiy, notijorat o'qish uchun ko'rsatiladi.
2. Quyidagilar taqiqlanadi: videoni yoki uning qismlarini yuklab olish, ekranni yozib olish, suratga olish, nusxalash, qayta tarqatish, boshqa saytga yoki messenjerga joylash, himoya vositalarini (shifrlash, suv belgisi, kirish cheklovlari) chetlab o'tish yoki o'chirish, avtomatik yig'ish (skraping).
3. Akkauntni boshqa shaxsga berish yoki bir vaqtda bir nechta shaxs foydalanishi taqiqlanadi. Bir vaqtda ko'riladigan qurilmalar soni cheklangan.
4. Har bir videoda akkauntingiz identifikatori qismi (suv belgisi) ko'rsatiladi. Himoyani ta'minlash maqsadida video so'rovlari (vaqti, qurilma/IP belgisi, hajmi) qayd etiladi. Batafsil ma'lumot Maxfiylik siyosatida.
5. Qoidabuzarlik aniqlansa, [operator] akkauntni ogohlantirib yoki ogohlantirmasdan vaqtincha yoki butunlay bloklashi, to'lovni qaytarmasligi [yurist tasdiqlaydi] va qonun bo'yicha huquqlarini himoya qilishi mumkin.
6. Siz sizib chiqish yoki noqonuniy ishlatilish holatini [aloqa email/Telegram] ga xabar qila olasiz.

## По-русски

**Видео- и тестовый контент.**
1. Видеоразборы вопросов, вопросы, изображения и другие материалы платформы принадлежат [оператор] или используются по лицензии. Они предоставляются только для личного некоммерческого обучения.
2. Запрещается: скачивать видео или его части, записывать экран, фотографировать или снимать на камеру, копировать, распространять, размещать на других сайтах и в мессенджерах, обходить или удалять средства защиты (шифрование, водяной знак, ограничения доступа), а также автоматический сбор данных (скрапинг).
3. Запрещается передавать аккаунт другому лицу или использовать его одновременно несколькими лицами. Число устройств, с которых одновременно смотрят видео, ограничено.
4. На каждом видео отображается часть идентификатора вашего аккаунта (водяной знак). Для защиты контента фиксируются запросы к видео (время, отметка устройства/IP, объём). Подробности — в Политике конфиденциальности.
5. При нарушении [оператор] вправе предупредить или без предупреждения временно либо навсегда заблокировать аккаунт, не возвращать оплату [подтверждает юрист] и защищать свои права в соответствии с законом.
6. О случаях утечки или незаконного использования можно сообщить по адресу [контакт email/Telegram].

## Texnik moslik (loyiha bilan)
- Suv belgisi: `ID` + UUID'ning oxirgi 8 belgisi (`QuizVideoPlayer.jsx`).
- Qayd etiladigan ma'lumot: `question_video.key`, `video.suspicious`, `video.watermark_tamper`, `video.session_evicted` audit yozuvlari; IP faqat 10 belgili xesh sifatida (`videoAnomaly.service.ts`).
- Maxfiylik siyosatida shu yig'ish, saqlash muddati va maqsadi yozilishi kerak [yurist/DPO].
