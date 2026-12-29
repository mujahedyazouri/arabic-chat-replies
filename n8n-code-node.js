/**
 * arabic-chat-replies
 * Understand short Arabic replies in a chatbot: yes / no / stop, a number from
 * a menu, a mobile number, or the days and hours a shop is open. One file, no
 * dependencies.
 *
 * Rule number one: when a reply is not clear, say so. The bot should ask again,
 * never guess a "yes".
 *
 * MIT License. https://github.com/mujahedyazouri/arabic-chat-replies
 */

/* ---------- 1. Clean the text ---------- */

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

/** Arabic-Indic (٠-٩) and Persian (۰-۹) digits become 0-9. */
function latinDigits(text) {
  return String(text ?? '')
    .replace(/[٠-٩]/g, (d) => ARABIC_DIGITS.indexOf(d))
    .replace(/[۰-۹]/g, (d) => PERSIAN_DIGITS.indexOf(d));
}

/**
 * One spelling for every reply: no diacritics, no stretched letters, one form
 * of alef / yeh / teh marbuta, Latin digits, lower case, no punctuation.
 */
function normalizeArabic(text) {
  return latinDigits(String(text ?? '').normalize('NFKC'))
    .replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '') // invisible direction marks
    .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '') // diacritics and tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ی/g, 'ي')
    .replace(/ک/g, 'ك')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ء/g, '')
    .toLowerCase()
    .replace(/([^\d\s])\1{2,}/gu, '$1') // ايوااااا -> ايوا
    .replace(/[^\p{L}\p{N}\p{Extended_Pictographic}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* ---------- 2. Yes, no, stop or unclear ---------- */

const phrases = (list) => new Set(list.map(normalizeArabic));

// These contain "no" and still mean yes. They are checked first.
const YES_WITH_NO = phrases([
  'لا مانع', 'لا مانع عندي', 'ما عندي مانع', 'ما في مانع', 'مفيش مانع', 'ماعندي مانع',
  'لا مشكلة', 'ما في مشكلة', 'مافي مشكلة', 'مش مشكلة', 'مفيش مشكلة', 'ما عندي مشكلة',
  'ما فيها مشكلة', 'ما في اي مشكلة', 'مو مشكلة', 'بدون مشكلة', 'بلا مشكلة', 'لا يوجد مانع',
  'لا يوجد لدي مانع', 'ليش لا', 'ليه لا', 'لم لا', 'اكيد ليش لا',
  'no problem', 'why not',
]);

const YES = phrases([
  'نعم', 'اه', 'آه', 'اي', 'إي', 'ايوه', 'أيوا', 'ايوة', 'ايه', 'اجل', 'أجل', 'بلى',
  'تمام', 'ماشي', 'موافق', 'موافقة', 'موافقين', 'انا موافق', 'انا موافقة', 'اوافق', 'نوافق', 'أكيد',
  'بالتأكيد', 'طبعا', 'اوك', 'اوكي', 'أوكيه', 'اوكى', 'حاضر', 'صح', 'صحيح', 'مضبوط',
  'بدي', 'ابغى', 'عايز', 'اشترك', 'yes', 'yep', 'yeah', 'ok', 'okay', 'sure', 'y',
  '👍', '✅', '👌',
]);

const NO = phrases([
  'لا', 'لأ', 'لاء', 'كلا', 'لا شكرا', 'شكرا لا', 'مش موافق', 'مش موافقة', 'مو موافق',
  'مو موافقة', 'غير موافق', 'غير موافقة', 'لست موافقا', 'لا اوافق', 'ما بوافق', 'ما بدي',
  'لا ما بدي', 'ما بدي شي', 'ما بدي اشي', 'مابدي', 'بديش', 'ما بديش', 'اكيد لا', 'لا اكيد', 'طبعا لا',
  'لا طبعا', 'مش عايز', 'مش عاوز', 'ما ابغى', 'ما ابي', 'لا اريد',
  'مش هلأ', 'مش هسا', 'مو الحين', 'مش دلوقتي', 'ليس الان', 'مش مهتم', 'مش مهتمة',
  'غير مهتم', 'مش تمام', 'مو تمام', 'مش صحيح', 'مو صحيح', 'مش صح', 'غلط', 'خطأ',
  'no', 'nope', 'no thanks', 'no thank you', 'not now', 'n', '👎', '❌',
]);

const STOP = phrases([
  'وقف', 'اوقف', 'توقف', 'وقفوا', 'ايقاف', 'إيقاف', 'الغاء', 'إلغاء', 'الغي', 'الغي الاشتراك',
  'إلغاء الاشتراك', 'الغاء اشتراك', 'الغوا اشتراكي', 'لا ترسل', 'لا ترسلوا', 'لا ترسلولي',
  'لا تبعث', 'لا تبعثوا', 'لا تبعثولي', 'ما تبعثولي', 'ما تبعتولي', 'ما تبعتوا', 'بطلوا تبعثوا',
  'بطلوا تبعتولي', 'احذف رقمي', 'احذفوا رقمي', 'شيلوا رقمي', 'امسحوا رقمي', 'بلاش رسائل',
  'وقفوا الرسائل', 'stop', 'stop sending', 'unsubscribe', 'cancel', 'opt out', 'remove me',
  "don't send", "don't message me",
]);

// Politeness around the answer. It never changes the meaning.
const POLITE = phrases([
  'لو سمحت', 'لو سمحتي', 'لو سمحتوا', 'من فضلك', 'من فضلكم', 'رجاء', 'شكرا', 'شكرا كتير',
  'شكرا الك', 'يسلمو', 'يعطيك العافية', 'الله يعطيك العافية', 'اخي', 'اختي', 'حبيبي', 'والله',
  'please', 'thanks', 'thank you',
]);

function stripPolite(text) {
  let out = ` ${text} `;
  for (const p of [...POLITE].sort((a, b) => b.length - a.length)) {
    out = out.split(` ${p} `).join(' ');
  }
  return out.replace(/\s+/g, ' ').trim();
}

// "تماام", "لاا", "اهه": one doubled letter is a typing habit, not another word.
const squeeze = (text) => text.replace(/([^\d\s])\1+/gu, '$1');
const squeezed = (set) => new Set([...set].map(squeeze));
const ANSWERS = [
  ['stop', STOP, squeezed(STOP)],
  ['yes', YES_WITH_NO, squeezed(YES_WITH_NO)],
  ['no', NO, squeezed(NO)],
  ['yes', YES, squeezed(YES)],
];

const STOP_PHRASES = [...STOP].filter((p) => p.includes(' '));

/**
 * 'yes' | 'no' | 'stop' | 'unclear'
 * Yes and no need the WHOLE reply to be a known answer. "موافق بس بدي اعرف السعر"
 * (I agree but I want to know the price) carries a condition, so it is 'unclear'.
 * A stop phrase counts anywhere in the reply: people explain when they are annoyed.
 */
function readAnswer(text) {
  const full = normalizeArabic(text).replace(/\ufe0f/g, '');
  // "نعم؟" is "pardon?", "اي؟" is "which one?", "تمام؟" is "is that OK?"
  const asks = /[?؟]/.test(String(text ?? ''));
  for (const reply of [full, stripPolite(full)]) {
    if (!reply) continue;
    const words = reply.split(' ');
    for (const [answer, known, knownSqueezed] of ANSWERS) {
      const is = (t) => known.has(t) || knownSqueezed.has(squeeze(t));
      if (!is(reply) && !words.every(is)) continue; // also "لا لا" and "اه تمام موافق"
      return asks && known !== STOP && known !== YES_WITH_NO ? 'unclear' : answer;
    }
  }
  const askedWhy = /(^|\s)(ليش|ليه|لماذا|why)(\s|$)/.test(full); // "why don't you send ...?"
  if (!askedWhy && STOP_PHRASES.some((p) => ` ${full} `.includes(` ${p} `))) return 'stop';
  return 'unclear';
}

/* ---------- 3. Numbers and menus ---------- */

// Left out on purpose: "ست" is six and also "lady", "تمن" is eight and also "price".
const UNITS = {
  صفر: 0, واحد: 1, وحده: 1, اتنين: 2, اثنين: 2, اثنان: 2, تنتين: 2, تلاته: 3, ثلاثه: 3,
  تلات: 3, ثلاث: 3, اربعه: 4, اربع: 4, خمسه: 5, خمس: 5, سته: 6, سبعه: 7, سبع: 7,
  تمنيه: 8, تمانيه: 8, ثمانيه: 8, ثمان: 8, تسعه: 9, تسع: 9, عشره: 10, عشر: 10,
  احدعش: 11, حداشر: 11, اتنعش: 12, اطنعش: 12, اتناشر: 12, تلتعش: 13, تلطعش: 13, تلتاشر: 13,
  اربعتعش: 14, اربعطعش: 14, اربعتاشر: 14, خمستعش: 15, خمسطعش: 15, خمستاشر: 15,
  ستعش: 16, سطعش: 16, ستاشر: 16, سبعتعش: 17, سبعطعش: 17, سبعتاشر: 17,
  تمنتعش: 18, تمنطعش: 18, تمنتاشر: 18, تسعتعش: 19, تسعطعش: 19, تسعتاشر: 19,
};
const TENS = {
  عشرين: 20, عشرون: 20, تلاتين: 30, ثلاثين: 30, ثلاثون: 30, اربعين: 40, اربعون: 40,
  خمسين: 50, خمسون: 50, ستين: 60, ستون: 60, سبعين: 70, سبعون: 70, تمانين: 80, ثمانين: 80,
  ثمانون: 80, تسعين: 90, تسعون: 90,
};
const ORDINALS = {
  الاول: 1, الاولي: 1, التاني: 2, الثاني: 2, التانيه: 2, الثانيه: 2, التالت: 3,
  الثالث: 3, التالته: 3, الثالثه: 3, الرابع: 4, الرابعه: 4, الخامس: 5, الخامسه: 5,
  السادس: 6, السادسه: 6, السابع: 7, السابعه: 7, التامن: 8, الثامن: 8, التامنه: 8,
  الثامنه: 8, التاسع: 9, التاسعه: 9, العاشر: 10, العاشره: 10,
};
// Without "ال" these need a noun after them: "تاني واحد" is the second one,
// "تاني" alone is "again".
const BARE_ORDINALS = {
  اول: 1, تاني: 2, ثاني: 2, تالت: 3, ثالث: 3, رابع: 4, خامس: 5, سادس: 6, سابع: 7,
  تامن: 8, ثامن: 8, تاسع: 9, عاشر: 10,
};
const AFTER_ORDINAL = new Set(['واحد', 'وحده', 'خيار', 'اختيار', 'رقم', 'نوع', 'قسم', 'option', 'one']);
const own = (table, key) => (Object.hasOwn(table, key) ? table[key] : null);

// "ولا واحد" is none, "اي واحد" is any, "كل واحد" is each: not a 1.
const NOT_A_ONE = new Set(['ولا', 'اي', 'كل', 'شي']);

/**
 * Every whole number in the reply, in order: digits, or words from 0 to 99.
 * Seven digits or more is a phone or an order number, not a count: skipped.
 */
function readNumbers(text) {
  const words = normalizeArabic(latinDigits(text)
    .replace(/\ufe0f?\u20e3/g, ' ') // 2️⃣ is "2" + two signs
    .replace(/\d+(?:[.\u066b]\d+)+/g, ' ')) // 2.5 is not a whole number
    .replace(/(^|\s)و\s+(?=\S)/g, '$1و') // "خمسة و عشرين" is written both ways
    .split(' ');
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const digits = w.match(/^و?(\d+)$/);
    if (digits) {
      if (digits[1].length < 7) out.push(Number(digits[1]));
      continue;
    }
    const ordinal = own(BARE_ORDINALS, w);
    if (ordinal !== null) {
      if (AFTER_ORDINAL.has(words[i + 1])) { out.push(ordinal); i++; }
      continue;
    }
    if ((w === 'واحد' || w === 'وحده') && NOT_A_ONE.has(words[i - 1])) continue;
    const bare = w.length > 3 && w.startsWith('و') && own(UNITS, w) === null ? w.slice(1) : w;
    const unit = own(UNITS, bare);
    const next = words[i + 1] || '';
    const nextTen = next.startsWith('و') ? own(TENS, next.slice(1)) : null;
    if (unit !== null && unit > 0 && unit < 10 && nextTen !== null) {
      out.push(nextTen + unit); // خمسة وعشرين
      i++;
      continue;
    }
    const value = unit ?? own(TENS, bare) ?? own(ORDINALS, bare);
    if (value !== null) out.push(value);
  }
  return out;
}

// "مش 3", "ما بدي مطاعم", "كلهم الا 3": the reply names what to leave OUT.
const NEGATION = /(^|\s)(لا|ولا|ما|مش|مو|مب|بدون|بلا|بلاش|غير|الا|عدا|ماعدا|باستثنا|no|not|without|except)(\s|$)/;

/** The one number in the reply, or null: none, more than one, or a "not". */
function readNumber(text) {
  const reply = normalizeArabic(text);
  if (NEGATION.test(reply)) return null;
  const found = readNumbers(text);
  if (found.length === 1) return found[0];
  // "واحد واحد" is still 1. "واحد كبير وواحد صغير" is two things: ask.
  const repeated = found.length > 1 && new Set(reply.split(' ')).size === 1;
  return repeated ? found[0] : null;
}

const ALL = phrases([
  'الكل', 'كلهم', 'كله', 'كلها', 'كل شي', 'كل اشي', 'كل شيء', 'الجميع', 'جميعها', 'كل الخيارات',
  'كل الاقسام', 'كل العروض', 'all', 'all of them', 'everything',
]);

/**
 * What did they pick from a numbered menu? Options are plain labels.
 * Returns { picks: [{ number, label }], rejected: [numbers not on the menu] }.
 * Both empty means: ask again.
 */
function readChoices(text, options) {
  const labels = options.map((o) => normalizeArabic(o));
  const reply = normalizeArabic(text);
  const pick = (i) => ({ number: i + 1, label: options[i] });

  const exact = reply ? labels.indexOf(reply) : -1;
  if (exact !== -1) return { picks: [pick(exact)], rejected: [] };
  if (ALL.has(stripPolite(reply))) return { picks: options.map((_, i) => pick(i)), rejected: [] };
  if (NEGATION.test(reply)) return { picks: [], rejected: [] };

  const numbers = [...new Set(readNumbers(text))];
  if (numbers.length) {
    const onMenu = (n) => n >= 1 && n <= options.length;
    return { picks: numbers.filter(onMenu).map((n) => pick(n - 1)), rejected: numbers.filter((n) => !onMenu(n)) };
  }
  const padded = ` ${reply} `;
  const named = labels.map((label, i) => (
    label && ['', 'و', 'ال', 'وال'].some((p) => padded.includes(` ${p}${label} `)) ? pick(i) : null
  )).filter(Boolean);
  return { picks: named, rejected: [] };
}

/* ---------- 4. Mobile numbers ---------- */

// National mobile number without the leading 0. Format only: it cannot tell
// whether a number is in use.
const MOBILE = {
  JO: { code: '962', pattern: /^7(?:[789]\d|22)\d{6}$/ }, // 077, 078, 079 and 0722 (since Nov 2026)
  SA: { code: '966', pattern: /^5\d{8}$/ },
  AE: { code: '971', pattern: /^5\d{8}$/ },
  EG: { code: '20', pattern: /^1[0125]\d{8}$/ },
  KW: { code: '965', pattern: /^(?:41\d{6}|[569]\d{7})$/ }, // 5, 6, 9 and the 41 range (CITRA plan, 2023)
  // Qatar, Bahrain and Oman: eight digits, no leading zero. The mobile ranges are the ones in
  // Google's libphonenumber metadata 9.0.46 (December 2026).
  QA: { code: '974', pattern: /^[3567]\d{7}$/ },
  // Bahrain shares the 66 block: 666x is mobile, 660x is a landline.
  BH: { code: '973', pattern: /^(?:3(?:[0-79]\d|8[0-57-9])\d|6(?:3(?:00|33|6[16])|441|6(?:3[03-9]|[69]\d|7[0-689])))\d{4}$/ },
  OM: { code: '968', pattern: /^(?:(?:7[124-9]|9[1-9])\d{6}|90[1-9]\d{5}|1505\d{4})$/ },
};

/** "٠٧٩ ٠٠٠ ٠٠٠٠" -> "+962790000000". Returns null when the format is wrong. */
function readMobile(text, country = 'JO') {
  const rule = MOBILE[country];
  if (!rule) throw new Error(`No mobile rule for "${country}". Add it to MOBILE.`);
  let n = latinDigits(String(text ?? '').normalize('NFKC'))
    .replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '')
    .replace(/[\s().\-–/]/g, '');
  if (!/^\+?\d+$/.test(n)) return null;
  const international = /^(?:\+|00)/.test(n);
  n = n.replace(/^\+/, '').replace(/^00/, '');
  const local = (v) => v.replace(/^0/, '');
  const tries = [];
  // A local number can begin with the same digits as the country code (Kuwait: 965xxxxx),
  // so a number written without + or 00 is tried as it stands first.
  if (!international) tries.push(local(n));
  if (n.startsWith(rule.code)) tries.push(local(n.slice(rule.code.length)));
  const hit = tries.find((v) => rule.pattern.test(v));
  return hit ? `+${rule.code}${hit}` : null;
}

