# Arabic Chat Replies

`Open source` · `No dependencies` · `Ready for the n8n Code node`

Understand the short replies people really send to a chatbot in Arabic: yes, no, stop, a number from a menu, a mobile number, or the days and hours a shop is open.

![Six Arabic replies and what the library reads in each one](preview.svg)

> **بالعربي:** ملف واحد يفهم ردود الزبائن القصيرة في بوتات المحادثة: نعم، لا، إيقاف، رقم من قائمة، رقم موبايل، أو أيام الدوام وساعاته. يقرأ الأرقام العربية والكلمات المحكية، وإذا كان الرد غير واضح يقول إنه غير واضح ولا يخمّن.

## The problem

A bot asks "Do you want our offers?" and checks whether the reply contains "yes" or "no". In Arabic that goes wrong quickly:

- `لا مشكلة` contains "no" and means **yes** ("no problem").
- `نعم؟` is "yes" with a question mark, and means **"pardon?"**.
- `موافق بس بدي اعرف السعر` starts with "I agree" and goes on with "but I want to know the price". That is not consent yet.
- `٣`, `تلاتة` and `3` are the same choice.

If the question was about marketing messages, a wrong "yes" is a real problem. So this file has one rule above the others: **when a reply is not clear, it says so, and your bot asks again.**

## What it reads

| The customer writes | In English | Result |
|---|---|---|
| `تماااام 👍` | okaaay 👍 | `yes` |
| `لا مشكلة` | no problem | `yes` |
| `لا والله` | no, really | `no` |
| `خلص لا تبعثولي اي شي` | enough, don't send me anything | `stop` |
| `ان شاء الله` | God willing | `unclear` |
| `١ و ٣` | 1 and 3 | options 1 and 3 |
| `خمسة و عشرين` | twenty-five | `25` |
| `كلهم الا 3` | all except 3 | nothing picked, ask again |
| `٠٧٩ ٠٠٠ ٠٠٠٠` | a Jordanian mobile number | `+962790000000` |
| `كل يوم ما عدا الجمعة` | every day except Friday | Saturday to Thursday |
| `من ٩ ونص الصبح ل ٧ المسا` | from 9:30 in the morning to 7 in the evening | 09:30 to 19:00 |
| `من ٩ ل ٧` | from 9 to 7 | not clear, ask again |

## Use it in n8n

1. Add a **Code** node (JavaScript, *Run Once for All Items*) and paste the whole of [`n8n-code-node.js`](n8n-code-node.js).
2. Change the three lines at the bottom: the field that holds the message, your menu, and the country.
3. Put a **Switch** node after it on `answer`. Send `unclear` back to the question.

Every item keeps its own fields and gets `answer`, `number`, `picks`, `not_on_menu`, `mobile`, `days` and `hours`.

## Use it in Node.js

```js
const { readAnswer, readNumber, readChoices, readMobile, readDays, readHours } = require('./arabic-chat-replies.js');

readAnswer('لا مشكلة');                       // 'yes'
readNumber('خمسة وعشرين');                    // 25
readChoices('١ و ٣', ['Food', 'Clothes', 'Toys']);
// { picks: [{ number: 1, label: 'Food' }, { number: 3, label: 'Toys' }], rejected: [] }
readMobile('0722000000');                      // '+962722000000'
readMobile('٣٣١٢ ٣٤٥٦', 'QA');                 // '+97433123456'
readDays('من الأحد للخميس');                   // ['sun', 'mon', 'tue', 'wed', 'thu']
readHours('من ٩ الصبح ل ٧ المسا');              // { open: '09:00', close: '19:00' }
```

## A new prefix in Jordan

