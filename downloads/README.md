# Voynich Digitized Original Glyphs: the data

**Version Jost_WV_1c (working version), 2 January 2027. Preliminary beta: it still contains errors.**

Each page of the manuscript is one plain text file with three levels.

**Level 1, reading.** `L` reading. Numbers between words are measured gaps; 1.00 = height of o and a on that page; `?` = not measurable. `^` rotated word, `[a:o]` either is possible, `{..}` one glyph, comma = uncertain word break, `[illegible]` not readable. `o'` is one glyph, a letter with a hook above it; a `'` on its own is a separate glyph.

**Level 2, one line per glyph.** glyph = id, line, word, name = EVA label, width, height, above / below = extent above / below the baseline, slant in degrees (+ right), stroke = stroke width, distance to the previous glyph (0.00 = touching), dark = percent darker than the nearby parchment, left / right = the same for the left / right half, direction = reading direction in degrees (0 right, 90 down; circular pages only).

**Level 3, exact shape.** id, name, x and y of the top left corner, all in pixels of the full-size Yale photograph (counted from 0), then the ink of each pixel row as from-to runs counted from x, rows separated by `/`. The second line is a coarse text picture, rows separated by `|`. The header of each file gives the photograph and the size of one character in pixels. f101v lies on two photographs, see its header.

EVA names are labels only, not letters and not sounds.

The transliteration may be used freely. If you publish work based on it, please cite the source and the version (for example: Jost_WV_1c, 2 January 2027). The sources named below keep their own terms and credits.

Sources: Beinecke Rare Book and Manuscript Library, Yale University, MS 408 (photographs); masks: Glyph Atlas by Edward Bozzard, with kind permission; René Zandbergen, ZL transliteration 3b (voynich.nu); Voynichese.com; Takeshi Takahashi.
