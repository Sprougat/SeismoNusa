import {
  s,
  t,
  $,
  $$,
  save,
  read,
  animate,
  icon,
  btn,
  regions,
  depths,
  mag,
  num,
  counter,
  pad,
  periodTitle,
  reduced,
  listen,
  go,
  esc,
  lang,
} from './core.js';
import { years, counts, ranked, peak, describe } from './model.js';
import { anchors, colors, photos } from './config.js';
import { mountChart } from './charts.js';
export const project = ([x, y]) => [(x - 94) * 20, (8 - y) * 20];
export function geography(geo) {
  return geo.features.map(({ geometry }) => {
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    // Keep polygon rings together for even-odd fills. Smaller paths avoid
    // expensive rasterization of an entire island group at some zoom levels.
    const batches = [];
    let batch = '',
      vertices = 0;
    for (const polygon of geometry.coordinates) {
      for (const ring of polygon) {
        const points = ring.map((p) => {
          const [x, y] = project(p);
          box[0] = Math.min(box[0], x);
          box[1] = Math.min(box[1], y);
          box[2] = Math.max(box[2], x);
          box[3] = Math.max(box[3], y);
          return +x.toFixed(1) + ',' + +y.toFixed(1);
        });
        batch += 'M' + points.join(' ') + 'Z';
        vertices += ring.length;
      }
      if (vertices >= 768) {
        batches.push(batch);
        batch = '';
        vertices = 0;
      }
    }
    if (batch) batches.push(batch);
    return { d: batches.join(''), box, batches };
  });
}
const coord = ([x, y]) => `${Math.abs(y).toFixed(2)}°${y < 0 ? 'S' : 'N'}  ${x.toFixed(2)}°E`;
function geographySVG() {
  const paths = s.shapes
    .map(
      ({ d }, i) =>
        `<path id="land${i}" d="${d}" fill-rule="evenodd"/><clipPath id="clip${i}"><use href="#land${i}"/></clipPath>`,
    )
    .join('');
  return `<svg viewBox="0 0 960 400" aria-label="Indonesia · Natural Earth" class="islands"><defs>${paths}</defs>
<image href="assets/bathymetry.webp" x="-80" y="-40" width="1125" height="500" class="bathy"/>
<image href="assets/land.webp" x="-80" y="-40" width="1125" height="500" class="terrain"/>
${s.shapes.map(({ box: [a, b, c, d] }, i) => `<g class="isle" data-region="${i}"><use href="#land${i}" class="tint"/><image x="${a}" y="${b}" width="${c - a}" height="${d - b}" preserveAspectRatio="xMidYMid slice" ${i === (s.active ?? 2) ? `href="assets/images/${i}.webp"` : ''} clip-path="url(#clip${i})"/><use href="#land${i}" class="shore" style="--i:${i}"/></g>`).join('')}
<g class="sea"><text x="173" y="319">${t('SAMUDRA HINDIA', 'INDIAN OCEAN')}</text><text x="340" y="272">${t('LAUT JAWA', 'JAVA SEA')}</text><text x="532" y="52">${t('LAUT SULAWESI', 'CELEBES SEA')}</text><text x="810" y="362">${t('LAUT ARAFURA', 'ARAFURA SEA')}</text></g></svg>`;
}
export function outline(i) {
  const {
    box: [a, b, c, d],
    d: path,
  } = s.shapes[i];
  return `<svg viewBox="${a - 4} ${b - 4} ${c - a + 8} ${d - b + 8}" aria-hidden="true" class="outline"><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>`;
}
const ring = (i) =>
  `<svg viewBox="-56 -56 112 112"><defs><path id="orbit${i}" d="M-44 0a44 44 0 1 1 88 0a44 44 0 1 1 -88 0"/></defs><text><textPath href="#orbit${i}" textLength="275">${t('JELAJAHI WILAYAH · JELAJAHI WILAYAH · ', 'EXPLORE REGION · EXPLORE REGION · ')}</textPath></text></svg>`;