/* ---------- 5. Days of the week ---------- */

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']; // the order of JavaScript's getDay()
const DAY_WORDS = {
  احد: 0, اثنين: 1, اتنين: 1, تنين: 1, ثلاثا: 2, تلاتا: 2, اربعا: 3, خميس: 4, جمعه: 5, سبت: 6,
};
const EXCEPT = /\s(?:ما عدا|ماعدا|عدا|الا|باستثنا|ما خلا)\s/;
const UNTIL = new Set(['ل', 'لل', 'الي', 'لحد', 'لغايه', 'حتي', 'لعند', 'to', '-']);
// Words that can stand around the days without changing them: hours and politeness.
const AROUND_DAYS = phrases([
  'من', 'يوم', 'ايام', 'الايام', 'كل', 'الاسبوع', 'اسبوع', 'الساعة', 'ساعة', 'ساعات', 'صباحا', 'الصبح', 'الصباح', 'ص',
  'مساء', 'المسا', 'المساء', 'م', 'الظهر', 'ظهرا', 'العصر', 'عصرا', 'المغرب', 'العشاء', 'بالليل', 'الليل', 'ليلا',
  'دوامنا', 'الدوام', 'دوام', 'فاتحين', 'مفتوح', 'مفتوحين', 'بنفتح', 'نفتح', 'المحل', 'احنا', 'نحن',
]);
const EVERY_DAY = phrases(['كل يوم', 'كل الايام', 'كل ايام الاسبوع', 'طول الاسبوع', 'طوال الاسبوع', 'يوميا', 'every day', 'daily']);

