// "My 2026" in the menu is drawn by the recorder's pen until the year is over (the visitor's own clock). Turns itself off.
export const drawing = now => now < new Date(2027, 0, 1);
if (typeof document !== 'undefined' && drawing(new Date())) document.documentElement.classList.add('year-end');
