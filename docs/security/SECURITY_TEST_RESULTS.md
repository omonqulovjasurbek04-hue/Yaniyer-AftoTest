# Lokal test natijalari

Vitest, sintetik ma’lumotlar, production .env yuklanmagan. Har bir qatorda kutilgan nazorat va amaldagi natija keltirilgan.

| Suite (Backend/tests) | Nazorat | Natija |
|---|---|---|
| questionVideoAccess | Faol, yo‘q va muddati tugagan tarif | 5 PASS |
| questionHls | AES-128 paketlash va kalitni diskda qoldirmaslik | 4 PASS |
| videoFreeTickets | Bepul klip uchun playlist va kalit nazorati | 4 PASS |
| videoConcurrency | Bir vaqtdagi sessiyalar chegarasi | 3 PASS |
| videoAnomaly | Segment, kalit, IP anomaliyasi va log rejimi | 8 PASS |
| drm | O‘chiq va sinov adapteri | 3 PASS |

0 FAIL. Kod qamrovi o‘lchanmagan. Production va real qurilma sinovlari NOT TESTED.
