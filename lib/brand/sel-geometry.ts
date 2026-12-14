// Geometri Sel pada kanvas 240 x 240. Semua angka satuan grid, bukan piksel.
export const SEL = {
  canvas: 240,
  axisX: 120,
  axisY: 120,
  bbox: { x: 40, y: 56, w: 160, h: 128 },           // rasio 5 : 4
  stroke: 24,                                        // tebal kurung, linejoin round (radius luar 12)
  // garis tengah kurung kiri; kurung kanan adalah cerminnya terhadap x = 120
  leftBracket: { footX: 88, spineX: 52, top: 68, bottom: 172 },
  footLength: 48,                                    // 40 -> 88, sama dengan 2 x stroke
  innerGap: 64,                                      // jarak antar ujung kaki kurung, 32 dari sumbu
  eye: { w: 16, h: 34, rx: 6, cy: 120, cxLeft: 102, cxRight: 138 },
  eyeBlinkH: 4,
  star: { arms: 3, length: 44, stroke: 10 },         // isi "[*]": tiga garis diputar 0, 60, 120 derajat
  openOffset: 20,                                    // pose terbuka: tiap kurung bergeser 20 keluar
  iconRadius: 56,                                    // sudut ikon aplikasi 240
} as const;

// Path kurung untuk SVG: stroke saja, fill none.
export const leftBracketPath = 'M88 68H52V172H88';
export const rightBracketPath = 'M152 68H188V172H152';

// Wordmark "ikrar": satu tebal garis dan satu radius.
export const WORDMARK = {
  S: 28,            // tebal garis
  R: 42,            // radius garis tengah (1,5 S)
  xHeight: 112,     // 4 S
  ascender: 168,    // 6 S
  tittle: { w: 28, h: 28, rx: 7 },
  spacing: [21, 14, 14, 21], // i-k, k-r, r-a, a-r
  width: 438.24,
  height: 168,
} as const;

// Lockup: Sel diskalakan 28/24 supaya tebal kurung sama dengan tebal huruf.
export const LOCKUP = {
  markScale: 28 / 24,
  markSize: { w: 186.67, h: 149.33 },
  gapHorizontal: 56, // 2 S
  gapVertical: 28,   // 1 S
  clearspace: 28,    // 1 S di semua sisi
} as const;
