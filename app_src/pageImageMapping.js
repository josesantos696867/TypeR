const getImageBaseName = (image) => {
  if (image?.baseName) return String(image.baseName);
  const source = String(image?.name || image?.path || "");
  const fileName = source.split(/[\\/]/).pop() || "";
  return fileName.replace(/\.[^.]+$/, "");
};

export const getImagePageNumber = (image) => {
  const matches = getImageBaseName(image).match(/[0-9]+/g);
  if (!matches?.length) return null;

  const pageNumber = Number(matches[matches.length - 1]);
  return Number.isSafeInteger(pageNumber) && pageNumber > 0 ? pageNumber : null;
};

// A spread is named after its pages ("02-03", "ch4_02-ch4_03"): the pages
// before its last one, when their numbers follow one another.
export const getImageSpreadPages = (image) => {
  const parts = getImageBaseName(image).split("-");
  if (parts.length < 2) return [];
  const numbers = parts.map((part) => {
    const match = part.match(/([0-9]+)\s*$/);
    return match ? Number(match[1]) : NaN;
  });
  for (let i = 0; i < numbers.length; i++) {
    if (!Number.isSafeInteger(numbers[i]) || numbers[i] <= 0) return [];
    if (i > 0 && numbers[i] !== numbers[i - 1] + 1) return [];
  }
  return numbers.slice(0, -1);
};

export const normalizePageImageMatchMode = (mode) => mode === "order" ? "order" : "filename";

// A page much wider than the others is two pages side by side: landscape and
// at least 1.6 times the usual width-to-height ratio of the linked files. The
// usual ratio is the lower median, so a folder of half spreads still has one.
export const getWideImages = (images = []) => {
  const ratios = images.map((image) => (image?.width > 0 && image?.height > 0 ? image.width / image.height : 0));
  const known = ratios.filter(Boolean).sort((a, b) => a - b);
  if (known.length < 2) return new Set();
  const usual = known[Math.floor((known.length - 1) / 2)];
  return new Set(images.filter((image, index) => ratios[index] > 1 && ratios[index] >= usual * 1.6));
};

// The translator counted a spread as two pages: from it on, every script page
// sits one further than the file's own number. Only when the script does go
// past the last file's number, otherwise its pages already count the files
// ("Page 2-3" is one page). Files named after their pages ("02-03") say it
// already, and repeated numbers are ambiguous: neither is shifted.
const mergeWidePages = (images, mode, lastScriptPage) => {
  if (!(lastScriptPage > 0) || images.some((image) => getImageSpreadPages(image).length)) return null;
  const wide = getWideImages(images);
  if (!wide.size) return null;
  const numbered = (mode === "order"
    ? images.map((image, index) => [index + 1, image])
    : images.map((image) => [getImagePageNumber(image), image]).filter(([number]) => number !== null))
    .sort((a, b) => a[0] - b[0]);
  if (!numbered.length || lastScriptPage <= numbered[numbered.length - 1][0]) return null;
  if (numbered.some(([number], index) => index > 0 && number === numbered[index - 1][0])) return null;
  const lookup = new Map();
  let shift = 0;
  numbered.forEach(([number, image]) => {
    lookup.set(number + shift, image);
    if (wide.has(image)) lookup.set(number + ++shift, image);
  });
  return lookup;
};

// The highest page heading of the parsed script lines
export const getLastScriptPage = (lines = []) => {
  let last = 0;
  for (const line of lines) if (line.isPage > last) last = line.isPage;
  return last;
};

export const createPageImageLookup = (images = [], mode = "filename", lastScriptPage = 0) => {
  const merged = mergeWidePages(images, mode, lastScriptPage);
  if (merged) return merged;
  if (mode === "order") return new Map(images.map((image, index) => [index + 1, image]));
  const candidates = new Map();

  images.forEach((image) => {
    const pageNumber = getImagePageNumber(image);
    if (pageNumber === null) return;

    if (!candidates.has(pageNumber)) {
      candidates.set(pageNumber, image);
      return;
    }

    // A duplicate number is ambiguous, so keep the legacy positional fallback.
    candidates.set(pageNumber, null);
  });

  // A spread is also the page of its first pages, where no image is that page
  // by its own number. Two spreads for one page are ambiguous too.
  const spreads = new Map();
  images.forEach((image) => {
    getImageSpreadPages(image).forEach((pageNumber) => {
      if (candidates.has(pageNumber)) return;
      spreads.set(pageNumber, spreads.has(pageNumber) ? null : image);
    });
  });
  spreads.forEach((image, pageNumber) => {
    if (image) candidates.set(pageNumber, image);
  });

  return candidates;
};

export const getImageForPage = (images, pageNumber, lookup = null) => {
  const normalizedPageNumber = Number(pageNumber);
  if (!Number.isSafeInteger(normalizedPageNumber) || normalizedPageNumber <= 0) return null;

  const pageImages = Array.isArray(images) ? images : [];
  const pageLookup = lookup || createPageImageLookup(pageImages);
  return pageLookup.get(normalizedPageNumber) || pageImages[normalizedPageNumber - 1] || null;
};