const rose = () =>
  `<svg viewBox="-48 -53 96 105" class="rose" aria-hidden="true"><circle r="32"/><circle r="28" stroke-dasharray=".6 3.8" stroke-width="3"/><path d="M0 -38L6 -6L38 0L6 6L0 38L-6 6L-38 0L-6 -6Z M-21 -21L21 21M-21 21L21 -21"/><path fill="currentColor" d="M0 -38V0L-6 -6ZM38 0H0L6 -6ZM0 38V0L6 6ZM-38 0H0L-6 6Z"/><text y="-42" stroke="none" fill="currentColor" text-anchor="middle">N</text></svg>`;
function signal() {
  return `<svg viewBox="0 0 240 62" aria-hidden="true" class="signal"><path d="M0 32 ${Array.from({ length: 241 }, (_, i) => [i, 32 + Math.sin(i * 2.7) * (Math.cos(i * 0.41) * 0.45 + 0.65) * (2 + 9 * Math.exp(-((i - 80) ** 2) / 350) + 27 * Math.exp(-((i - 124) ** 2) / 230) + 10 * Math.exp(-((i - 162) ** 2) / 360))].join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>`;
}
export function landing() {
  const a = s.events,
    ms = describe(a, 'mag');
  return `<section class="hero">
<div class="stage">
<div class="intro-copy">
<div class="kicker"><i></i>${t('Atlas Gempa Indonesia', 'Indonesian Earthquake Atlas')}</div>
<h1>${t('Menelusuri<br><em>Jejak Gempa</em><br>Nusantara<span>.</span>', 'Explore the <em>Earth.</em><br>Understand<br>Its Movements.')}</h1>
<p>${t('Jelajahi persebaran dan karakteristik gempa bumi di Indonesia sepanjang', 'Explore the distribution and characteristics of earthquakes in Indonesia during')} ${periodTitle()} ${t('melalui peta interaktif dan visualisasi data.', 'through interactive maps and data visualizations.')}</p>
<a class="primary" href="#/overview">${t('Jelajahi Dashboard', 'Explore Dashboard')} ${icon('ArrowUpRight', 20)}</a>
<a class="textlink" href="#/map">${icon('Map', 17)} ${t('Buka Peta Interaktif', 'Open Interactive Map')} ${icon('ArrowRight', 15)}</a>
</div>
<div class="atlas-map">
<div class="geo-grid">${[100, 110, 120, 130, 140].map((x) => `<span style="left:${((x - 94) / 48) * 100}%">${x}°E</span>`).join('')}${[5, 0, -5, -10].map((y) => `<b style="top:${((8 - y) / 20) * 100}%"><span>${Math.abs(y)}°${y > 0 ? 'N' : y < 0 ? 'S' : ''}</span></b>`).join('')}</div>
${geographySVG()}
${anchors
  .map((p, i) => {
    const [x, y] = project(p);
    return `<button class="pin" data-region="${i}" aria-label="${regions()[i]}" style="left:${x / 9.6}%;top:${y / 4}%;--i:${i}"><span>${icon('Plus', 25)}</span>${ring(i)}</button>`;
  })
  .join('')}
${rose()}
</div>
<div class="ruler"><h3>${t('Pilih wilayah', 'Select region')}</h3><div class="ticks"><i></i>${regions()
    .map((r, i) => `<button data-region="${i}"><small>0${i + 1}</small><span>${r}</span></button>`)
    .join('')}</div></div>
<div class="map-note"><span>${icon('Crosshair', 16)} <b id="anchor"></b></span><span id="regional" aria-live="polite"></span></div>
<div class="guidance">${icon('MousePointer2', 16)}<span>${t('Arahkan kursor ke wilayah untuk melihat detail.<br>Pilih wilayah untuk membuka cerita data.', 'Hover over a region for details.<br>Select a region to read its story.')}</span></div>
</div>
<div class="facts">
${[
  [counter(a.length), t('Gempa tercatat', 'Recorded events')],
  [periodTitle(), t('Periode observasi', 'Observation period')],
  ['M ≥ ' + mag(ms.min), t('Magnitudo minimum', 'Minimum magnitude')],
  ['USGS', t('Sumber data', 'Data source')],
]
  .map(([n, l]) => `<div><small>${l}</small><strong>${n}</strong></div>`)
  .join('')}
${signal()}
${btn('scroll', t('Gulir', 'Scroll'), 'ArrowDown', 'scroll-btn')}
</div></section>
<div class="essays">${[
    [
      t('Geografi kepulauan', 'Island geography'),
      t(
        'Sebaran episentrum melintasi daratan, laut teritorial, dan perairan kepulauan. Pilih satu zona untuk menelusuri catatannya.',
        'Epicenters span land, territorial sea and archipelagic waters. Select a zone to explore its records.',
      ),
      'zone',
    ],
    [
      t('Tiga tahun aktivitas', 'Three years of activity'),
      t(
        'Setiap batang merangkum satu tahun kalender UTC. Jumlah kejadian terbanyak tercatat pada ',
        'Each bar represents a UTC calendar year. The highest count was recorded in ',
      ) +
        peak(a, 'year').join(', ') +
        '.',
      'annual',
    ],
    [
      t('Membaca magnitudo', 'Reading magnitude'),
      t(
        'Magnitudo menggambarkan ukuran gempa pada sumbernya. Gempa terbesar dalam katalog ini mencapai ',
        'Magnitude describes earthquake size at its source. The largest in this catalog reached ',
      ) +
        'M ' +
        mag(ms.max) +
        '.',
      'magnitude',
    ],
    [
      t('Di bawah permukaan', 'Beneath the surface'),
      t('Kedalaman hiposenter bervariasi hingga ', 'Hypocenter depths reach ') +
        num(describe(a, 'depth').max, 3) +
        ' km. ' +
        t(
          'Amati sebaran kejadian pada setiap rentang kedalaman.',
          'Explore counts at different depths.',
        ),
      'depthHist',
    ],
    [
      t('Telusuri setiap kejadian', 'Explore the records'),
      t(
        'Bandingkan periode dan wilayah, atau buka catatan asli USGS. Data historis ini tidak digunakan untuk memprediksi gempa.',
        'Compare periods and regions or open the original USGS records. Historical data are not a forecast.',
      ),
      '',
    ],
  ]
    .map(
      ([title, body, k], i) =>
        `<section class="essay"><div><small>0${i + 1} / 05 · SEISMONUSA</small><h2>${title}</h2><p>${body}</p>${i === 4 ? `<a class="primary" href="#/overview">${t('Jelajahi Dashboard', 'Explore Dashboard')} ${icon('ArrowRight')}</a>` : outline(i)}</div><div class="essay-art" data-photo="${i}">${k ? `<div class="mini"><canvas data-chart="${k}"></canvas></div>` : ''}</div></section>`,
    )
    .join('')}</div>`;
}
export function mountLanding() {
  const totals = counts(s.events, 'region', [0, 1, 2, 3, 4]);
  function activate(i) {
    s.active = i;
    const image = $$('.isle image')[i];
    if (!image.hasAttribute('href')) image.setAttribute('href', `assets/images/${i}.webp`);
    const index = $$('.ticks button')[i],
      ticks = $('.ticks');
    if (ticks.scrollWidth > ticks.clientWidth)
      ticks.scrollTo({
        left: index.offsetLeft - (ticks.clientWidth - index.offsetWidth) / 2,
        behavior: reduced() ? 'instant' : 'smooth',
      });
    for (const el of $$('[data-region]')) el.classList.toggle('active', +el.dataset.region === i);
    $('.ticks').style.setProperty('--index', i);
    $('#anchor').textContent = coord(anchors[i]);
    $('#anchor').title = t('Titik acuan wilayah', 'Regional anchor');
    $('#regional').textContent = regions()[i] + '  /  ' + num(totals[i]) + ' ' + t('gempa', 'events');
  }
  for (const el of $$('[data-region]')) {
    const i = +el.dataset.region;
    el.onpointerenter = (e) => {
      if (e.pointerType !== 'touch') activate(i);
    };
    el.onfocus = () => activate(i);
    el.onclick = () => {
      activate(i);
      story(i);
    };
  }
  activate(s.active ?? 2);
  listen(window, 'resize', () => activate(s.active));
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        target.classList.add('visible');
        const canvas = $('canvas', target);
        if (canvas) mountChart(canvas, canvas.dataset.chart, s.events, { filters: {}, landing: true });
        io.unobserve(target);
      }),
    { threshold: 0.12 },
  );
  const photos = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.style.backgroundImage = `url(assets/images/${target.dataset.photo}.webp)`;
        photos.unobserve(target);
      }
    },
    { rootMargin: '280px' },
  );
  $$('.essay-art').forEach((el) => photos.observe(el));
  s.clean.push(() => photos.disconnect());
  $$('.essay').forEach((el) => io.observe(el));
  s.clean.push(() => io.disconnect());
  $('.scroll-btn').onclick = () =>
    $('.essay').scrollIntoView({ behavior: reduced() ? 'instant' : 'smooth' });
  if (!read('intro', false) && !reduced()) intro();
}
let introTimer;
export function intro() {
  save('intro', true);
  const hero = $('.hero');
  if (!hero) return;
  clearTimeout(introTimer);
  $('.opening')?.remove();
  $('.skip-intro')?.remove();
  if (hero.classList.contains('draw')) {
    hero.classList.remove('draw');
    void hero.offsetWidth;
  }
  hero.classList.add('draw');
  hero.insertAdjacentHTML(
    'beforeend',
    `<div class="opening"><div>${signal()}<img src="assets/logo.svg" alt="">SeismoNusa</div></div><div class="skip-intro">${btn('skipIntro', t('Lewati intro', 'Skip intro'), 'SkipForward', 'soft')}</div>`,
  );
  const skip = () => {
    clearTimeout(introTimer);
    hero.classList.remove('draw');
    $('.opening', hero)?.remove();
    $('.skip-intro', hero)?.remove();
  };
  $('.skip-intro button').onclick = skip;
  introTimer = setTimeout(skip, reduced() ? 0 : 1500);
  s.clean.push(() => clearTimeout(introTimer));
}
function story(initial) {
  const d = $('dialog');
  d.className = 'story';
  d.setAttribute('aria-label', t('Cerita wilayah', 'Regional stories'));
  d.removeAttribute('aria-labelledby');
  d.innerHTML = `<div class="storyback">${btn('backStory', t('Kembali', 'Back'), 'ArrowLeft')}</div><div class="track">${regions()
    .map((name, i) => {
      const a = s.events.filter((e) => e.region === i),
        top = ranked(a)[0],
        m = describe(a, 'mag');
      return `<article style="--color:${colors[i]};color:${i === 3 ? '#201b13' : 'white'}"><div class="picture"><span>${photos[i][0]} · ${photos[i][1]}</span><b>${icon('MoveHorizontal', 30)}</b></div>
<div class="storytext"><div class="row"><small>0${i + 1} / 05 · ${periodTitle()}</small>${outline(i)}</div><h2>${name}</h2>
<div class="storydata">${[
        [counter(a.length), t('Kejadian', 'Events')],
        ['M ' + mag(m.max), t('Maksimum', 'Maximum')],
        ['M ' + num(m.mean, 2), t('Rata-rata', 'Average')],
        [num(describe(a, 'depth').median, 1) + ' km', t('Median kedalaman', 'Median depth')],
      ]
        .map(([v, l]) => `<div>${v}<small>${l}</small></div>`)
        .join('')}</div>
<div class="storyplot"><canvas></canvas></div>
<p>${t('Kelompok kedalaman dominan', 'Dominant depth group')} · ${peak(a, 'dc')
        .map((k) => depths()[k])
        .join(', ')}. ${t('Gempa terkuat', 'Strongest event')} · ${esc(top.place)} (${top.date} UTC).</p>
<div class="row">${btn('exploreRegion:' + i, t('Jelajahi wilayah', 'Explore region'), 'ArrowUpRight', 'soft')}${btn('analyseRegion:' + i, t('Analisis', 'Analytics'), 'ChartLine')}</div></div></article>`;
    })
    .join(
      '',
    )}</div><div class="storynav"><progress max="5"></progress>${btn('prevStory', t('Sebelumnya', 'Previous'), 'ChevronLeft', 'only')}${btn('nextStory', t('Berikutnya', 'Next'), 'ChevronRight', 'only')}</div>`;
  d.showModal();
  $('.stage').classList.add('away');
  const track = $('.track'),
    articles = $$('article', track),
    plots = [];
  let index = initial,
    drag;
  function slide(n) {
    index = Math.max(0, Math.min(n, 4));
    track.style.transition = '';
    track.style.transform = `translateX(${-100 * index}%)`;
    articles.forEach((a, i) => (a.inert = index !== i));
    $$('.ticks button')[index].onfocus();
    $('progress', d).value = index + 1;
    $('[data-act=prevStory]').disabled = !index;
    $('[data-act=nextStory]').disabled = index === 4;
    for (let i = Math.max(0, index - 1); i <= Math.min(4, index + 1); i++) {
      const pic = $('.picture', articles[i]);
      if (!pic.style.backgroundImage) pic.style.backgroundImage = `url(assets/images/${i}.webp)`;
    }
    const el = articles[index];
    el.scrollTop = 0;
    $('.storytext', el).scrollTop = 0;
    if (!plots[index])
      plots[index] = mountChart(
        $('canvas', el),
        'monthly',
        s.events.filter((e) => e.region === index),
        { filters: {}, story: true },
      );
  }
  $('[data-act=prevStory]').onclick = () => slide(index - 1);
  $('[data-act=nextStory]').onclick = () => slide(index + 1);
  $('[data-act=backStory]').onclick = () => d.close();
  d.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') slide(index + (e.key === 'ArrowLeft' ? -1 : 1));
  };
  track.onpointerdown = (e) => {
    if (e.target.closest('button,canvas')) return;
    drag = [e.clientX, performance.now()];
    track.setPointerCapture(e.pointerId);
    track.classList.add('drag');
  };
  track.onpointermove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag[0];
    track.style.transition = 'none';
    track.style.transform = `translateX(calc(${-index * 100}% + ${dx * ((!index && dx > 0) || (index === 4 && dx < 0) ? 0.2 : 1)}px))`;
  };
  track.onpointerup = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag[0];
    slide(
      index -
        (Math.abs(dx) > Math.min(100, track.clientWidth * 0.18) ||
        (Math.abs(dx) > 28 && Math.abs(dx) / (performance.now() - drag[1]) > 0.45)
          ? Math.sign(dx)
          : 0),
    );
    drag = null;
    track.classList.remove('drag');
  };
  track.onpointercancel = () => {
    drag = null;
    track.classList.remove('drag');
    slide(index);
  };
  d.onclose = () => {
    plots.forEach((p) => p?.destroy());
    $('.stage')?.classList.remove('away');
    d.onkeydown = null;
    d.onclose = null;
    d.setAttribute('aria-labelledby', 'dialogTitle');
    d.removeAttribute('aria-label');
    d.innerHTML = '';
    const back = $$('.ticks button')[index];
    back?.focus({ preventScroll: true });
    back?.onfocus?.();
  };
  slide(index);
  animateStories();
  function animateStories() {
    articles.forEach((el) => animate(el));
  }
}
