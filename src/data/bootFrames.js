// Ported from https://github.com/tatha07/Loading-animation-for-sdc
// 5x7 dot-matrix bitmaps faithfully matched to the 9-frame ASCII decoder boot sequence.
export const MATRIX_GLYPHS = {
  '/': [
    '....#',
    '....#',
    '...#.',
    '..#..',
    '.#...',
    '#....',
    '#....',
  ],
  '8': [
    '.###.',
    '#...#',
    '#...#',
    '.###.',
    '#...#',
    '#...#',
    '.###.',
  ],
  '3': [
    '.###.',
    '#...#',
    '....#',
    '..##.',
    '....#',
    '#...#',
    '.###.',
  ],
  '6': [
    '..##.',
    '.#...',
    '#....',
    '####.',
    '#...#',
    '#...#',
    '.###.',
  ],
  '7': [
    '#####',
    '....#',
    '...#.',
    '..#..',
    '.#...',
    '.#...',
    '.#...',
  ],
  S: [
    '.###.',
    '#...#',
    '#....',
    '.###.',
    '....#',
    '#...#',
    '.###.',
  ],
  D: [
    '####.',
    '#...#',
    '#...#',
    '#...#',
    '#...#',
    '#...#',
    '####.',
  ],
  C: [
    '.###.',
    '#...#',
    '#....',
    '#....',
    '#....',
    '#...#',
    '.###.',
  ],
};

// Full 9-frame sequence for initial visit (~2.5s total)
export const BOOT_FRAMES = [
  { step: 1, glyph: '/', scanPosition: 'top', durationMs: 220 },
  { step: 2, glyph: '/', scanPosition: 'bottom', durationMs: 220 },
  { step: 3, glyph: '83', scanPosition: 'top', durationMs: 240 },
  { step: 4, glyph: 'S', scanPosition: 'bottom', durationMs: 240 },
  { step: 5, glyph: '68', scanPosition: 'top', durationMs: 240 },
  { step: 6, glyph: 'D', scanPosition: 'bottom', durationMs: 240 },
  { step: 7, glyph: '67', scanPosition: 'top', durationMs: 240 },
  { step: 8, glyph: 'C', scanPosition: 'bottom', durationMs: 240 },
  { step: 9, glyph: 'SDC', scanPosition: 'bottom', durationMs: 520 },
];

// Snappy 5-frame sequence for navbar route transitions (~1.05s total)
export const ROUTE_BOOT_FRAMES = [
  { step: 1, glyph: '/', scanPosition: 'top', durationMs: 160 },
  { step: 4, glyph: 'S', scanPosition: 'bottom', durationMs: 170 },
  { step: 6, glyph: 'D', scanPosition: 'top', durationMs: 170 },
  { step: 8, glyph: 'C', scanPosition: 'bottom', durationMs: 170 },
  { step: 9, glyph: 'SDC', scanPosition: 'bottom', durationMs: 360 },
];