Jordanian mobile numbers started with 077, 078 or 079 for years. In November 2026 Zain added [a new range that starts with 0722](https://en.wikipedia.org/wiki/Telephone_numbers_in_Jordan). A form that only accepts the three old prefixes now turns those customers away. This file accepts the new range. It also has rules for Saudi Arabia, the UAE, Egypt, Kuwait, Qatar, Bahrain and Oman, and adding a country is one line.

Kuwait has the same kind of trap. Most forms accept eight digits that start with 5, 6 or 9. The [national numbering plan](https://citra.gov.kw/sites/en/LegalReferences/Kuwait_Number_Plan.pdf) also lists the range that starts with 41 as valid, and this file accepts it. A Kuwaiti number can even begin with 965, the same digits as the country code, so `96500000` is read as a local number and not cut in half.

Qatar, Bahrain and Oman use eight digits with no leading zero, and two of them have a trap too. In Bahrain the block that starts with 66 is shared: `6661 2345` is a mobile and `6601 2345` is a landline, so "starts with 3 or 6" is not a rule. In Oman a mobile can begin with 968, the same digits as the country code, so `96812345` is read as a local number. These three rules follow the mobile ranges in the metadata of [Google's libphonenumber](https://github.com/google/libphonenumber) (version 9.0.46, December 2026).

## Which days are you open?

People answer this in their own way: `من السبت للخميس` (Saturday to Thursday), `كل يوم ما عدا الجمعة` (every day except Friday), `كل سبت وخميس` (every Saturday and Thursday). `readDays` turns each one into a list of days, and it steps over the hours when they come in the same message.

It exists because of a test chat with our own WhatsApp bot. The bot asked for the opening days and hours. The first message had the hours, and `كل يوم ما عدا الجمعة` came a moment later as a second message. The bot had already moved on to the next question and dropped it. So if you use this, **let the answer to your last question grow for one more message** before you close it.

When a part is not clear, such as `الجمعة عطلة` (Friday is off) or `باقي الايام` (the other days), the result is `null` and your bot asks again.

## And from what time to what time?

`readHours` reads one opening time and one closing time, and gives them back on a 24-hour clock. It knows how the time of day is said: `٣ العصر` is 15:00, `٩ بالليل` is 21:00 and `٢ بالليل` is 02:00. It also reads `٩ ونص` (half past nine), `٨ الا ربع` (a quarter to eight) and `مفتوح ٢٤ ساعة` (open 24 hours).

It does not fill in what the customer left out. `من ٩ ل ٧` never says morning or evening, so the result is `null`, and a short question settles it. `١٢ مساء` is also `null`: some people mean noon and others mean midnight. Two shifts in one reply, such as a break in the middle of the day, are `null` too.

When the close is smaller than the open, such as 16:00 to 02:00, the shop closes after midnight.

## What it leaves out on purpose

- `طيب`, `خلص`, `ممكن` and `يلا` change meaning with the tone, so they are `unclear`.
- `ست` is "six" and also "lady". `تمن` is "eight" and also "price". Neither is read as a number.
- `stop` means the person wants this to end. Whether that is a subscription or an order depends on what you asked.

## Limits

- Levantine first, with common Egyptian, Gulf and standard Arabic replies. No Maghrebi dialects, and no Arabic written in Latin letters.
- Number words go up to 99. Dual nouns such as `حبتين` (two pieces) are not read as 2.
- A mobile number is checked for its format only. The file cannot tell whether the number is in use.
- These are rules, not AI. Use them for the answers that must be exact, and let your AI model handle the open questions.

## Tests

106 example replies for yes, no, stop and unclear, plus numbers, menus, mobile formats, days of the week and opening hours. They run on every push.

```
npm test
```

A reply it gets wrong? Open an issue with the text and what it should mean.

---

## Need a bot that speaks to your customers in Arabic?

I build WhatsApp and website assistants in Arabic and English, on n8n and the official WhatsApp Cloud API.

| | |
|---|---|
| 🌐 Website & AI assistant | [mujahedyazouri.com](https://mujahedyazouri.com) |
| 🟢 Fiverr | [fiverr.com/mujahedyazouri](https://www.fiverr.com/mujahedyazouri) |
| 🟩 Upwork | [Hire me on Upwork](https://www.upwork.com/freelancers/~01900f72b7b37ce03d) |
| ✉️ Email | contact@mujahedyazouri.com |

MIT License. Use it in your own projects.