/** One word -> { day, until } or null. "للخميس" is "until Thursday". */
function dayWord(word, before) {
  const m = word.match(/^و?(لل|ل|بال|ب|ال)?(.+)$/);
  const day = m && own(DAY_WORDS, m[2]);
  if (day === null || day === undefined) return null;
  // Without "ال", "احد" is also "anyone" and "اثنين" is also "two": it needs "كل" or "يوم" before it.
  if (!/^(?:لل|بال|ال)$/.test(m[1] || '') && !/^و?(?:كل|يوم)$/.test(before || '')) return null;
  return { day, until: m[1] === 'لل' };
}

/** The days named in one part of the reply. null when a word is not understood. */
function daysIn(part) {
  let text = ` ${part} `;
  const found = new Set();
  for (const p of [...EVERY_DAY].sort((a, b) => b.length - a.length)) {
    text = text.replace(new RegExp(` ${p}(?= (\\S*))`, 'g'), (all, next) => {
      if (!next.startsWith('و') && dayWord(next, 'يوم')) return all; // "كل يوم جمعة" is every Friday, not every day
      DAYS.forEach((_, i) => found.add(i));
      return '';
    });
  }
  const words = text.trim().split(' ').filter(Boolean);
  let last = null; // the day just read, while a range can still follow it
  let range = false;
  let every = false;
  let from = false; // "from Thursday" needs an end
  for (let i = 0; i < words.length; i++) {
    const again = every && last !== null && words[i].startsWith('و'); // "كل سبت وخميس"
    // "كل واحد" is "each one", "كل سبت واحد" is "every Saturday and Sunday"
    const hit = words[i] === 'واحد' && !again ? null : dayWord(words[i], again ? 'كل' : words[i - 1]);
    if (/^و?كل$/.test(words[i])) every = true;
    if (hit) {
      if (last !== null && (range || hit.until)) {
        from = false;
        for (let d = last; d !== hit.day; d = (d + 1) % 7) found.add(d);
      } else if (range || hit.until) {
        return null; // "until Thursday", and no first day
      } else if (/^و?من$/.test(words[words[i - 1] === 'يوم' ? i - 2 : i - 1] || '')) {
        from = true;
      }
      found.add(hit.day);
      last = hit.day;
      range = false;
    } else if (UNTIL.has(words[i])) {
      if (i === words.length - 1) return null;
      range = dayWord(words[i + 1] || '', words[i]) !== null || words[i + 1] === 'يوم';
    } else if (words[i] === 'يوم') {
      continue; // "من يوم السبت ليوم الخميس"
    } else if (words[i] === 'ليوم') {
      range = true;
    } else if (/^[ول]?\d+$/.test(words[i]) || AROUND_DAYS.has(words[i]) || AROUND_DAYS.has(words[i].replace(/^و/, '')) || own(UNITS, words[i].replace(/^(?:و?ال|لل|ل)/, '')) !== null
      || own(ORDINALS, words[i].replace(/^(?:و|ب|لل|ل(?!ل))?(?:ال)?/, 'ال')) !== null) {
      last = null;
    } else {
      return null;
    }
  }
  return range || from ? null : found;
}

