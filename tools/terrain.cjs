const { execFileSync } = require('child_process'),
  fs = require('fs');
fs.mkdirSync('tools/cache', { recursive: true });
for (let x = 48; x <= 57; x++)
  for (let y = 30; y <= 34; y++) {
    const path = 'tools/cache/' + x + '_' + y + '.png';
    if (!fs.existsSync(path))
      try {
        execFileSync('curl.exe', [
          '-fsSL',
          '--max-time',
          '20',
          'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/6/' + x + '/' + y + '.png',
          '-o',
          path,
        ]);
      } catch {
        console.log(path);
      }
  }
