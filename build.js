// Writes n8n-code-node.js: the library plus the few lines the n8n Code node needs.
const fs = require('node:fs');
const path = require('node:path');

const here = (f) => path.join(__dirname, f);
const lib = fs.readFileSync(here('arabic-chat-replies.js'), 'utf8');
const shared = lib.slice(0, lib.indexOf('if (typeof module'));

const footer = `/* ---------- n8n: change these three lines, then connect the node ---------- */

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
`;

fs.writeFileSync(here('n8n-code-node.js'), shared + footer);
console.log('n8n-code-node.js written');