/**
 * "كل يوم ما عدا الجمعة" -> ['sun', 'mon', 'tue', 'wed', 'thu', 'sat']
 * For the answer to "which days are you open?". Returns null when a part of the
 * reply is not understood ("الجمعة عطلة", "باقي الايام"): ask again.
 */
function readDays(text) {
  if (/[?؟]/.test(String(text ?? ''))) return null;
  const reply = stripPolite(normalizeArabic(String(text ?? '').replace(/(\d|[٠-٩]|\p{L})\s*[-–—]\s*/gu, '$1 ل ').replace(/[:٫]\s*(?=\d|[٠-٩])/g, '')))
    .replace(/(^|\s)و\s+(?=\S)/g, '$1و')
    .replace(/(^|\s)لـ?\s+(?=ال)/g, '$1ل ');
  const parts = ` ${reply} `.split(EXCEPT);
  if (!reply || parts.length > 2) return null;
  const open = daysIn(parts[0].trim());
  if (!open || !open.size) return null;
  if (parts.length === 2) {
    const closed = daysIn(parts[1].trim());
    if (!closed || !closed.size) return null;
    closed.forEach((d) => open.delete(d));
    if (!open.size) return null;
  }
  return DAYS.filter((_, i) => open.has(i));
}

/* ---------- 6. Opening hours ---------- */

