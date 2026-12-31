// Орнамент «қошқар мүйіз» (бараний рог) по сетке шипов: X это золотой шип, точка это пустой.
export const HORN = [
  '..XXXX.....XXXX..',
  '.X....X...X....X.',
  'X......X.X......X',
  'X..XX...X...XX..X',
  'X....X..X..X....X',
  '.X...X..X..X...X.',
  '..XXX...X...XXX..',
  '........X........',
  '.......XXX.......',
  '........X........',
];
const flip = (rows) => [...rows].reverse();

/** Полоса: мотив вверх и вниз по очереди, сверху и снизу ряд шипов. n должно быть чётным, тогда концы сходятся. */
export function bandRows(n = 4) {
  const w = HORN[0].length + 1, down = flip(HORN), rows = ['X'.repeat(w * n), '.'.repeat(w * n)];
  HORN.forEach((_, y) => { let r = ''; for (let i = 0; i < n; i++) r += (i % 2 ? down : HORN)[y] + '.'; rows.push(r); });
  return [...rows, '.'.repeat(w * n), 'X'.repeat(w * n)];
}

/** Поле: мотивы в шахматном порядке, между ними ромбы. */
export function fieldRows(cols, rows) {
  const g = Array.from({ length: rows }, () => Array(cols).fill('.')), w = 20, h = 13;
  const put = (art, x0, y0) => art.forEach((r, y) => [...r].forEach((q, x) => { const X = x0 + x, Y = y0 + y; if (q === 'X' && X >= 0 && Y >= 0 && X < cols && Y < rows) g[Y][X] = 'X'; }));
  for (let j = -1; j * h < rows + h; j++) for (let i = -1; i * w < cols + w; i++) put(j % 2 ? flip(HORN) : HORN, i * w + (j % 2 ? w / 2 : 0), j * h);
  return g.map((r) => r.join(''));
}
