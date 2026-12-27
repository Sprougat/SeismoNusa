const { execFileSync } = require('child_process'),
  sharp = require('sharp'),
  fs = require('fs');
fs.mkdirSync('tools/cache', { recursive: true });
const files = [
  'View_of_Lake_Toba.jpg',
  'Bromo-semeru-sunrise-landscape.jpg',
  'Sekonyer_River_at_Tanjung_Puting_National_Park.jpg',
  'KARST_RAMMANG-RAMMANG.jpg',
  'Pulau_Piaynemo,_Raja_Ampat.jpg',
];
(async () => {
  for (const [i, file] of files.entries()) {
    try {
      if (fs.existsSync('assets/images/' + i + '.webp')) continue;
      let page = execFileSync('curl.exe', ['-fsSL', 'https://commons.wikimedia.org/wiki/File:' + file], {
        encoding: 'utf8',
      });
      let url =
        page.match(/class="fullImageLink"[^>]*>\s*<a href="([^"]+)"/)?.[1] ||
        page.match(
          /https:\/\/upload.wikimedia.org\/wikipedia\/commons\/[0-9a-f]\/[0-9a-f]{2}\/[^"]+\.jpg/i,
        )?.[0];
      url = url.split('?')[0];
      console.log(url);
      if (!url?.startsWith('https://upload.wikimedia.org/')) continue;
      execFileSync('curl.exe', ['-fsSL', '--retry', '1', url, '-o', 'tools/cache/' + i + '.jpg']);
      await sharp('tools/cache/' + i + '.jpg')
        .rotate()
        .resize(2000, 1550, { fit: 'inside' })
        .webp({ quality: 85 })
        .toFile('assets/images/' + i + '.webp');
    } catch (e) {
      console.log(i, e.message);
    }
  }
})();