// Hour words, without "ال". "ست" (also "lady") and "تمن" (also "price") stay out.
const HOUR_WORDS = {
  واحده: 1, وحده: 1, اولي: 1, تنتين: 2, ثنتين: 2, اتنين: 2, اثنين: 2, تانيه: 2, ثانيه: 2,
  تلاته: 3, ثلاثه: 3, تالته: 3, ثالثه: 3, اربعه: 4, رابعه: 4, خمسه: 5, خامسه: 5, سته: 6, سادسه: 6,
  سبعه: 7, سابعه: 7, تمانيه: 8, تمنيه: 8, ثمانيه: 8, تامنه: 8, ثامنه: 8, تسعه: 9, تاسعه: 9,
  عشره: 10, عاشره: 10, احدعش: 11, حداعش: 11, طنعش: 12, اطنعش: 12, اتنعش: 12,
};
const PART_WORDS = {
  morning: phrases(['ص', 'صباحا', 'الصبح', 'صبح', 'الصباح', 'am']),
  noon: phrases(['الظهر', 'ظهرا', 'الضهر']),
  afternoon: phrases(['العصر', 'عصرا']),
  sunset: phrases(['المغرب']),
  evening: phrases(['م', 'مساء', 'مساءا', 'المساء', 'المسا', 'pm']),
  night: phrases(['بالليل', 'الليل', 'ليلا', 'باليل']),
};
// Which hours each part of the day can hold, and what they are on a 24-hour clock.
// "12 مساء" is noon on a digital clock and midnight for many people: not listed, so it is not clear.
const add12 = (hours) => Object.fromEntries(hours.map((h) => [h, h + 12]));
const PART_HOURS = {
  morning: { 12: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9, 10: 10, 11: 11 },
  noon: { 11: 11, 12: 12, ...add12([1, 2, 3]) },
  afternoon: add12([3, 4, 5]),
  sunset: add12([5, 6, 7]),
  evening: add12([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]),
  night: { 12: 0, 1: 1, 2: 2, 3: 3, ...add12([7, 8, 9, 10, 11]) },
};
const MINUTE_WORDS = { ونص: 30, ونصف: 30, والنصف: 30, وربع: 15, والربع: 15, وتلت: 20, وثلث: 20, والثلث: 20 };
const MINUS_WORDS = { ربع: -15, الربع: -15, تلت: -20, ثلث: -20, الثلث: -20 };
const CLOSING = phrases(['بنسكر', 'نسكر', 'منسكر', 'بنغلق', 'نغلق', 'التسكير', 'الاغلاق']);
const OPENING = phrases(['بنفتح', 'نفتح', 'منفتح', 'الفتح']);

