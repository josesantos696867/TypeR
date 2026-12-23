// Characters replaced in the script (the ?! button, its menu and the toolbar
// on selected text) and the symbols the same menu inserts.

const LETTER = "A-Za-z0-9\\u00C0-\\u024F";
const LONE_I = new RegExp("(^|[^" + LETTER + "])I(?![" + LETTER + "])", "g");

const SWAPS = {
  ellipsis: (text) => text.replace(/\.{3}/g, "…"),
  // Whole runs, so that a "?!" already in place is never turned again
  interrobang: (text) => text.replace(/[!?]+/g, (run) => (run[0] === "!" ? run.replace(/(!+)(\?+)/g, "$2$1") : run)),
  // Comic fonts keep the I with bars, for the pronoun, on the | key
  crossbar: (text) => text.replace(LONE_I, "$1|"),
};

// What the button itself does. The crossbar I stays out: other fonts draw a bar
export const ESSENTIAL_SWAPS = ["ellipsis", "interrobang"];

export const GLYPHS = ["♥", "♡", "♪", "♫", "♬", "★", "☆", "✧", "✿", "※", "•", "—", "～", "→", "「", "」"];

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Style prefixes open a line and ignored tags are anywhere in it: a "!?:"
// changed there would no longer be a tag. `midLine`: the text starts inside a
// line, where nothing is a prefix.
export const swapGlyphs = (text, ids, { prefixes = [], tags = [], midLine = false } = {}) => {
  const alternatives = (list) => list.filter(Boolean).sort((a, b) => b.length - a.length).map(escapeRegExp).join("|");
  const tag = alternatives(tags);
  const prefix = alternatives(prefixes);
  const kept = (opensLine) => {
    const parts = [opensLine && prefix && "^(?:" + prefix + ")", tag].filter(Boolean);
    return parts.length ? new RegExp("(" + parts.join("|") + ")") : null;
  };
  const inLine = kept(false);
  const atStart = kept(true);
  return text.split("\n").map((line, index) => {
    const marks = midLine && !index ? inLine : atStart;
    return (marks ? line.split(marks) : [line])
      .map((part, i) => (i % 2 ? part : ids.reduce((result, id) => SWAPS[id](result), part)))
      .join("");
  }).join("\n");
};

// A line already pasted keeps its recorded style when only these characters changed
export const isSamePastedText = (a, b) => a === b || swapGlyphs(a, Object.keys(SWAPS)) === swapGlyphs(b, Object.keys(SWAPS));

// The buttons are in the tab bar, the script's field in the text block
const listeners = new Set();
export const requestScriptEdit = (edit) => listeners.forEach((listener) => listener(edit));
export const onScriptEditRequest = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
