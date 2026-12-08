/* Ilova sozlamalari. Yangi APK chiqarishdan oldin shu faylni tekshiring. */
window.APP = {
  // Ilova versiyasi. Har yangi APK da oshiring (masalan 1.0.0 -> 1.1.0) va
  // Google Sheets "Sozlamalar" varag'idagi latestVersion ni ham shu qiymatga qo'ying.
  version: '1.1.0',

  // Google Apps Script veb-ilova manzili (Deploy -> Web app -> URL, ".../exec" bilan tugaydi).
  api: 'https://script.google.com/macros/s/AKfycbxTLGzE8xvwVfDMcWySpzfwdL3SqLm1e411SA9jeqXtlGoqu3uqsXZqcKIVQnAAFGsU2A/exec',

  // TEST rejimi (soxta server). Mobil ilovada doim false — haqiqiy Apps Script ishlatiladi.
  mockApi: false,

  // Internet bo'lsa, litsenziya serverda necha soatda bir marta tekshiriladi (bloklash shu orqali yetib boradi).
  checkEveryHours: 6,

  // Muddat tugaganda yoki bloklanganda o'quvchining natijalari (xatolar, saqlanganlar) ham o'chirilsinmi.
  wipeOnLock: false,

  // Savollar bazasini yangilash: "Savol qo'shish" dasturi shu yerga e'lon qiladi (version.json, questions.json, img/).
  // O'z serveringizga o'tsangiz — faqat shu manzilni o'zgartiring. Oxirida "/" bo'lsin.
  contentBase: 'https://raw.githubusercontent.com/TheAbdullayevDev/videos/main/content/',

  // ---- Tariflar ----
  // "Sotib olish" tugmasi ochadigan Telegram akkaunt (masalan '@prava_admin'). Bo'sh bo'lsa tugma xabar chiqaradi.
  telegram: '@The_abdullayev',
  // Video darsliklar serveri. Oxirida "/" bo'lsin, masalan 'https://cdn.misol.uz/videolar/'.
  // Video manzili = videoBase + "1_1" + videoExt. Bo'sh bo'lsa video o'ynamaydi (rasm qoladi).
  videoBase: 'https://media.githubusercontent.com/media/TheAbdullayevDev/videos/main/videos/', // TEST: GitHub LFS (raw.githubusercontent emas!)
  videoExt: '.mov',
  // Bepul versiya: nechta bilet ochiq (1..freeTickets) va qaysi biletlarning videolari hamma uchun tekin
  freeTickets: 2,
  // Bepul versiyada nechta mavzu ochiq. 0 — hamma mavzular qulflangan, tarif sotib olingandan keyin ochiladi
  freeTopics: 0,
  freeVideoTickets: [1],
  plans: [
    { key: 'video', days: 15, price: 689000, video: true },
    { key: 'oddiy', days: 30, price: 50000, video: false }
  ],

  // Faqat sinov uchun: true bo'lsa login so'ralmaydi. APK da doim false bo'lsin!
  devSkipLicense: false
};