/** The words of one time, starting at words[i]: { minutes or half-known hour, next } or null. */
function timeAt(words, i) {
  const m = words[i].match(/^و?(لل|ل|ب|ع)?(\d{1,2})(?:h(\d{2}))?$/);
  let hour;
  let minute = 0;
  let until = false;
  if (m) {
    hour = Number(m[2]);
    minute = Number(m[3] || 0);
    until = m[1] === 'ل' || m[1] === 'لل';
  } else {
    const w = words[i].match(/^(لل|ل(?!ل)|ال)?(.+)$/);
    hour = own(HOUR_WORDS, w[2]);
    if (hour === null) return null;
    until = w[1] === 'لل' || w[1] === 'ل';
    // "واحدة" and "اثنين" are also "one" and "Monday": an hour needs "ال", "until" or "the hour" next to it.
    const before = words[i - 1] || '';
    if (!w[1] && !UNTIL.has(before) && !/^(?:و?من|و?الساعه|ساعه|للساعه|عال?ساعه)$/.test(before) && !OPENING.has(before) && !CLOSING.has(before.replace(/^و/, ''))) return null;
  }
  if (hour > 24 || minute > 59) return null;
  let next = i + 1;
  if (!(m && m[3])) {
    const plus = own(MINUTE_WORDS, words[next] || '');
    const minus = words[next] === 'الا' ? own(MINUS_WORDS, words[next + 1] || '') : null;
    if (plus !== null) { minute = plus; next += 1; } else if (minus !== null) { minute = minus; next += 2; }
  }
  const part = Object.keys(PART_WORDS).find((k) => PART_WORDS[k].has(words[next]));
  return { hour, minute, part: part || null, until, written: !!(m && m[3]), next: part ? next + 1 : next };
}

