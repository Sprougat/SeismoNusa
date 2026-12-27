const fs = require('node:fs');
const curves = Array.from({ length: 42 }, (_, i) => {
  const points = Array.from({ length: 321 }, (_, j) => {
    const t = (j * Math.PI) / 160,
      r =
        (70 + i * 8) *
        (1 +
          0.08 * Math.sin(t * 5 + i * 0.04) +
          0.089 * Math.cos(3 * t + 0.4) +
          0.025 * Math.sin(11 * t));
    return [400 + 1.36 * r * Math.cos(t), 300 + r * Math.sin(t)].map((x) => x.toFixed(1)).join(',');
  });
  return '<path d="M' + points.join(' ') + 'Z"/>';
});
fs.writeFileSync(
  'assets/contour.svg',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" fill="none" stroke="#ac9568" stroke-width=".8">' +
    curves.join('') +
    '</svg>',
);
