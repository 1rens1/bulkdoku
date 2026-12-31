# Changelog

## 1.0.0

First stable release of bulkdoku, a browser-based Sudoku worksheet and booklet maker.

- Generate Sudoku puzzles with unique solutions, rated by the techniques needed to solve them. Choose how many workers run in parallel.
- Reproduce a batch with the same seed, settings, and generator version. Beginner, Easy, and Medium seeds from earlier builds may produce different puzzles in 1.0.0.
- Customize page size, grid layout, margins, fonts, colors, and page details. Page numbers default to `1`, with `1/10` available to include the total page count. Preview folded booklets in reading and print order.
- Print directly or export PDF, PNG, and SVG. Multiple image exports are bundled into a ZIP.
- Save and share layout profiles as JSON. Reopen the latest book on the same browser when local storage is available.
- Work offline after the first successful cache installation. The interface supports English, Indonesian, Spanish, Brazilian Portuguese, French, German, and Japanese.
