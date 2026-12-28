// A style's stroke can be switched off with a shortcut: it keeps its size and
// color, and the host skips it while enabled is false.

export const DEFAULT_STYLE_STROKE = { enabled: true, size: 3, opacity: 100, position: "outer", color: { r: 255, g: 255, b: 255 } };

// Size in px of the stroke that Smart stroke and the shortcut give a style that has none.
// 0: Smart stroke adds none; the shortcut, an explicit request, falls back to 3.
// 250 is Photoshop's limit.
export const normalizeDefaultStrokeSize = (value) => {
  const size = parseFloat(value);
  return Number.isFinite(size) && size >= 0 ? Math.min(250, size) : DEFAULT_STYLE_STROKE.size;
};

export const isStyleStrokeOn = (style) => {
  const stroke = style && style.stroke;
  return !!stroke && stroke.enabled !== false && stroke.size > 0;
};

// A style that never had a stroke gets a default one, so the shortcut always works
export const toggleStyleStroke = (style, defaultSize) => {
  const stroke = style.stroke || {};
  if (!(stroke.size > 0)) {
    return {
      ...style,
      stroke: { ...DEFAULT_STYLE_STROKE, ...stroke, enabled: true, size: defaultSize > 0 ? defaultSize : DEFAULT_STYLE_STROKE.size },
    };
  }
  return { ...style, stroke: { ...stroke, enabled: !isStyleStrokeOn(style) } };
};
