import type { NextFunction, Request, Response } from 'express';

/**
 * Internationalization (i18n) support for E-Avto Test
 * Supports: uz (Latin), uz_cyrl (Cyrillic), ru (Russian)
 */

export type Language = 'uz' | 'uz_cyrl' | 'ru';

export const SUPPORTED_LANGUAGES: Language[] = ['uz', 'uz_cyrl', 'ru'];
export const DEFAULT_LANGUAGE: Language = 'uz';

type TranslationKey = keyof typeof translations.uz;

type I18nRequest = Request & {
  t?: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  lang?: Language;
};

export const translations = {
  // O'zbekcha (Lotin)
  uz: {
    // Authentication
    'auth.invalid_credentials': 'Login yoki parol noto\'g\'ri',
    'auth.account_disabled': 'Hisobingiz bloklangan',
    'auth.account_locked': 'Juda ko\'p urinishlar. Keyinroq qayta urinib ko\'ring',
    'auth.email_already_exists': 'Bu email allaqachon ro\'yxatdan o\'tgan',
    'auth.phone_already_exists': 'Bu telefon raqam allaqachon ro\'yxatdan o\'tgan',
    'auth.invalid_token': 'Token yaroqsiz yoki muddati o\'tgan',
    'auth.email_not_verified': 'Iltimos, emailingizni tasdiqlang',
    'auth.password_too_weak': 'Parol juda zaif. Kamida 8 ta belgi kerak',
    'auth.registration_success': 'Ro\'yxatdan o\'tdingiz! Emailingizni tasdiqlang',
    'auth.login_success': 'Xush kelibsiz!',
    'auth.logout_success': 'Tizimdan chiqdingiz',
    'auth.2fa_required': 'Ikki bosqichli autentifikatsiya kodi kerak',
    'auth.2fa_invalid': 'Noto\'g\'ri tasdiqlash kodi',
    'auth.2fa_enabled': 'Ikki bosqichli autentifikatsiya yoqildi',
    'auth.2fa_disabled': 'Ikki bosqichli autentifikatsiya o\'chirildi',
    
    // Errors
    'error.not_found': 'Topilmadi',
    'error.unauthorized': 'Ruxsat berilmagan',
    'error.forbidden': 'Kirish taqiqlangan',
    'error.bad_request': 'Noto\'g\'ri so\'rov',
    'error.internal_server': 'Server xatosi',
    'error.validation_failed': 'Ma\'lumotlar noto\'g\'ri',
    
    // Test
    'test.started': 'Test boshlandi',
    'test.finished': 'Test yakunlandi',
    'test.passed': 'Tabriklaymiz! Siz testdan o\'tdingiz',
    'test.failed': 'Afsuski, test topshirilmadi',
    'test.no_questions': 'Savollar mavjud emas',
    'test.already_finished': 'Test allaqachon yakunlangan',
    'test.time_expired': 'Vaqt tugadi',
    'test.question_not_found': 'Savol topilmadi',
    'test.invalid_answer': 'Noto\'g\'ri javob',
    'test.attempt_limit': 'Urinishlar soni tugadi',
    
    // Course
    'course.not_found': 'Kurs topilmadi',
    'course.no_access': 'Bu kursga kirishingiz yo\'q',
    'course.enrollment_required': 'Kursga yozilish kerak',
    'course.created': 'Kurs yaratildi',
    'course.updated': 'Kurs yangilandi',
    'course.deleted': 'Kurs o\'chirildi',
    
    // Payment
    'payment.success': 'To\'lov muvaffaqiyatli',
    'payment.failed': 'To\'lov amalga oshmadi',
    'payment.pending': 'To\'lov kutilmoqda',
    'payment.cancelled': 'To\'lov bekor qilindi',
    
    // Notification
    'notification.test_passed': 'Siz {score}% ball bilan testdan o\'tdingiz!',
    'notification.test_failed': 'Test topshirilmadi. {correct}/{total} to\'g\'ri javob',
    'notification.payment_success': 'To\'lovingiz qabul qilindi',
    'notification.new_lesson': 'Yangi dars: {title}',
    'notification.attendance_absent': 'Siz darsda yo\'q bo\'ldingiz',
    
    // Common
    'common.success': 'Muvaffaqiyatli',
    'common.error': 'Xato',
    'common.loading': 'Yuklanmoqda...',
    'common.save': 'Saqlash',
    'common.cancel': 'Bekor qilish',
    'common.delete': 'O\'chirish',
    'common.edit': 'Tahrirlash',
    'common.view': 'Ko\'rish',
    'common.back': 'Orqaga',
    'common.next': 'Keyingi',
    'common.previous': 'Oldingi',
    'common.submit': 'Yuborish',
    'common.confirm': 'Tasdiqlash',
    'common.yes': 'Ha',
    'common.no': 'Yo\'q',
  },
  
  // O'zbekcha (Kirill)
  uz_cyrl: {
    // Authentication
    'auth.invalid_credentials': 'Логин ёки парол нотўғри',
    'auth.account_disabled': 'Ҳисобингиз блокланган',
    'auth.account_locked': 'Жуда кўп уринишлар. Кейинроқ қайта уриниб кўринг',
    'auth.email_already_exists': 'Бу email аллақачон рўйхатдан ўтган',
    'auth.phone_already_exists': 'Бу телефон рақам аллақачон рўйхатдан ўтган',
    'auth.invalid_token': 'Токен яроқсиз ёки муддати ўтган',
    'auth.email_not_verified': 'Илтимос, emailингизни тасдиқланг',
    'auth.password_too_weak': 'Парол жуда заиф. Камида 8 та белги керак',
    'auth.registration_success': 'Рўйхатдан ўтдингиз! Emailингизни тасдиқланг',
    'auth.login_success': 'Хуш келибсиз!',
    'auth.logout_success': 'Тизимдан чиқдингиз',
    'auth.2fa_required': 'Икки босқичли аутентификация коди керак',
    'auth.2fa_invalid': 'Нотўғри тасдиқлаш коди',
    'auth.2fa_enabled': 'Икки босқичли аутентификация ёқилди',
    'auth.2fa_disabled': 'Икки босқичли аутентификация ўчирилди',
    
    // Errors
    'error.not_found': 'Топилмади',
    'error.unauthorized': 'Рухсат берилмаган',
    'error.forbidden': 'Кириш тақиқланган',
    'error.bad_request': 'Нотўғри сўров',
    'error.internal_server': 'Сервер хатоси',
    'error.validation_failed': 'Маълумотлар нотўғри',
    
    // Test
    'test.started': 'Тест бошланди',
    'test.finished': 'Тест якунланди',
    'test.passed': 'Табриклаймиз! Сиз тестдан ўтдингиз',
    'test.failed': 'Афсуски, тест топширилмади',
    'test.no_questions': 'Саволлар мавжуд эмас',
    'test.already_finished': 'Тест аллақачон якунланган',
    'test.time_expired': 'Вақт тугади',
    'test.question_not_found': 'Савол топилмади',
    'test.invalid_answer': 'Нотўғри жавоб',
    'test.attempt_limit': 'Уринишлар сони тугади',
    
    // Course
    'course.not_found': 'Курс топилмади',
    'course.no_access': 'Бу курсга киришингиз йўқ',
    'course.enrollment_required': 'Курсга ёзилиш керак',
    'course.created': 'Курс яратилди',
    'course.updated': 'Курс янгиланди',
    'course.deleted': 'Курс ўчирилди',
    
    // Payment
    'payment.success': 'Тўлов муваффақиятли',
    'payment.failed': 'Тўлов амалга ошмади',
    'payment.pending': 'Тўлов кутилмоқда',
    'payment.cancelled': 'Тўлов бекор қилинди',
    
    // Notification
    'notification.test_passed': 'Сиз {score}% балл билан тестдан ўтдингиз!',
    'notification.test_failed': 'Тест топширилмади. {correct}/{total} тўғри жавоб',
    'notification.payment_success': 'Тўловингиз қабул қилинди',
    'notification.new_lesson': 'Янги дарс: {title}',
    'notification.attendance_absent': 'Сиз дарсда йўқ бўлдингиз',
    
    // Common
    'common.success': 'Муваффақиятли',
    'common.error': 'Хато',
    'common.loading': 'Юкланмоқда...',
    'common.save': 'Сақлаш',
    'common.cancel': 'Бекор қилиш',
    'common.delete': 'Ўчириш',
    'common.edit': 'Таҳрирлаш',
    'common.view': 'Кўриш',
    'common.back': 'Орқага',
    'common.next': 'Кейинги',
    'common.previous': 'Олдинги',
    'common.submit': 'Юбориш',
    'common.confirm': 'Тасдиқлаш',
    'common.yes': 'Ҳа',
    'common.no': 'Йўқ',
  },
  
  // Ruscha
  ru: {
    // Authentication
    'auth.invalid_credentials': 'Неверный логин или пароль',
    'auth.account_disabled': 'Ваш аккаунт заблокирован',
    'auth.account_locked': 'Слишком много попыток. Попробуйте позже',
    'auth.email_already_exists': 'Этот email уже зарегистрирован',
    'auth.phone_already_exists': 'Этот номер телефона уже зарегистрирован',
    'auth.invalid_token': 'Токен недействителен или истек',
    'auth.email_not_verified': 'Пожалуйста, подтвердите ваш email',
    'auth.password_too_weak': 'Слишком слабый пароль. Минимум 8 символов',
    'auth.registration_success': 'Вы зарегистрированы! Подтвердите email',
    'auth.login_success': 'Добро пожаловать!',
    'auth.logout_success': 'Вы вышли из системы',
    'auth.2fa_required': 'Требуется код двухфакторной аутентификации',
    'auth.2fa_invalid': 'Неверный код подтверждения',
    'auth.2fa_enabled': 'Двухфакторная аутентификация включена',
    'auth.2fa_disabled': 'Двухфакторная аутентификация отключена',
    
    // Errors
    'error.not_found': 'Не найдено',
    'error.unauthorized': 'Не авторизован',
    'error.forbidden': 'Доступ запрещен',
    'error.bad_request': 'Неверный запрос',
    'error.internal_server': 'Ошибка сервера',
    'error.validation_failed': 'Данные неверны',
    
    // Test
    'test.started': 'Тест начат',
    'test.finished': 'Тест завершен',
    'test.passed': 'Поздравляем! Вы прошли тест',
    'test.failed': 'К сожалению, тест не сдан',
    'test.no_questions': 'Вопросы отсутствуют',
    'test.already_finished': 'Тест уже завершен',
    'test.time_expired': 'Время истекло',
    'test.question_not_found': 'Вопрос не найден',
    'test.invalid_answer': 'Неверный ответ',
    'test.attempt_limit': 'Исчерпаны попытки',
    
    // Course
    'course.not_found': 'Курс не найден',
    'course.no_access': 'У вас нет доступа к этому курсу',
    'course.enrollment_required': 'Требуется запись на курс',
    'course.created': 'Курс создан',
    'course.updated': 'Курс обновлен',
    'course.deleted': 'Курс удален',
    
    // Payment
    'payment.success': 'Оплата успешна',
    'payment.failed': 'Оплата не прошла',
    'payment.pending': 'Ожидается оплата',
    'payment.cancelled': 'Оплата отменена',
    
    // Notification
    'notification.test_passed': 'Вы прошли тест с результатом {score}%!',
    'notification.test_failed': 'Тест не сдан. {correct}/{total} правильных ответов',
    'notification.payment_success': 'Ваш платеж принят',
    'notification.new_lesson': 'Новый урок: {title}',
    'notification.attendance_absent': 'Вы отсутствовали на занятии',
    
    // Common
    'common.success': 'Успешно',
    'common.error': 'Ошибка',
    'common.loading': 'Загрузка...',
    'common.save': 'Сохранить',
    'common.cancel': 'Отмена',
    'common.delete': 'Удалить',
    'common.edit': 'Редактировать',
    'common.view': 'Просмотр',
    'common.back': 'Назад',
    'common.next': 'Далее',
    'common.previous': 'Предыдущий',
    'common.submit': 'Отправить',
    'common.confirm': 'Подтвердить',
    'common.yes': 'Да',
    'common.no': 'Нет',
  },
} as const;

