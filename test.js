const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  latinDigits, normalizeArabic, readAnswer, readNumber, readNumbers, readChoices, readMobile, readDays, readHours,
} = require('./arabic-chat-replies.js');

test('one spelling for every reply', () => {
  assert.equal(normalizeArabic('نَعَم'), 'نعم');
  assert.equal(normalizeArabic('أيـــوه!!'), 'ايوه');
  assert.equal(normalizeArabic('ايوااااا'), 'ايوا');
  assert.equal(normalizeArabic('  موافقة ،  '), 'موافقه');
  assert.equal(normalizeArabic('\u200fتمام\u200e'), 'تمام');
  assert.equal(latinDigits('١٢٣ و ۴۵۶'), '123 و 456');
  assert.equal(normalizeArabic(null), '');
  assert.equal(normalizeArabic('111222'), '111222'); // digits are never shortened
});

const cases = {
  yes: ['نعم', 'نَعَم', 'اه', 'آه', 'أه', 'اي', 'ايوه', 'أيوا', 'ايوااا', 'تمام', 'تمااااام', 'تمام.', 'ماشي', 'موافق',
    'موافقة', 'أكيد', 'اه اه', 'نعم من فضلك', 'تمام شكرا', 'موافق، يعطيك العافية', 'OK', 'Ok!', 'yes please', '👍', '👍🏽', '✅', 'تماام', 'اهه', 'لو سمحتوا موافق', 'نعم اوافق', 'اه تمام موافق', 'موافق 👍', 'اه والله',
    // a "no" word inside a yes
    'لا مشكلة', 'ما في مشكلة', 'مفيش مشكلة', 'لا مانع', 'ما عندي مانع', 'ليش لا؟', 'بدون مشكلة', 'No problem'],
  no: ['لا', 'لأ', 'لا لا', 'لااااا', 'لا شكرا', 'لا شكراً', 'مش موافق', 'مو موافق', 'غير موافق', 'ما بدي', 'لا، ما بدي', 'مش هلأ', 'مش مهتم', 'لاا', 'لا والله', 'لا 👎', 'ما بدي اشي', 'بديش', 'طبعا لا', 'No thanks', '👎'],
  stop: ['وقف', 'إيقاف', 'الغاء', 'إلغاء الاشتراك', 'لا تبعثولي', 'لا ترسلوا', 'احذفوا رقمي', 'لو سمحت الغاء الاشتراك', 'STOP', 'unsubscribe',
    'خلص لا تبعثولي اي شي', 'بدي الغاء الاشتراك', 'كيف الغي الاشتراك؟', "please don't message me again"],
  unclear: ['', '   ', 'ممكن', 'يمكن', 'ان شاء الله', 'طيب', 'خلص', 'مين معي؟', 'قديش السعر؟', 'كم', '?', '🙂',
    // with a question mark these are questions
    'نعم؟', 'اه؟', 'اي؟', 'تمام؟', 'لا؟', 'ok?',
    // a condition is not consent
    'موافق بس بدي اعرف السعر', 'نعم بس مش هلأ', 'اه ولا لا؟', 'تمام بفكر', 'اه لا', 'شكرا', 'يلا', 'تم', 'لا تمام', 'والله', 'ليش لا ترسلوا العرض؟', 'constructor'],
};
for (const [expected, replies] of Object.entries(cases)) {
  test(`readAnswer: ${expected} (${replies.length} replies)`, () => {
    for (const r of replies) assert.equal(readAnswer(r), expected, `"${r}"`);
  });
}

test('numbers, in digits and in words', () => {
  const one = {
    '٣': 3, '3': 3, '3️⃣': 3, 'رقم ٣': 3, 'الخيار التاني': 2, 'الثالثة': 3, 'تلاتة': 3, 'ثلاثة': 3, 'خمسة وعشرين': 25,
    'خمسة و عشرين': 25, 'اتنعش': 12, 'عشرين': 20, 'واحد واحد': 1, 'بدي وحدة': 1, 'صفر': 0, '١٢': 12, '1 او 2': null, 'مرحبا': null, '': null,
    'تاني واحد': 2, 'اول خيار': 1, 'تاني': null, 'اول مرة بطلب': null, 'شو تمن الجاكيت': null, 'الساعة 7:30': null, '0790000000': null,
    'ولا واحد': null, 'اي واحد': null, 'مش 3': null, 'اتنين بس': 2, 'واحد وعشرين': 21,
    'واحد كبير وواحد صغير': null, '2.5': null, '٣٫٥': null, 'بدي تلات قطع': 3,
  };
  for (const [reply, n] of Object.entries(one)) assert.equal(readNumber(reply), n, `"${reply}"`);
  assert.deepEqual(readNumbers('١ و ٣ و٥'), [1, 3, 5]);
  assert.deepEqual(readNumbers('1,3،5'), [1, 3, 5]);
  assert.deepEqual(readNumbers('واحد وتلاتة'), [1, 3]);
  assert.deepEqual(readNumbers('واحد و تلاتة'), [1, 3]);
  assert.deepEqual(readNumbers('constructor toString'), []);
});

