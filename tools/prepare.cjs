// Run after fetching ne_10m_admin_1_states_provinces.geojson to tools/cache/admin.json
const fs = require('node:fs'),
  clip = require('polygon-clipping'),
  topo = require('topojson-client'),
  esbuild = require('esbuild');
const pkg = require('../package.json');
const adm = require('./cache/admin.json').features.filter((f) => f.properties.adm0_a3 === 'IDN');
const groups = [
  'AC SU SB RI KR JA SS BB BE LA',
  'BT JK JB JT YO JI BA NB NT',
  'KB KT KS KI',
  'SA GO ST SR SN SG',
  'MA MU PB PA',
];
const features = groups.map((codes, id) => {
  const list = adm.filter((f) => codes.split(' ').includes(f.properties.iso_3166_2.slice(3)));
  console.log(
    id,
    list.map((f) => f.properties.name),
  );
  const coordinates = clip.union(...list.map((x) => x.geometry.coordinates));
  return { type: 'Feature', id, properties: { codes }, geometry: { type: 'MultiPolygon', coordinates } };
});
fs.writeFileSync(
  'data/regions.geojson',
  JSON.stringify({ type: 'FeatureCollection', features }, (_, v) =>
    typeof v === 'number' ? +v.toFixed(5) : v,
  ),
);
const earth = require('world-atlas/land-110m.json');
fs.writeFileSync(
  'data/world.json',
  JSON.stringify(topo.feature(earth, earth.objects.land).features[0].geometry.coordinates, (_, v) =>
    typeof v === 'number' ? +v.toFixed(2) : v,
  ),
);
for (const [file, target] of [
  ['chart.js/dist/chart.umd.js', 'vendor/chart.js'],
  [
    '@fontsource-variable/source-sans-3/files/source-sans-3-latin-wght-normal.woff2',
    'assets/fonts/source.woff2',
  ],
  ['@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2', 'assets/fonts/plex.woff2'],
])
  fs.copyFileSync('node_modules/' + file, target);
for (const [key, contents] of Object.entries({
  geo: "export {booleanPointInPolygon as pip} from '@turf/boolean-point-in-polygon';export {distance} from '@turf/distance'",
  zip: "export {zipSync,strToU8} from 'fflate'",
  three:
    "export {Scene, Color, WebGLRenderer, PerspectiveCamera, SphereGeometry, MeshBasicMaterial, Mesh, Vector3, CanvasTexture, PlaneGeometry, InstancedMesh, Object3D, Raycaster, BufferGeometry, LineBasicMaterial, LineSegments, DoubleSide, SRGBColorSpace} from 'three';export {OrbitControls} from 'three/addons/controls/OrbitControls.js'",
}))
  esbuild.buildSync({
    stdin: { contents, resolveDir: process.cwd() },
    bundle: true,
    format: 'esm',
    minify: true,
    outfile: 'vendor/' + key + '.js',
  });
const icons = require('lucide'),
  list =
    'Activity ArrowUpRight ArrowRight ArrowLeft ArrowDown ArrowUp Globe Languages Sun Moon Menu X Settings Search SlidersHorizontal Bookmark BookMarked Map MapPin MapPinned MapPinned Plus Minus Check CheckCheck CircleHelp ChevronLeft ChevronRight ChevronDown ChevronsUpDown ChevronUp ChevronsLeft ChevronsRight Maximize Minimize Maximize2 Expand Shrink Layers Clock Compass ChartNoAxesCombined ChartColumn ChartLine LayoutDashboard FileText Download RotateCcw Share2 Copy Table2 Database ExternalLink Save Pencil Trash2 Columns3 GripVertical Filter List Star LocateFixed Crosshair MousePointer2 ZoomIn ZoomOut Info Calendar CalendarDays Circle Play Pause SkipBack SkipForward Repeat Ruler Pentagon Square CircleDot Box Scan Eye EyeOff Move MoreHorizontal GitCompareArrows Waypoints Earth PanelLeft PanelRight SlidersVertical ChartPie Mountain Waves Printer Camera BookOpen Keyboard RefreshCw Navigation Target Undo2 CornerDownRight MapPinCheck Ellipsis History Timer Focus MoveHorizontal Ratio PanelTop ScanLine AlignLeft'.split(
      ' ',
    );
fs.writeFileSync(
  'vendor/icons.js',
  'export default ' +
    JSON.stringify(
      Object.fromEntries(
        list.map((name) => [
          name,
          icons[name][2]
            .map(
              ([k, o]) =>
                '<' +
                k +
                ' ' +
                Object.entries(o)
                  .map(([a, v]) => a + '="' + v + '"')
                  .join(' ') +
                '/>',
            )
            .join(''),
        ]),
      ),
    ),
);
let licenses = '';
for (const name of Object.keys(pkg.devDependencies).concat([
  '@turf/helpers',
  '@turf/invariant',
  '@kurkle/color',
  'point-in-polygon-hao',
  'robust-predicates',
])) {
  const dir = 'node_modules/' + name;
  if (!fs.existsSync(dir)) continue;
  const file = fs.readdirSync(dir).find((n) => /^licen[sc]e/i.test(n));
  if (file) licenses += '\n---- ' + name + ' ----\n' + fs.readFileSync(dir + '/' + file, 'utf8');
}
fs.writeFileSync('vendor/LICENSES.txt', licenses);
