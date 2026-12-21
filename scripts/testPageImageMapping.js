const assert = require("assert");
const babel = require("@babel/core");
const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(rootDir, "app_src", "pageImageMapping.js"), "utf8");
const transformed = babel.transformSync(source, {
  presets: [["@babel/preset-env", { modules: "commonjs" }]],
}).code;
const mappingModule = { exports: {} };
new Function("require", "module", "exports", transformed)(
  require,
  mappingModule,
  mappingModule.exports
);

const {
  createPageImageLookup,
  getImageForPage,
  getImagePageNumber,
  getImageSpreadPages,
} = mappingModule.exports;

assert.strictEqual(getImagePageNumber({ name: "chap016_023.psd" }), 23);
assert.strictEqual(getImagePageNumber({ name: "page-24-final.psd" }), 24);
assert.strictEqual(getImagePageNumber({ name: "cover.psd" }), null);

const pagesWithGap = Array.from({ length: 20 }, (_, index) => ({
  name: `chap016_${String(index + 1).padStart(3, "0")}.psd`,
  path: `C:\\chapter\\page-${index + 1}.psd`,
})).concat([
  { name: "chap016_023.psd", path: "C:\\chapter\\page-23.psd" },
  { name: "chap016_024.psd", path: "C:\\chapter\\page-24.psd" },
]);
const gapLookup = createPageImageLookup(pagesWithGap);
assert.strictEqual(getImageForPage(pagesWithGap, 23, gapLookup).name, "chap016_023.psd");
assert.strictEqual(getImageForPage(pagesWithGap, 24, gapLookup).name, "chap016_024.psd");

const unnamedPages = [
  { name: "cover.psd" },
  { name: "credits.psd" },
];
const unnamedLookup = createPageImageLookup(unnamedPages);
assert.strictEqual(
  getImageForPage(unnamedPages, 2, unnamedLookup),
  unnamedPages[1],
  "Names without numbers must preserve positional matching"
);

const duplicatePages = [
  { name: "page-001.psd" },
  { name: "page-001-final.psd" },
];
const duplicateLookup = createPageImageLookup(duplicatePages);
assert.strictEqual(
  getImageForPage(duplicatePages, 1, duplicateLookup),
  duplicatePages[0],
  "Duplicate page numbers must preserve positional matching"
);

// A spread named after its pages is the page of each of them
assert.deepStrictEqual(getImageSpreadPages({ name: "02-03.psd" }), [2]);
assert.deepStrictEqual(getImageSpreadPages({ name: "ch4_02-ch4_03.psd" }), [2]);
assert.deepStrictEqual(getImageSpreadPages({ name: "02-03-04.psd" }), [2, 3]);
assert.deepStrictEqual(getImageSpreadPages({ name: "chap016_023.psd" }), []);
assert.deepStrictEqual(getImageSpreadPages({ name: "page-24-final.psd" }), [], "every part must end with a number");
assert.deepStrictEqual(getImageSpreadPages({ name: "12-03.psd" }), [], "a chapter and a page don't follow one another");
const withSpreads = ["01.psd", "02-03.psd", "04-05.psd", "06.psd"].map((name) => ({ name }));
const spreadLookup = createPageImageLookup(withSpreads);
assert.deepStrictEqual(
  [1, 2, 3, 4, 5, 6].map((page) => getImageForPage(withSpreads, page, spreadLookup).name),
  ["01.psd", "02-03.psd", "02-03.psd", "04-05.psd", "04-05.psd", "06.psd"]
);
// A page that has its own file stays that file's
const chapterPages = ["2-1.jpg", "2-2.jpg", "2-3.jpg", "2-4.jpg"].map((name) => ({ name }));
const chapterLookup = createPageImageLookup(chapterPages);
assert.deepStrictEqual(
  [1, 2, 3, 4].map((page) => getImageForPage(chapterPages, page, chapterLookup).name),
  ["2-1.jpg", "2-2.jpg", "2-3.jpg", "2-4.jpg"]
);

console.log("page image mapping tests passed");