test('menus', () => {
  const menu = ['مطاعم', 'ملابس', 'إلكترونيات', 'ألعاب أطفال'];
  const names = (r) => readChoices(r, menu).picks.map((p) => p.label);
  assert.deepEqual(names('٢'), ['ملابس']);
  assert.deepEqual(names('١ و٣'), ['مطاعم', 'إلكترونيات']);
  assert.deepEqual(names('1-4'), ['مطاعم', 'ألعاب أطفال']);
  assert.deepEqual(names('الكترونيات'), ['إلكترونيات']);
  assert.deepEqual(names('بدي العاب اطفال لو سمحت'), ['ألعاب أطفال']);
  assert.deepEqual(names('الأول والثاني'), ['مطاعم', 'ملابس']);
  assert.deepEqual(names('مطاعم وملابس'), ['مطاعم', 'ملابس']);
  assert.deepEqual(names('الكل'), menu);
  assert.deepEqual(names('كلهم لو سمحت'), menu);
  // the option they do NOT want is never picked
  assert.deepEqual(names('ما بدي مطاعم'), []);
  assert.deepEqual(names('كلهم الا 3'), []);
  assert.deepEqual(names('ولا واحد'), []);
  assert.deepEqual(names('1.3'), []);
  assert.deepEqual(names('اي وحدة'), []);
  assert.deepEqual(names('أول واحد والتالت'), ['مطاعم', 'إلكترونيات']);
  assert.deepEqual(readChoices('9', menu), { picks: [], rejected: [9] });
  assert.deepEqual(readChoices('2 و 7', menu), { picks: [{ number: 2, label: 'ملابس' }], rejected: [7] });
  assert.deepEqual(readChoices('شو عندكم؟', menu), { picks: [], rejected: [] });
});

