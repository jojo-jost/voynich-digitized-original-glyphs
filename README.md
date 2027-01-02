# Voynich Digitized Original Glyphs

**Version Jost_WV_1c (working version). PRELIMINARY BETA: it still contains errors, and they are being corrected step by step.**

Glyphs of the Voynich manuscript (Beinecke MS 408) as the exact shape of their ink, together with their measurements and the transliteration. 227 pages, 38,207 words, 174,455 glyphs.

**[Open Main Site](https://jojo-jost.github.io/voynich-digitized-original-glyphs/)**

- Slide between the Yale photograph and the digitized ink.
- Click any glyph to see its shape, its measurements and the reading of its word.
- Trace a glyph again, or report a misread word, and send everything together as a GitHub issue. [How to send a correction](https://jojo-jost.github.io/voynich-digitized-original-glyphs/help.html)
- Download everything as plain text.

This is not a decipherment. EVA names are labels only, not letters and not sounds.

## Downloads

Status 2 January 2027.

| File | Contents |
|---|---|
| [Everything](downloads/Jost_WV_1c_three_levels_complete.zip) | Reading, measurements and exact shapes, one text file per page |
| [Reading and measurements](downloads/Jost_WV_1c_reading_and_measurements.zip) | The same without the exact shapes |
| [Reading only](downloads/Jost_WV_1c_reading_all_pages.txt) | One text file for all pages |

[How the files are built](downloads/README.md)

## How a correction is written

The website fills in the issue for you. The block in it has three lines:

- `VDOG3 version number checksum`, the checksum is the CRC-32 of the second line.
- The data, compressed with zlib and written in base64url. Unpacked: 4 bytes with the length of the list (highest byte first), the list as UTF-8 text, then the masks of all `M` lines one after the other. A mask is one bit per pixel, row by row, highest bit first, filled up to a whole byte.
- `VDOG3-END`

The list has one line per correction:

- `M id x y width height note` is a new shape. x and y are the top left corner in pixels of the full-size photograph, as in the page file (level 3). An id with `~name` was traced on an earlier release, where the glyph had that name; its coordinates are valid all the same.
- `L id reading note` is a new reading of a word. Reading and note are UTF-8 in base64url, `-` means empty.

## Use

The transliteration may be used freely. If you publish work based on it, please cite the source and the version (for example: Jost_WV_1c, 2 January 2027). The sources named below keep their own terms and credits.

## Sources and licences

Photographs: Beinecke Rare Book and Manuscript Library, Yale University, MS 408. Readings: René Zandbergen, ZL transliteration 3b; Voynichese.com; Takeshi Takahashi. Masks: Glyph Atlas by Edward Bozzard, with kind permission. Details in [licenses/SOURCES.md](licenses/SOURCES.md).
