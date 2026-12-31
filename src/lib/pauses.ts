// Puzzles solved between two full-screen ads: never fewer than 8 nor more than 20, and 12 on
// average. The lower of two draws makes the short waits likelier than the long ones.
export const LEAST = 8;
export const MOST = 20;
export const pauseGap = (random: () => number = Math.random) => LEAST + Math.round((MOST - LEAST) * Math.min(random(), random()));
