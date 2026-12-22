// Satu sumber angka gerak untuk Motion, GSAP, dan loop rAF.
export const dur = { instant: 0.08, fast: 0.15, base: 0.22, slow: 0.4, hero: 0.9 } as const;
export const ease = {
  out: [0.23, 1, 0.32, 1],
  inOut: [0.77, 0, 0.175, 1],
  exit: [0.4, 0.14, 1, 1],
  back: [0.34, 1.56, 0.64, 1],
} as const;
export const gsapEase = { out: 'expo.out', inOut: 'power3.inOut', back: 'back.out(1.7)', exit: 'power2.in' } as const;
export const spring = {
  ui: { type: 'spring', visualDuration: 0.3, bounce: 0.15 },
  playful: { type: 'spring', visualDuration: 0.45, bounce: 0.3 },   // kurung Sel melebar
  effects: { type: 'spring', visualDuration: 0.2, bounce: 0 },      // opacity dan warna
} as const;
export const stagger = { tight: 0.03, base: 0.06, loose: 0.08 } as const;

// Waktu khusus Sel
export const selTiming = {
  blink: 0.14,                 // durasi satu kedipan
  blinkEvery: [3, 6] as const, // jeda acak antar kedipan, detik
  eyesOut: 0.12,               // mata memudar sebelum isi masuk
  contentIn: 0.5,              // isi naik dari balik mask
  contentOut: 0.28,
  bracketLead: 0.08,           // kurung bergerak lebih dulu, isi menyusul
  eyesIn: 0.55,                // kata keluar dan kurung menutup; sesudah ini mata utuh terlihat
  eyesHold: 2,                 // lama fase mata di hero
  glance: { rest: 0.3, hold: 0.35, reach: { x: 12, y: 9 } }, // reach: jauh lirikan, satuan grid Sel, jadi ikut ukuran kurung; fase mata: diam di tengah, lalu dua lirikan yang masing-masing ditahan
  hold: 2.2,                   // lama satu kata tampil di hero
  cellRun: 1.2,                // paling lama bintang "[*]" berputar di samping judul section
  eyeFollowMax: { x: 4, y: 3 },// geser mata maksimal, satuan grid Sel
  eyeFollowK: 10,              // konstanta smoothing eksponensial
} as const;

// Waktu bersama semua adegan di kartu (lib/scene, components/scene)
export const sceneTiming = {
  plop: 0.5,                        // muncul: membesar lewat ukurannya, lalu mengendap
  rest: 1.5,                        // jeda diam di akhir tiap putaran
  hold: 0.8,                        // gambar utuh ditahan sebentar saat adegan baru terlihat
  recede: 0.45,                     // semua surut sebelum putaran berikutnya
  squash: { k: 9, turns: 4.5 },     // pegas setelah mendarat: redaman per detik, ayunan per detik
  bob: { near: 1.5, far: 2.5 },     // gerak diam naik turun, px
  tilt: { degrees: 2.4, k: 8 },     // miring mengikuti kursor, dan kelembutannya
  // lompatan: detik per unit jarak, batas bawah dan atas, ancang-ancang, pantulan kecil, jeda, dan ruang di atas permukaan (kali tinggi benda)
  hop: { perUnit: 0.0032, min: 0.3, max: 0.52, crouch: 0.08, settle: 0.14, pause: 0.12, clear: 0.6 },
  longestFrame: 0.05,               // detik; jeda lebih panjang tidak membuat adegan melompat
} as const;
