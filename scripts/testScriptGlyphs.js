const assert = require("assert");
const load = require("./helpers/loadAppModule")();
const { ESSENTIAL_SWAPS, isSamePastedText, onScriptEditRequest, requestScriptEdit, swapGlyphs } = load("app_src/scriptGlyphs.js");

const essentials = (text, marks) => swapGlyphs(text, ESSENTIAL_SWAPS, marks);
const crossbar = (text) => swapGlyphs(text, ["crossbar"]);

assert.strictEqual(essentials("O QUÊ!? VOCÊ VOLTOU...\nEU... EU"), "O QUÊ?! VOCÊ VOLTOU…\nEU… EU");
assert.strictEqual(essentials("SÉRIO!?!? NÃO!!? AH!??"), "SÉRIO?!?! NÃO?!! AH??!");
assert.strictEqual(essentials("HEY, I AM.. OK! OK?"), "HEY, I AM.. OK! OK?", "nothing else changes");
// A second click changes nothing more
["A!?!?", "A?!?!", "A?!?", "A!!??!", "A.....", "A......"].forEach((text) => {
  assert.strictEqual(essentials(essentials(text)), essentials(text), text);
});

assert.strictEqual(crossbar("HEY, I MADE IT! I'M IN. I-I I I"), "HEY, | MADE IT! |'M IN. |-| | |");
assert.strictEqual(crossbar("ÍI IÇA I2 WIFI"), "ÍI IÇA I2 WIFI", "only an I on its own");

// Tags stay tags: prefixes where they open a line, ignored tags anywhere
const marks = { prefixes: ["!?", "!?:", "...", ""], tags: ["[!?]"] };
assert.strictEqual(essentials("!?: O QUÊ!?\n...AH...\nOI [!?] OI!?", marks), "!?: O QUÊ?!\n...AH…\nOI [!?] OI?!");
assert.strictEqual(essentials("!?\n!?", { ...marks, midLine: true }), "?!\n!?", "a selection from the middle of a line");

assert(isSamePastedText("I SEE...!?", "| SEE…?!"));
assert(!isSamePastedText("I SEE...", "I SEE"));

const asked = [];
const stop = onScriptEditRequest((edit) => asked.push(edit));
requestScriptEdit({ glyph: "♥" });
stop();
requestScriptEdit({ glyph: "♪" });
assert.deepStrictEqual(asked, [{ glyph: "♥" }]);

console.log("script glyph tests passed");
