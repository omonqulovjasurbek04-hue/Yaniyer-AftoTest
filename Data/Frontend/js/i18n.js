/* Tillar: uz (lotin), kr (kirill — lotindan avtomatik), ru. Savollar matni faqat o'zbekcha (manbada shunday). */
(function (G) {
  const AP = "['‘’ʻʼ`´]";
  const multi = [
    [new RegExp('[Oo]' + AP, 'g'), m => m[0] === 'O' ? 'Ў' : 'ў'],
    [new RegExp('[Gg]' + AP, 'g'), m => m[0] === 'G' ? 'Ғ' : 'ғ'],
    [/Sh|SH/g, 'Ш'], [/sh/g, 'ш'], [/Ch|CH/g, 'Ч'], [/ch/g, 'ч'],
    [/Yo|YO/g, 'Ё'], [/yo/g, 'ё'], [/Yu|YU/g, 'Ю'], [/yu/g, 'ю'], [/Ya|YA/g, 'Я'], [/ya/g, 'я'], [/Ye|YE/g, 'Е'], [/ye/g, 'е'],
    [/(^|[^A-Za-zА-Яа-яЁёЎўҒғҚқҲҳ])E/g, '$1Э'], [/(^|[^A-Za-zА-Яа-яЁёЎўҒғҚқҲҳ])e/g, '$1э'],
    [new RegExp(AP, 'g'), 'ъ']
  ];
  const one = { a: 'а', b: 'б', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'қ', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', x: 'х', y: 'й', z: 'з', c: 'ц', w: 'в' };
  const cache = new Map();
  function toCyr(s) {
    if (s == null) return s;
    if (cache.has(s)) return cache.get(s);
    const r = String(s).split(/(\b[A-Z]{1,2}\d+\b|https?:\S+)/).map((part, i) => {
      if (i % 2) return part;
      let r = part.replace(new RegExp('([Yy])([Oo])' + AP, 'g'), (m, y, o) => (y === 'Y' ? 'Й' : 'й') + (o === 'O' ? 'Ў' : 'ў'));
      for (const [re, to] of multi) r = r.replace(re, to);
      return r.replace(/[A-Za-z]/g, ch => { const l = one[ch.toLowerCase()]; return l ? (ch === ch.toLowerCase() ? l : l.toUpperCase()) : ch });
    }).join('');
    cache.set(s, r); return r;
  }

  const uz = {
    home: "Asosiy", tickets: "Biletlar", topics: "Mavzular", mistakes: "Xatolarim", profile: "Profil", saved: "Saqlanganlar",
    exam: "Imtihon", marathon: "Marafon", survival: "Omon qolish", blitz: "Blits-test", special: "Maxsus testlar", cheat: "Shpargalka", signs: "Yo'l belgilari",
    practice: "Mashq", test: "O'zingizni sinang", personal: "Shaxsiy", theory: "Nazariya",
    progress: "Umumiy natija", correctAns: "to'g'ri javob", daysLeft: "kun qoldi", qN: "ta savol", ticket: "Bilet", question: "Savol",
    examRule: "20 savol · 25 daqiqa · 3 xatoda yiqilasiz", marathonRule: "Barcha savollar, natija saqlanadi", survivalRule: "Birinchi xatogacha", blitzRule: "3 daqiqada iloji boricha ko'p",
    next: "Keyingi", finish: "Yakunlash", result: "Natija", review: "Ko'rib chiqish", again: "Qayta", back: "Orqaga", close: "Yopish",
    passedExam: "Imtihondan o'tdingiz!", failedExam: "Imtihondan o'ta olmadingiz", done: "Test yakunlandi", correctN: "To'g'ri", wrongN: "Xato", time: "Vaqt", record: "Rekord", newRecord: "Yangi rekord!",
    timeUp: "Vaqt tugadi", tooMany: "3 ta xato — imtihon to'xtatildi", firstWrong: "Birinchi xato — o'yin tugadi",
    emptyMist: "Hozircha xatolar yo'q. Testlarda xato qilgan savollaringiz shu yerda yig'iladi.", emptySaved: "Saqlangan savollar yo'q. Test paytida ☆ belgisini bosing.", emptyQ: "Savol topilmadi.",
    mistHint: "To'g'ri javob bersangiz, savol ro'yxatdan chiqadi", clearList: "Ro'yxatni tozalash", cleared: "Tozalandi", restart: "Qaytadan boshlash", bmOn: "Saqlandi", bmOff: "Olib tashlandi",
    search: "Qidirish…", nRes: "ta natija", answered: "javob berildi",
    hi: "Salom", homeTitle: "Haydovchilik imtihoniga tayyorlaning", ticketsSub: "imtihon biletlari", topicsSub: "har bir mavzu alohida",
    specialSub: "Rasmli, rasmsiz, yangi va boshqalar", mistSub: "Xato javoblaringizni qayta yeching", signsSub: "Belgilar bo'yicha savollar", cheatSub: "Savol va to'g'ri javoblar, qidiruv",
    ctaMore: "Boshqa biletlar — pullik tarifda",
    sQ: "Savollar", qBase: "Savollar bazasi", qUpd: "Savollarni yangilash", qNew: "Yangi savollar bor", qNewNote: "Sozlamalarda «Savollarni yangilash» ni bosing",
    qLoading: "Rasmlar yuklanmoqda", qDone: "Savollar yangilandi", qLatest: "Savollar eng so'nggi versiyada", qErr: "Yuklab bo'lmadi. Internetni tekshiring.",
    watchVid: "Video", sTest: "Test sozlamalari", fontPrev: "Savol matni shu o'lchamda ko'rinadi", settingsBtn: "Sozlamalar",
    plan_free: "Bepul versiya", planTag_free: "1–2 biletlar", freeBtn: "Bepul sinab ko'rish", toLogin: "Login bilan kirish",
    freeNote: "Bepul versiyada 1 va 2-biletlar ochiq, 1-bilet videolari tekin. Qolgan biletlar va bo'limlar — pullik tarifda.", paidOnly: "Bu bo'lim pullik tarifda",
    tariffs: "Tariflar", tariffsSub: "Video darsliklar va narxlar", plan: "Tarif", curPlan: "Sizning tarifingiz", sum: "so'm", buy: "Sotib olish", renew: "Uzaytirish",
    plan_video: "15 kunlik", plan_oddiy: "1 oylik", planTag_video: "Premium · video", planTag_oddiy: "Videosiz",
    planF_video: ["Barcha biletlardagi video darsliklar", "Barcha shablonlar (66 bilet)", "Rasmli savol-javoblar", "Imtihon, marafon va boshqa testlar"],
    planF_oddiy: ["Barcha shablonlar (66 bilet)", "Rasmli savol-javoblar", "Imtihon, marafon va boshqa testlar", "Video faqat 1-biletda (tekin)"],
    buyNote: "To'lov va login Telegram orqali beriladi. Yozing — tarifni ulab beramiz.", tgMissing: "Telegram manzili hali sozlanmagan",
    vidLocked: "Video darslik — Premium tarifda", vidLockedBtn: "Tariflarni ko'rish", vidNet: "Video yuklanmadi — internetni tekshiring",
    sp: [["hard", "Ko'p variantli", "5–6 javobli savollar"], ["img", "Rasmli savollar", "Vaziyat rasmi bor"], ["noimg", "Rasmsiz savollar", "Nazariy savollar"], ["yesno", "Ha / yo'q", "2 javobli savollar"], ["new", "Yangi savollar", "Hali javob bermaganlaringiz"], ["weak", "Zaif mavzu", "Eng ko'p xato qilgan mavzu"], ["rand", "Tasodifiy 20 ta", "Butun bazadan"]],
    // sozlamalar / profil
    settings: "Sozlamalar", lang: "Til", fontSize: "Matn o'lchami", small: "Kichik", medium: "O'rta", large: "Katta",
    sAuto: "Avtomatik o'tish", sAutoNote: "To'g'ri javobdan keyin keyingi savolga o'tadi", sShufA: "Javoblarni aralashtirish", sExam: "Imtihon ko'rinishi", sExamNote: "To'g'ri javoblar test oxirida ko'rinadi",
    update: "Yangilash", updateNote: "Litsenziya va yangi versiyani tekshirish (internet kerak)", checking: "Tekshirilmoqda…", upToDate: "Hammasi joyida. Siz eng so'nggi versiyadasiz.",
    newVersion: "Yangi versiya mavjud", download: "Yuklab olish", later: "Keyinroq", version: "Versiya", validUntil: "Amal qiladi", login: "Login", student: "O'quvchi",
    resetStats: "Natijalarni tozalash", resetConfirm: "Barcha natijalar, xatolar va saqlanganlar o'chiriladi. Davom etasizmi?", lastCheck: "Oxirgi tekshiruv", never: "hali yo'q",
    // kirish
    welcome: "Xush kelibsiz", loginIntro: "Login va parolingizni kiriting. Birinchi kirishda internet kerak, keyin ilova internetsiz ishlaydi.",
    tabLogin: "Kirish", tabReg: "Ro'yxatdan o'tish", regTitle: "Ro'yxatdan o'tish", regIntro: "Hisob oching — bepul versiya darhol ochiladi.",
    regBtn: "Ro'yxatdan o'tish", regNote: "Bepul versiyada 1–2 biletlar ochiq. Tarif sotib olinganda barcha biletlar va video darsliklar ochiladi.",
    noAccount: "Hisobingiz yo'qmi? «Ro'yxatdan o'tish» ni bosing — bepul versiya ochiladi.", regDone: "Ro'yxatdan o'tdingiz! Bepul versiya ochildi.",
    loginHint: "Telefon raqam yoki login", password2: "Parolni takrorlang", errFill: "Login va parolni kiriting",
    errLogin: "Login 3–32 belgi: lotin harflari, raqamlar, _ . +", errPassShort: "Parol kamida 6 belgidan iborat bo'lsin", errPass2: "Parollar bir xil emas",
    errTaken: "Bu login band. Boshqasini tanlang.", errHasAccount: "Bu qurilmada allaqachon hisob ochilgan. Shu login bilan kiring",
    checkPlan: "Tarif ulandimi? Tekshirish", checkPlanNote: "To'lovdan keyin tarif ulanganini shu tugma bilan tekshiring (internet kerak).",
    planOn: "Tarif ulandi", planNotYet: "Tarif hali ulanmagan. To'lovdan keyin biroz kuting.", logout: "Chiqish",
    or: "yoki", guestBtn: "Mehmon sifatida kirish", guestNote: "Ro'yxatdan o'tmasdan: 1–2 biletlar ochiq. Natijalar faqat shu qurilmada saqlanadi.",
    sideTitle: "Haydovchilik imtihoniga tayyorlov", sideSub: "Rasmiy imtihon savollari asosida — biletlar, mavzular va imtihon rejimi bir joyda.",
    sideFeats: ["Imtihon rejimi: 20 savol, 25 daqiqa", "Xato javobda video darslik", "Xatolar ustida ishlash va saqlanganlar", "Uch tilda: lotin, kirill, rus"],
    password: "Parol", fullName: "Ism va familiya", enter: "Kirish", needNet: "Birinchi kirish uchun internetni yoqing",
    errCreds: "Login yoki parol noto'g'ri", errDevice: "Bu login boshqa qurilmaga biriktirilgan. O'qituvchingizga murojaat qiling.", errBlocked: "Login bloklangan. O'qituvchingizga murojaat qiling.",
    errExpired: "Login muddati tugagan", errNet: "Server bilan bog'lanib bo'lmadi. Internetni tekshiring.", errOldServer: "Serverda eski versiya turibdi: ro'yxatdan o'tish hali yoqilmagan. Admin bilan bog'laning.", errApi: "Server manzili sozlanmagan (config.js → api)", errName: "Ism va familiyani to'liq yozing",
    // bloklash ekrani
    lockExpired: "Foydalanish muddati tugadi", lockExpiredNote: "Muddatni uzaytirish uchun o'qituvchingizga murojaat qiling, so'ng internetni yoqib «Yangilash» ni bosing.",
    lockBlocked: "Ilova bloklangan", lockBlockedNote: "O'qituvchingiz kirishingizni to'xtatgan. Savollar uchun unga murojaat qiling.",
    lockClock: "Qurilma vaqti noto'g'ri", lockClockNote: "Telefon sanasi va vaqtini to'g'rilang yoki internetni yoqib «Yangilash» ni bosing.",
    lockRevoked: "Qayta kirish kerak", lockRevokedNote: "Bu qurilmadagi kirish bekor qilingan. Login va parol bilan qayta kiring.", relogin: "Qayta kirish",
    // yangi dizayn (Obsidian & Gold)
    buyCourse: "Kurs sotib olish", topicsLocked: "Mavzular tarifda ochiladi", topicsLockedNote: "Barcha mavzular va {n} ta bilet tarif sotib olingandan keyin ochiladi. Tarifni tanlang:", buyShort: "Kurs", themeLight: "Kunduzgi rejimga o'tish", themeDark: "Tungi rejimga o'tish", theme: "Mavzu (rang)", themeD: "Tungi", themeL: "Kunduzgi",
    prev: "Oldingi", nextQ: "Keyingi savol", qOf: "savol", fAll: "Barchasi", fFree: "Bepul", fPrem: "Premium", fDone: "Yechilgan",
    ticketsHead: "ta imtihon bileti", perTicket: "har birida 20 tadan savol", topicsHead: "ta YHQ mavzusi · har bir bo'lim alohida mashq uchun", topicSearch: "Mavzu qidirish…",
    tSel: "Tanlangan", tPassed: "O'tilgan", tFailed: "Qayta yechish kerak", startT: " ni boshlash", ruleBox: "YHQ qoidasi",
    loginTitle: "Hisobga kirish", loginSub: "Natijalaringiz va xatolaringizni saqlab boring", showPass: "Parolni ko'rsatish", haveAccount: "Hisobingiz bormi?", noAcc: "Hisobingiz yo'qmi?",
    regSub: "Yangi hisob yarating va {n} ta biletga tayyorlaning", fullName2: "To'liq ismingiz", namePh: "Jasur Alimov", phone: "Telefon raqam", phoneOrEmail: "Telefon raqam yoki email",
    passNew: "Parol yarating", passPh8: "Kamida 8 ta belgi", regCreate: "Hisob yaratish", forgot: "Parolni unutdingizmi?", forgotShort: "Unutdingizmi?", editP: "Tahrirlash", editTitle: "Profilni tahrirlash", editSub: "Ism va parolni o'zgartirish", phoneFixed: "Telefon raqam hisobingiz logini — uni o'zgartirib bo'lmaydi", passOld: "Joriy parol", passNew2: "Yangi parol", passKeep: "Parolni o'zgartirmasangiz, bu maydonlarni bo'sh qoldiring", saveP: "Saqlash", savedP: "O'zgarishlar saqlandi", errOld: "Joriy parolni kiriting", errOldWrong: "Joriy parol noto'g'ri", upTitle: "To'liq kursni faollashtiring", upDesc: "Barcha {t} ta bilet, {m} ta mavzu, imtihon simulyatori va shpargalkaga cheksiz kirish.", statsHead: "O'quv statistikasi", stSolved: "Yechilgan biletlar", stDays: "Faol kunlar", dayN: "kun", today: "Bugun", answersN: "ta javob", langRow: "Interfeys tili", langRowSub: "Savollar va menyu tili", testSet: "Test sozlamalari", passChange: "Parolni o'zgartirish", passChangeSub: "Hisob xavfsizligini yangilash", logout: "Hisobdan chiqish", logoutQ: "Hisobdan chiqasizmi? Natijalaringiz shu qurilmada saqlanib qoladi.", qShort: "savol", homeTab: "Bosh", mistakesTab: "Xatolar", forgotNote: "Parolni tiklash uchun admin bilan bog'laning",
    googleIn: "Google orqali kirish", googleCont: "Google orqali davom etish", googleSoon: "Google orqali kirish hali ulanmagan", regLink: "Ro'yxatdan o'ting",
    errPhone: "Telefon raqamni to'g'ri kiriting: +998 90 123 45 67", errPhoneOrEmail: "Telefon raqam yoki emailni to'g'ri kiriting", errPass8: "Parol kamida 8 belgidan iborat bo'lsin"
  };
  const ru = {
    home: "Главная", tickets: "Билеты", topics: "Темы", mistakes: "Ошибки", profile: "Профиль", saved: "Сохранённые",
    exam: "Экзамен", marathon: "Марафон", survival: "Выживание", blitz: "Блиц-тест", special: "Особые тесты", cheat: "Шпаргалка", signs: "Дорожные знаки",
    practice: "Практика", test: "Проверь себя", personal: "Личное", theory: "Теория",
    progress: "Общий результат", correctAns: "верных ответов", daysLeft: "дн. осталось", qN: "вопр.", ticket: "Билет", question: "Вопрос",
    examRule: "20 вопросов · 25 минут · 3 ошибки — не сдано", marathonRule: "Все вопросы, прогресс сохраняется", survivalRule: "До первой ошибки", blitzRule: "Максимум ответов за 3 минуты",
    next: "Далее", finish: "Завершить", result: "Результат", review: "Посмотреть", again: "Заново", back: "Назад", close: "Закрыть",
    passedExam: "Экзамен сдан!", failedExam: "Экзамен не сдан", done: "Тест завершён", correctN: "Верно", wrongN: "Ошибки", time: "Время", record: "Рекорд", newRecord: "Новый рекорд!",
    timeUp: "Время вышло", tooMany: "3 ошибки — экзамен остановлен", firstWrong: "Первая ошибка — игра окончена",
    emptyMist: "Ошибок пока нет. Здесь собираются вопросы, в которых вы ошиблись.", emptySaved: "Нет сохранённых вопросов. Нажмите ☆ во время теста.", emptyQ: "Вопросы не найдены.",
    mistHint: "Вопрос с верным ответом уходит из списка", clearList: "Очистить список", cleared: "Очищено", restart: "Начать заново", bmOn: "Сохранено", bmOff: "Удалено",
    search: "Поиск…", nRes: "результатов", answered: "отвечено",
    hi: "Привет", homeTitle: "Готовьтесь к экзамену на права", ticketsSub: "экзаменационные билеты", topicsSub: "каждая тема отдельно",
    specialSub: "С картинкой, без, новые и другие", mistSub: "Решите ошибки заново", signsSub: "Вопросы по знакам", cheatSub: "Вопросы и верные ответы, поиск",
    ctaMore: "Остальные билеты — в платном тарифе",
    sQ: "Вопросы", qBase: "База вопросов", qUpd: "Обновить вопросы", qNew: "Есть новые вопросы", qNewNote: "Нажмите «Обновить вопросы» в настройках",
    qLoading: "Загрузка картинок", qDone: "Вопросы обновлены", qLatest: "У вас последняя версия вопросов", qErr: "Не удалось загрузить. Проверьте интернет.",
    watchVid: "Видео", sTest: "Настройки теста", fontPrev: "Так будет выглядеть текст вопроса", settingsBtn: "Настройки",
    plan_free: "Бесплатная версия", planTag_free: "Билеты 1–2", freeBtn: "Попробовать бесплатно", toLogin: "Войти по логину",
    freeNote: "В бесплатной версии открыты билеты 1 и 2, видео 1-го билета бесплатно. Остальные билеты и разделы — в платном тарифе.", paidOnly: "Этот раздел — в платном тарифе",
    tariffs: "Тарифы", tariffsSub: "Видеоуроки и цены", plan: "Тариф", curPlan: "Ваш тариф", sum: "сум", buy: "Купить", renew: "Продлить",
    plan_video: "15 дней", plan_oddiy: "1 месяц", planTag_video: "Премиум · видео", planTag_oddiy: "Без видео",
    planF_video: ["Видеоуроки во всех билетах", "Все шаблоны (66 билетов)", "Вопросы с картинками", "Экзамен, марафон и другие тесты"],
    planF_oddiy: ["Все шаблоны (66 билетов)", "Вопросы с картинками", "Экзамен, марафон и другие тесты", "Видео только в 1-м билете (бесплатно)"],
    buyNote: "Оплата и логин — через Telegram. Напишите, и мы подключим тариф.", tgMissing: "Адрес Telegram ещё не настроен",
    vidLocked: "Видеоурок — в тарифе Премиум", vidLockedBtn: "Смотреть тарифы", vidNet: "Видео не загрузилось — проверьте интернет",
    sp: [["hard", "Много вариантов", "Вопросы с 5–6 ответами"], ["img", "С картинкой", "Есть ситуация"], ["noimg", "Без картинки", "Теория"], ["yesno", "Да / нет", "2 варианта"], ["new", "Новые вопросы", "Ещё без ответа"], ["weak", "Слабая тема", "Больше всего ошибок"], ["rand", "Случайные 20", "Из всей базы"]],
    settings: "Настройки", lang: "Язык", fontSize: "Размер текста", small: "Мелкий", medium: "Средний", large: "Крупный",
    sAuto: "Автопереход", sAutoNote: "После верного ответа — следующий вопрос", sShufA: "Перемешивать ответы", sExam: "Режим экзамена", sExamNote: "Верные ответы — в конце теста",
    update: "Обновить", updateNote: "Проверить лицензию и новую версию (нужен интернет)", checking: "Проверка…", upToDate: "Всё в порядке. У вас последняя версия.",
    newVersion: "Доступна новая версия", download: "Скачать", later: "Позже", version: "Версия", validUntil: "Действует до", login: "Логин", student: "Ученик",
    resetStats: "Сбросить результаты", resetConfirm: "Все результаты, ошибки и сохранённые будут удалены. Продолжить?", lastCheck: "Последняя проверка", never: "ещё нет",
    welcome: "Добро пожаловать", loginIntro: "Введите логин и пароль. Для первого входа нужен интернет, дальше приложение работает без него.",
    tabLogin: "Вход", tabReg: "Регистрация", regTitle: "Регистрация", regIntro: "Создайте аккаунт — бесплатная версия откроется сразу.",
    regBtn: "Зарегистрироваться", regNote: "В бесплатной версии открыты билеты 1–2. После покупки тарифа откроются все билеты и видеоуроки.",
    noAccount: "Нет аккаунта? Нажмите «Регистрация» — откроется бесплатная версия.", regDone: "Вы зарегистрированы! Бесплатная версия открыта.",
    loginHint: "Номер телефона или логин", password2: "Повторите пароль", errFill: "Введите логин и пароль",
    errLogin: "Логин 3–32 символа: латиница, цифры, _ . +", errPassShort: "Пароль — не менее 6 символов", errPass2: "Пароли не совпадают",
    errTaken: "Этот логин занят. Выберите другой.", errHasAccount: "На этом устройстве уже есть аккаунт. Войдите с логином",
    checkPlan: "Тариф подключён? Проверить", checkPlanNote: "После оплаты проверьте подключение тарифа этой кнопкой (нужен интернет).",
    planOn: "Тариф подключён", planNotYet: "Тариф ещё не подключён. Подождите немного после оплаты.", logout: "Выйти",
    or: "или", guestBtn: "Войти как гость", guestNote: "Без регистрации: открыты билеты 1–2. Результаты сохраняются только на этом устройстве.",
    sideTitle: "Подготовка к экзамену на права", sideSub: "На основе официальных экзаменационных вопросов — билеты, темы и режим экзамена в одном месте.",
    sideFeats: ["Режим экзамена: 20 вопросов, 25 минут", "Видеоурок при неверном ответе", "Работа над ошибками и сохранённые", "Три языка: латиница, кириллица, русский"],
    password: "Пароль", fullName: "Имя и фамилия", enter: "Войти", needNet: "Для первого входа включите интернет",
    errCreds: "Неверный логин или пароль", errDevice: "Этот логин привязан к другому устройству. Обратитесь к преподавателю.", errBlocked: "Логин заблокирован. Обратитесь к преподавателю.",
    errExpired: "Срок действия логина истёк", errNet: "Нет связи с сервером. Проверьте интернет.", errOldServer: "На сервере старая версия: регистрация ещё не включена. Свяжитесь с админом.", errApi: "Адрес сервера не настроен (config.js → api)", errName: "Введите имя и фамилию полностью",
    lockExpired: "Срок использования истёк", lockExpiredNote: "Для продления обратитесь к преподавателю, затем включите интернет и нажмите «Обновить».",
    lockBlocked: "Приложение заблокировано", lockBlockedNote: "Преподаватель приостановил ваш доступ.",
    lockClock: "Неверное время на устройстве", lockClockNote: "Исправьте дату и время телефона или включите интернет и нажмите «Обновить».",
    lockRevoked: "Нужен повторный вход", lockRevokedNote: "Вход на этом устройстве отменён. Войдите снова с логином и паролем.", relogin: "Войти снова",
    buyCourse: "Купить курс", topicsLocked: "Темы открываются в тарифе", topicsLockedNote: "Все темы и {n} билетов откроются после покупки тарифа. Выберите тариф:", buyShort: "Курс", themeLight: "Включить дневной режим", themeDark: "Включить ночной режим", theme: "Тема", themeD: "Ночная", themeL: "Дневная",
    prev: "Назад", nextQ: "Следующий вопрос", qOf: "вопр.", fAll: "Все", fFree: "Бесплатно", fPrem: "Премиум", fDone: "Решённые",
    ticketsHead: "экзаменационных билетов", perTicket: "в каждом по 20 вопросов", topicsHead: "тем ПДД · каждая отдельно", topicSearch: "Поиск темы…",
    tSel: "Выбран", tPassed: "Сдан", tFailed: "Нужно перерешать", startT: " — начать", ruleBox: "Правило ПДД",
    loginTitle: "Вход в аккаунт", loginSub: "Сохраняйте результаты и ошибки", showPass: "Показать пароль", haveAccount: "Уже есть аккаунт?", noAcc: "Нет аккаунта?",
    regSub: "Создайте аккаунт и готовьтесь по {n} билетам", fullName2: "Полное имя", namePh: "Жасур Алимов", phone: "Номер телефона", phoneOrEmail: "Номер телефона или email",
    passNew: "Придумайте пароль", passPh8: "Не менее 8 символов", regCreate: "Создать аккаунт", forgot: "Забыли пароль?", forgotShort: "Забыли?", editP: "Изменить", editTitle: "Редактировать профиль", editSub: "Изменить имя и пароль", phoneFixed: "Номер телефона — логин аккаунта, его нельзя изменить", passOld: "Текущий пароль", passNew2: "Новый пароль", passKeep: "Если не меняете пароль, оставьте эти поля пустыми", saveP: "Сохранить", savedP: "Изменения сохранены", errOld: "Введите текущий пароль", errOldWrong: "Неверный текущий пароль", upTitle: "Активируйте полный курс", upDesc: "Безлимитный доступ ко всем {t} билетам, {m} темам, симулятору экзамена и шпаргалке.", statsHead: "Статистика обучения", stSolved: "Решённые билеты", stDays: "Активные дни", dayN: "дн.", today: "Сегодня", answersN: "ответов", langRow: "Язык интерфейса", langRowSub: "Язык вопросов и меню", testSet: "Настройки теста", passChange: "Изменить пароль", passChangeSub: "Обновить защиту аккаунта", logout: "Выйти из аккаунта", logoutQ: "Выйти из аккаунта? Результаты останутся на этом устройстве.", qShort: "вопр.", homeTab: "Главная", mistakesTab: "Ошибки", forgotNote: "Для восстановления пароля свяжитесь с админом",
    googleIn: "Войти через Google", googleCont: "Продолжить через Google", googleSoon: "Вход через Google пока не подключён", regLink: "Зарегистрируйтесь",
    errPhone: "Введите номер правильно: +998 90 123 45 67", errPhoneOrEmail: "Введите номер телефона или email правильно", errPass8: "Пароль — не менее 8 символов"
  };
  const keep = x => typeof x === 'string' && /^[a-z]+$/.test(x);
  const cyrArr = v => Array.isArray(v) ? v.map(cyrArr) : keep(v) ? v : toCyr(v);
  const kr = {};
  for (const k in uz) kr[k] = Array.isArray(uz[k]) ? cyrArr(uz[k]) : toCyr(uz[k]);

  G.toCyr = toCyr;
  G.T = { uz, kr, ru };
  G.LANGS = [['uz', "O'zbekcha"], ['kr', 'Ўзбекча'], ['ru', 'Русский']];
})(window);