/** One time on a 24-hour clock, in minutes, or null when morning or evening is not said. */
function clockOf(time, clock24) {
  let hour;
  if (time.part && time.hour < 13) hour = own(PART_HOURS[time.part], time.hour);
  else if (time.part && !/^(?:evening|night)$/.test(time.part)) hour = null; // "14 in the morning"
  else hour = clock24 || time.hour > 12 || time.hour === 0 ? time.hour : null;
  if (hour === null) return null;
  const minutes = hour * 60 + time.minute;
  return minutes < 0 ? minutes + 1440 : minutes;
}

const asClock = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/**
 * "من ٩ ونص الصبح ل ٧ المسا" -> { open: '09:30', close: '19:00' }
 * For the answer to "what are your opening hours?". A close that is smaller than
 * the open is after midnight. Returns null when morning or evening is not said
 * ("من ٩ ل ٧"), when there are two shifts, or when a word is not understood: ask again.
 */
function readHours(text) {
  if (/[?؟]/.test(String(text ?? ''))) return null;
  const reply = stripPolite(normalizeArabic(latinDigits(String(text ?? '').normalize('NFKC'))
    .replace(/24\s*\/\s*7/g, ' 24 ساعة ')
    .replace(/(\d{1,2})\s*[:.٫]\s*(\d{2})(?!\d)/g, '$1h$2')
    .replace(/\s*[-–—]\s*/g, ' ل ')
    .replace(/(\d)(?=\p{Script=Arabic}|[ap]m\b)/giu, '$1 ')))
    .replace(/(^|\s)و\s+(?=\S)/g, '$1و')
    .replace(/(^|\s)لل?\s+(?=\S)/g, '$1ل ')
    .replace(/(^|\s)(?:ما عدا|ماعدا|باستثنا|ما خلا)(?=\s)/g, '$1عدا');
  if (!reply) return null;
  const allDay = / (?:24 ساعه|علي مدار الساعه) /;
  const always = allDay.test(` ${reply} `);
  const words = ` ${reply} `.replace(allDay, ' ').trim().split(/\s+/).filter(Boolean);

  const times = [];
  let until = false; // "until", with its time still to come
  for (let i = 0; i < words.length;) {
    const w = words[i];
    const bare = w.replace(/^و/, '');
    const next = words[i + 1] || '';
    const day = dayWord(w, words[i - 1]) || (/^و/.test(w) && dayWord(w, 'يوم')) || (words[i - 1] === 'عدا' && dayWord(w, 'يوم'));
    const time = day && !/^(?:الساعه|ساعه)$/.test(words[i - 1] || '') ? null : timeAt(words, i);
    if (time) {
      if (times.length !== (until || time.until ? 1 : 0)) return null; // two shifts, or an end with no start
      times.push(time);
      until = false;
      i = time.next;
    } else if (day) {
      until = false;
      i++;
    } else if (UNTIL.has(w) || w === 'للساعه') {
      if (!next) return null;
      until = true;
      i++;
    } else if (CLOSING.has(bare)) {
      until = true;
      i++;
    } else if (w === 'عدا' || w === 'الا') {
      if (next !== 'يوم' && !dayWord(next, 'يوم')) return null;
      i++;
    } else if (w === 'ليوم' || OPENING.has(bare) || AROUND_DAYS.has(w) || AROUND_DAYS.has(bare)) {
      if (Object.values(PART_WORDS).some((set) => set.has(w))) return null; // "in the morning", with no hour
      i++;
    } else {
      return null;
    }
  }
  if (until) return null;
  if (always) return times.length ? null : { open: '00:00', close: '24:00' };
  if (times.length !== 2) return null;
  const clock24 = times.some((t) => !t.part && (t.hour > 12 || t.hour === 0));
  // "من 13 ل 5": the 5 is probably 17:00, but it is not said. "22:00 - 02:00" is clear.
  if (clock24 && !times[1].part && !times[1].written && times[1].hour < 13) return null;
  const [open, close] = times.map((t) => clockOf(t, clock24));
  if (open === null || close === null || open === close || open >= 1440 || close > 1440) return null;
  return { open: asClock(open), close: asClock(close) };
}

/* ---------- n8n: change these three lines, then connect the node ---------- */

const TEXT_FIELD = 'message';                        // the field with the customer's reply
const MENU = ['First option', 'Second option'];      // the numbered menu you sent, in order
const COUNTRY = 'JO';                                // JO, SA, AE, EG, KW, QA, BH or OM

return $input.all().map((item) => {
  const text = item.json[TEXT_FIELD];
  const choice = readChoices(text, MENU);
  return {
    json: {
      ...item.json,
      answer: readAnswer(text),                      // yes | no | stop | unclear
      number: readNumber(text),
      picks: choice.picks.map((p) => p.label),
      not_on_menu: choice.rejected,
      mobile: readMobile(text, COUNTRY),
      days: readDays(text),                          // ['sun', 'mon', ...] or null
      hours: readHours(text),                        // { open: '09:00', close: '19:00' } or null
    },
  };
});
