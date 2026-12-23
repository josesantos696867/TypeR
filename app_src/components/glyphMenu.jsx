import React from "react";
import { ContextMenu } from "./contextMenu";
import { locale } from "../utils";
import { GLYPHS, requestScriptEdit } from "../scriptGlyphs";

// Mouse down on a button keeps the focus, the caret and the selection in the script
export const keepFocus = (event) => event.preventDefault();

const swaps = [
  ["ellipsis", "... → …", "glyphEllipsis"],
  ["interrobang", "!? → ?!", "glyphInterrobang"],
  ["crossbar", "I → |", "glyphCrossbar"],
];

export const GlyphMenu = ({ anchor, close, withSwaps }) => {
  // Read as the menu opens: the arrow keys take the focus out of the script
  const [atCaret] = React.useState(() => {
    const active = anchor.doc.activeElement;
    return !!active && active.classList.contains("text-area");
  });
  const pick = (edit) => () => {
    close();
    requestScriptEdit(edit);
  };
  return (
    <ContextMenu anchor={anchor} close={close}>
      <div onMouseDown={keepFocus}>
        {withSwaps && swaps.map(([id, sample, key]) => (
          <button key={id} type="button" role="menuitem" onClick={pick({ swaps: [id] })}>
            <span className="glyph-menu-sample" aria-hidden="true">{sample}</span>
            <span>{locale[key]}</span>
          </button>
        ))}
        {withSwaps && <div className="style-context-menu-separator" />}
        <div className="glyph-menu-grid">
          {GLYPHS.map((glyph) => (
            <button key={glyph} type="button" role="menuitem" title={locale.glyphInsert} aria-label={locale.glyphInsert + " " + glyph} onClick={pick({ glyph, atCaret })}>
              {glyph}
            </button>
          ))}
        </div>
      </div>
    </ContextMenu>
  );
};