test('mobile numbers', () => {
  const ok = {
    '0790000000': '+962790000000', '٠٧٩ ٠٠٠ ٠٠٠٠': '+962790000000', '079-000-0000': '+962790000000', '+962 7 9000 0000': '+962790000000',
    '00962790000000': '+962790000000', '962790000000': '+962790000000', '+9620790000000': '+962790000000', '790000000': '+962790000000',
    '0780000000': '+962780000000', '0770000000': '+962770000000',
    '0722000000': '+962722000000', // the prefix added in November 2026
  };
  for (const [raw, e164] of Object.entries(ok)) assert.equal(readMobile(raw), e164, raw);
  for (const bad of ['', 'abc', '079000000', '07900000000', '0712000000', '0723000000', '065000000', '0790000000 احمد', '12345']) {
    assert.equal(readMobile(bad), null, bad);
  }
  assert.equal(readMobile('0500000000', 'SA'), '+966500000000');
  assert.equal(readMobile('٠٥٠٠٠٠٠٠٠٠', 'AE'), '+971500000000');
  assert.equal(readMobile('01000000000', 'EG'), '+201000000000');
  assert.equal(readMobile('+20 100 000 0000', 'EG'), '+201000000000');
  // Kuwait: eight digits, no leading zero. 41 is a mobile range that many forms reject.
  assert.equal(readMobile('50000000', 'KW'), '+96550000000');
  assert.equal(readMobile('٦٠٠٠ ٠٠٠٠', 'KW'), '+96560000000');
  assert.equal(readMobile('41000000', 'KW'), '+96541000000');
  assert.equal(readMobile('+965 9000 0000', 'KW'), '+96590000000');
  assert.equal(readMobile('96500000', 'KW'), '+96596500000'); // a local number that starts like the country code
  assert.equal(readMobile('96596500000', 'KW'), '+96596500000');
  for (const bad of ['20000000', '42000000', '5000000', '500000000', '+96520000000']) assert.equal(readMobile(bad, 'KW'), null, bad);
  // Qatar: eight digits that start with 3, 5, 6 or 7. Landlines start with 4.
  assert.equal(readMobile('33123456', 'QA'), '+97433123456');
  assert.equal(readMobile('٥٥١٢ ٣٤٥٦', 'QA'), '+97455123456');
  assert.equal(readMobile('+974 6612 3456', 'QA'), '+97466123456');
  assert.equal(readMobile('0097477123456', 'QA'), '+97477123456');
  for (const bad of ['44123456', '23123456', '3312345', '331234567', '+97444123456']) assert.equal(readMobile(bad, 'QA'), null, bad);
  // Bahrain: 3xxx xxxx, and only parts of the 6 block. 666x is mobile, 660x is a landline.
  assert.equal(readMobile('36001234', 'BH'), '+97336001234');
  assert.equal(readMobile('٣٩١٢ ٣٤٥٦', 'BH'), '+97339123456');
  assert.equal(readMobile('+973 6661 2345', 'BH'), '+97366612345');
  for (const bad of ['17123456', '66012345', '38612345', '3600123', '360012345']) assert.equal(readMobile(bad, 'BH'), null, bad);
  // Oman: 7x and 9x. A local number can start with 968, like the country code.
  assert.equal(readMobile('92123456', 'OM'), '+96892123456');
  assert.equal(readMobile('٧٢١٢ ٣٤٥٦', 'OM'), '+96872123456');
  assert.equal(readMobile('+968 9012 3456', 'OM'), '+96890123456');
  assert.equal(readMobile('96812345', 'OM'), '+96896812345');
  assert.equal(readMobile('96892123456', 'OM'), '+96892123456');
  for (const bad of ['24123456', '73123456', '90012345', '9212345', '921234567']) assert.equal(readMobile(bad, 'OM'), null, bad);
  assert.throws(() => readMobile('0790000000', 'XX'));
});

test('days of the week', () => {
  const is = (text, days) => assert.deepEqual(readDays(text), days && (days === 'all' ? 'sun mon tue wed thu fri sat' : days).split(' '), text);
  is('كل يوم ما عدا الجمعة', 'sun mon tue wed thu sat');
  is('كل يوم إلا الجمعة والسبت', 'sun mon tue wed thu');
  is('من السبت للخميس', 'sun mon tue wed thu sat');
  is('من السبت إلى الخميس من ٩ الصبح لـ ٧ المسا', 'sun mon tue wed thu sat');
  is('من ٩ ل ٧ من الأحد للخميس', 'sun mon tue wed thu');
  is('من يوم الأحد ليوم الأربعاء', 'sun mon tue wed');
  is('السبت - الأربعاء', 'sun mon tue wed sat');
  is('السبت والاثنين و الأربعاء', 'mon wed sat');
  is('من السبت للخميس ما عدا الثلاثاء', 'sun mon wed thu sat');
  is('يوميا من التاسعة صباحا حتى السابعة مساء', 'all');
  is('كل يوم', 'all');
  is('كل يوم جمعة', 'fri');
  is('كل سبت وخميس', 'thu sat');
  is('كل يوم والخميس من ٢', 'all');
  is('من السبت للاثنين ومن الأربعاء للخميس', 'sun mon wed thu sat');
  is('كل يوم من التاسعة حتى الخامسة', 'all');
  is('الجمعة لو سمحت', 'fri');
  is('السبت من 9 ل 5 والاثنين من 10 ل 6', 'mon sat');
  is('من 9:30 ل 7 كل يوم ما عدا الجمعة', 'sun mon tue wed thu sat');
  // Not clear, so ask again.
  for (const text of ['الجمعة عطلة', 'مش الجمعة', 'ما عدا الجمعة', 'للخميس', 'باقي الايام', 'من الخميس', 'السبت لحد', 'كل واحد', 'واحد', 'اثنين', 'ما في حدا احد',
    'من ٩ ل ٧', 'كل يوم؟', 'كل يوم الا', 'الجمعة مسكرين', 'تمام', '', null]) is(text, null);
});

