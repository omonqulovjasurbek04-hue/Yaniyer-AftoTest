# Video sizib chiqishi bo'yicha incident reja (LOYIHA — yurist tekshiruvi kerak)

Maqsad: sizib chiqqan videoni topganda tartibli, dalilni saqlagan holda harakat qilish. Bu reja kafolat emas: watermark kadrlashtirilsa, qayta kodlansa yoki kesilsa o'qilmasligi mumkin.

## 1. Aniqlash va dalilni saqlash (birinchi 1 soat)
1. Havolani, sahifa skrinshotini (URL va sana ko'rinadigan), mumkin bo'lsa faylning o'zini **o'zgartirmasdan** saqlang. Hash oling: `Get-FileHash fayl.mp4 -Algorithm SHA256`.
2. Kim topdi, qachon, qayerda (kanal/sayt/guruh) — qisqa yozuv yuriting. Dalilni faqat ishonchli kishilar kirishi mumkin bo'lgan papkada saqlang.
3. Faylga kirishdan boshqa hech narsa qilmang (yuklagan akkauntga yozmang, o'zingiz tarqatmang).

## 2. Manbani aniqlash (watermark orqali)
1. Videodagi `ID xxxxxxxx` yozuvini o'qing (8 ta hex belgi; kadrlarni ko'chirib turli joyda tekshiring: u har 20–40 s da joyini almashtiradi).
2. Bazadan (faqat vakolatli admin, so'rov o'zgarmaydigan holda):
   ```sql
   SELECT id, name, role, "isActive" FROM users WHERE replace(id::text,'-','') LIKE '%xxxxxxxx';
   ```
3. Audit logdan tekshiring: shu akkaunt shu videoni (`question_video.key`, entityId = klip ID) qachon ochgan; `video.suspicious`, `video.watermark_tamper`, `video.session_evicted` yozuvlari; admin ro'yxati `GET /api/admin/audit/video-suspicious`.
4. Ehtiyot: watermark akkauntni ko'rsatadi, **shaxsni emas**. Akkaunt ulashilgan, o'g'irlangan yoki boshqa odam foydalangan bo'lishi mumkin. Faqat shu asosda ayblov e'lon qilmang.

## 3. Cheklash
1. Akkauntni bloklang va sessiyalarini bekoring (admin panel yoki `revokeAllSessions`). Bloklash sababini audit logga yozing.
2. Agar manba bir nechta akkaunt bo'lsa, tegishli klipning kalitini aylantirishni (HLS'ni yangi `QUESTION_HLS_SECRET` bilan qayta paketlash) ko'rib chiqing. Eslatma: bu barcha videolarni qayta yaratishni talab qiladi.
3. Foydalanuvchiga qisqa, faktga asoslangan xabar yuboring [yurist shabloni]; shaxsiy ma'lumotni ommaga chiqarmang.

## 4. Olib tashlash (takedown) xati shabloni
> Eslatma: DMCA — AQSh qonuni. O'zbekiston uchun tegishli qonun va tartibni [yurist] belgilaydi; xorijiy platformalar (Telegram, YouTube va b.) o'z shikoyat shakllarini ham taqdim etadi.

```
Kimga: [platforma / hosting / abuse@...]
Mavzu: Mualliflik huquqi buzilishi to'g'risida shikoyat / Takedown request

Men, [ism], [operator] nomidan, quyidagi kontent mualliflik huquqi egasi (yoki vakolatli vakil) ekanligimni bildiraman.

Huquq egasi materiali: [video nomi / klip ID, platformamizdagi sahifa havolasi].
Buzilgan joylashuv (URL): [havola(lar)].
Buzilish tavsifi: material ruxsatsiz nusxalangan va [sana] da joylashtirilgan.
Qo'shimcha dalil: [havola/fayl: sana, hash, skrinshot].

Materialni [24 soat] ichida olib tashlashingizni so'rayman. Ushbu xatdagi ma'lumotlarning to'g'riligini va huquq egasi/vakili ekanligimni tasdiqlayman [yurist so'zlari].

[Ism, lavozim, email, telefon, manzil]
Sana: [..]
```

## 5. Tugatish va xulosa
- Voqea jadvali: topilgan sana, manba akkaunt, ko'rilgan chora, takedown natijasi.
- Xulosa: qaysi himoya ishlamadi (masalan, `video.suspicious` ishlamadimi? chegaralar kerakmi?), `VIDEO_ANOMALY_*` chegaralarini qayta ko'ring.
- Foydalanuvchi ma'lumotlari bilan ishlash [Maxfiylik siyosati]ga mos bo'lsin; dalilni saqlash muddatini [yurist] belgilaydi.

## Kim nima qiladi [to'ldiring]
| Rol | Ism | Vazifa |
|---|---|---|
| Voqea rahbari | [ ] | qaror, aloqa |
| Texnik | [ ] | dalil, bazadan qidiruv, bloklash |
| Yurist | [ ] | takedown, foydalanuvchi bilan aloqa |