// Script page 33 is the 33rd selected file, even when that file is numbered 36.
const offsetPages = Array.from({ length: 36 }, (_, index) => ({ name: `kouchauji_02_${String(index + 4).padStart(3, "0")}.psd` }));
const byName = createPageImageLookup(offsetPages);
const byOrder = createPageImageLookup(offsetPages, "order");
assert.strictEqual(getImageForPage(offsetPages, 33, byName).name, "kouchauji_02_033.psd");
assert.strictEqual(getImageForPage(offsetPages, 33, byOrder).name, "kouchauji_02_036.psd");
assert.strictEqual(getImageForPage(pagesWithGap, 21, createPageImageLookup(pagesWithGap, "order")).name, "chap016_023.psd");
assert.strictEqual(getImageForPage(offsetPages, 37, byOrder), null);
assert.strictEqual(getImageForPage(offsetPages, 0, byOrder), null);
assert.strictEqual(getImageForPage([], 1, createPageImageLookup([], "order")), null);
assert.strictEqual(getImageForPage(duplicatePages, 2, createPageImageLookup(duplicatePages, "order")), duplicatePages[1]);

// A wide file takes two script pages when the script counts more pages
const page = (n, width = 700) => ({ name: `${String(n).padStart(2, "0")}.psd`, width, height: 1000 });
const withSpread = [page(1), page(2, 1400), page(3), page(4)];
let wideLookup = createPageImageLookup(withSpread, "filename", 5);
assert.deepStrictEqual([1, 2, 3, 4, 5].map((n) => withSpread.indexOf(wideLookup.get(n))), [0, 1, 1, 2, 3]);
wideLookup = createPageImageLookup(withSpread, "order", 5);
assert.strictEqual(wideLookup.get(3), withSpread[1]);
assert.strictEqual(wideLookup.get(5), withSpread[3]);
// The script already counts the files, or the option is off: unchanged
assert.strictEqual(createPageImageLookup(withSpread, "filename", 4).get(3), withSpread[2]);
assert.strictEqual(createPageImageLookup(withSpread, "filename").get(3), withSpread[2]);
// No size known, portrait only, or named after its pages: unchanged
assert.strictEqual(createPageImageLookup(withSpread.map(({ name }) => ({ name })), "filename", 5).get(3).name, "03.psd");
assert.strictEqual(createPageImageLookup([page(1, 700), page(2, 900), page(3, 300)], "filename", 4).get(2).name, "02.psd");
const namedSpread = [page(1), { ...page(2, 1400), name: "02-03.psd" }, page(4)];
assert.strictEqual(createPageImageLookup(namedSpread, "filename", 4).get(4), namedSpread[2]);
console.log("wide page merge regressions passed");

const loadContext = require("./helpers/loadContext");
assert.strictEqual(loadContext().initial.pageImageMatchMode, "filename");
assert.strictEqual(loadContext({ pageImageMatchMode: "order" }).initial.pageImageMatchMode, "order");
assert.strictEqual(loadContext({ pageImageMatchMode: "invalid" }).initial.pageImageMatchMode, "filename");
const { reducer, initial, writes } = loadContext();
let state = reducer(initial, { type: "setPageImageMatchMode", value: "order" });
assert.strictEqual(state.pageImageMatchMode, "order");
assert.strictEqual(writes[writes.length - 1][0].pageImageMatchMode, "order");
state = reducer(state, { type: "import", data: {} });
assert.strictEqual(state.pageImageMatchMode, "order", "older imports preserve the chosen mode");
assert.strictEqual(reducer(state, { type: "import", data: { pageImageMatchMode: "filename" } }).pageImageMatchMode, "filename");
assert.strictEqual(reducer(state, { type: "setPageImageMatchMode", value: "invalid" }).pageImageMatchMode, "filename");
const linked = [{ name: "01.psd", path: "C:/a/01.psd" }, { name: "02.psd", path: "C:/a/02.psd" }];
state = reducer(state, { type: "setImages", images: linked });
const sized = reducer(state, { type: "setImageSizes", images: linked, sizes: [{ width: 700, height: 1000 }, null] });
assert.deepStrictEqual(sized.images.map(({ width, height }) => [width, height]), [[700, 1000], [0, 0]]);
assert.strictEqual(reducer(sized, { type: "setImageSizes", images: linked, sizes: [] }), sized, "sizes for other files are dropped");
assert.strictEqual(initial.mergeWidePages, true);
assert.strictEqual(reducer(initial, { type: "setMergeWidePages", value: false }).mergeWidePages, false);
console.log("page matching mode persistence and offset regressions passed");
