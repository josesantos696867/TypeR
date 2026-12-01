export const isPunctuationOnlyText = (text) => typeof text === "string" && /^[!?.,;:'"()\[\]~\-\u00A1\u00AB\u00BB\u00BF\u060C\u061B\u061F\u2013\u2014\u2018\u2019\u201C\u201D\u2026\u203C\u203D\u2047\u2048\u2049\u3001\u3002\u301C\uFF01\uFF1F\uFF5E]+$/.test(text.replace(/[\s\u00A0\u202F]+/g, ""));

export const disableLigaturesInRanges = (ranges) => {
  (ranges || []).forEach((range) => {
    if (!range || !range.textStyle) return;
    range.textStyle.ligature = false;
    range.textStyle.altligature = false;
  });
};