test('opening hours', () => {
  const is = (text, hours) => assert.deepEqual(readHours(text), hours && { open: hours.split(' ')[0], close: hours.split(' ')[1] }, String(text));
  is('من ٩ الصبح ل ٧ المسا', '09:00 19:00');
  is('من ٩ ونص الصبح لـ ٧ المسا', '09:30 19:00');
  is('9ص-5م', '09:00 17:00');
  is('9am - 5pm', '09:00 17:00');
  is('من ١٠:٣٠ صباحاً حتى ١٠ مساءً', '10:30 22:00');
  is('من التاسعة صباحا حتى السابعة مساء', '09:00 19:00');
  is('من الساعة تسعة الصبح للساعة خمسة العصر', '09:00 17:00');
  is('من ٨ الا ربع الصبح ل ٣ العصر', '07:45 15:00');
  is('من ١٢ الظهر ل ١٢ بالليل', '12:00 00:00');
  is('من ٤ العصر ل ٢ بالليل', '16:00 02:00');
  is('من وحدة الظهر ل ٩ بالليل', '13:00 21:00');
  is('بنفتح ٩ الصبح وبنسكر ٨ المسا', '09:00 20:00');
  is('09:00 - 22:00', '09:00 22:00');
  is('من 10 ل 22', '10:00 22:00');
  is('22:00 - 02:00', '22:00 02:00');
  is('من ٩ صباحا ل ٦ مساءا', '09:00 18:00');
  is('مفتوح ٢٤ ساعة', '00:00 24:00');
  is('24/7', '00:00 24:00');
  is('مفتوحين على مدار الساعة', '00:00 24:00');
  // Days in the same message are stepped over.
  is('من السبت للخميس من ٩ الصبح ل ٧ المسا', '09:00 19:00');
  is('كل يوم ما عدا الجمعة من 10 الصبح ل 10 المسا', '10:00 22:00');
  is('من ٩ ص ل ٥ م من الأحد للخميس', '09:00 17:00');
  is('الاحد والاثنين من 9 الصبح ل 5 المسا', '09:00 17:00');
  // Not clear, so ask again.
  for (const text of ['من ٩ ل ٧', 'من ٩ الصبح ل ٧', 'من ٩ ل ٧ المسا', '09:00 - 05:00', 'من 13 ل 5', 'من ٩ الصبح', 'لحد ٧ المسا', 'من ١٢ الظهر ل ١٢ مساء',
    'من ٩ الصبح ل ١ الظهر ومن ٤ العصر ل ٩ المسا', 'السبت من 9 ص ل 5 م والاثنين من 10 ص ل 6 م', 'من ٩ الصبح ل ٧ المسا؟', 'خلال ٢٤ ساعة',
    'حوالي ٩ الصبح ل ٧ المسا', 'من الصبح للمسا', 'كل يوم', 'من ٢٥ ص ل ٥ م', 'من 9:75 ص ل 5 م', 'مش من ٩ الصبح ل ٧ المسا', 'من ٩ الصبح ل ٩ الصبح', '9', 'تمام', '', null]) is(text, null);
});

test('the n8n version is the same code and returns the right fields', () => {
  const lib = fs.readFileSync(path.join(__dirname, 'arabic-chat-replies.js'), 'utf8');
  const node = fs.readFileSync(path.join(__dirname, 'n8n-code-node.js'), 'utf8');
  const shared = lib.slice(0, lib.indexOf("if (typeof module"));
  assert.ok(node.startsWith(shared), 'run: node build.js');
  const run = new Function('$input', node);
  const items = ['تمام', '٢', '٠٧٩٠٠٠٠٠٠٠', 'لا مشكلة'].map((message) => ({ json: { message, from: 'x' } }));
  const out = run({ all: () => items }).map((i) => i.json);
  assert.deepEqual(out.map((j) => j.answer), ['yes', 'unclear', 'unclear', 'yes']);
  assert.deepEqual(out.map((j) => j.number), [null, 2, null, null]);
  assert.deepEqual(out.map((j) => j.mobile), [null, null, '+962790000000', null]);
  assert.deepEqual(out[1].picks, ['Second option']);
  assert.deepEqual(out.map((j) => j.days), [null, null, null, null]);
  assert.deepEqual(out.map((j) => j.hours), [null, null, null, null]);
  assert.equal(out[0].from, 'x'); // the original fields stay
});
