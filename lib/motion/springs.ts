/**
 * The springs every pointer-driven motion on the site shares, so the figures
 * and the footer move as one family. Each is a physical spring rather than a
 * curve, so a motion interrupted halfway (the pointer leaving before a figure
 * has opened) turns round from where it is, at the speed it has.
 */

/** Parts coming apart and going back together: settles in about 600 ms with no overshoot to speak of. */
export const PART = { stiffness: 170, damping: 26, mass: 1 } as const

/** Things following the pointer: quicker, and a touch of give. */
export const FOLLOW = { stiffness: 240, damping: 22, mass: 0.6 } as const