/**
 * Get translation for a key in the specified language
 */
export const t = (key: TranslationKey, lang: Language = DEFAULT_LANGUAGE, vars?: Record<string, string | number>): string => {
  let text: string = translations[lang][key] || translations[DEFAULT_LANGUAGE][key] || key;
  
  // Replace variables {varName}
  if (vars) {
    Object.entries(vars).forEach(([varKey, value]) => {
      text = text.replace(new RegExp(`\\{${varKey}\\}`, 'g'), String(value));
    });
  }
  
  return text;
};

/**
 * Get user's preferred language from request or default
 */
export const getUserLanguage = (acceptLanguage?: string): Language => {
  if (!acceptLanguage) return DEFAULT_LANGUAGE;
  
  const preferred = acceptLanguage.split(',')[0]?.trim().toLowerCase();
  
  if (preferred?.includes('ru')) return 'ru';
  if (preferred?.includes('uz-cyrl')) return 'uz_cyrl';
  return 'uz';
};

/**
 * Middleware to attach translation function to request
 */
export const i18nMiddleware = (req: Request, _res: Response, next: NextFunction) => {
  const request = req as I18nRequest;
  const lang = getUserLanguage(request.headers['accept-language']);
  request.t = (key: TranslationKey, vars?: Record<string, string | number>) => t(key, lang, vars);
  request.lang = lang;
  next();
};
