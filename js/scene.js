import * as T from '../vendor/three.js';
import { s, $, t, mag, num, png, reduced } from './core.js';
import { color } from './map.js';
const rad = Math.PI / 180;
const globe = ([x, y], r = 1) =>
  new T.Vector3(
    Math.sin((x - 118) * rad) * Math.cos(y * rad) * r,
    Math.sin(y * rad) * r,
    Math.cos((x - 118) * rad) * Math.cos(y * rad) * r,
  );
export async function scene(canvas, arr, cfg) {
  const flat = cfg.mode === 'depth',
    dark =
      cfg.base === 'dark' || (cfg.base === 'atlas' && document.documentElement.dataset.theme === 'dark');
  const world = flat ? null : await fetch('./data/world.json').then((r) => r.json());
  if (!canvas.isConnected) return;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(40, 1, 0.003, 100),
    render = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  render.setPixelRatio(Math.min(2, devicePixelRatio));
  scene.background = new T.Color(dark ? 0x101b20 : 0xf2ede1);
  const ctl = new T.OrbitControls(cam, canvas);
  ctl.enableDamping = !reduced();
  ctl.enablePan = flat;
  ctl.minDistance = flat ? 0.08 : 1.04;
  ctl.maxDistance = flat ? 8 : 5;
  ctl.autoRotateSpeed = 0.45;
  const tex = document.createElement('canvas');
  tex.width = flat ? 2048 : 4096;
  tex.height = flat ? 854 : 2048;
  const c = tex.getContext('2d'),
    cw = tex.width,
    ch = tex.height;
  c.fillStyle = dark ? '#183643' : '#cbded9';
  c.fillRect(0, 0, cw, ch);
  const paint = (xy) =>
    flat
      ? [((xy[0] - 94) * cw) / 48, ((8 - xy[1]) * ch) / 20]
      : [(((xy[0] - 118 + 540) % 360) / 360) * cw, ((90 - xy[1]) * ch) / 180];
  c.strokeStyle = dark ? '#426567' : '#94aba8';
  c.lineWidth = 1;
  for (let x = 0; x < cw; x += cw / (flat ? 12 : 36)) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, ch);
    c.stroke();
  }
  for (let y = 0; y < ch; y += ch / (flat ? 5 : 18)) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(cw, y);
    c.stroke();
  }
  function land(multipoly, fill) {
    c.fillStyle = fill;
    c.strokeStyle = dark ? '#adc7ad' : '#646f52';
    c.lineWidth = flat ? 1.7 : 0.7;
    for (const rings of multipoly) {
      for (const offset of [0, -cw, cw]) {
        c.beginPath();
        for (const ring of rings) {
          let prev;
          ring.forEach((p) => {
            let [x, y] = paint(p);
            if (prev != null) x += Math.round((prev - x) / cw) * cw;
            prev = x;
            c.lineTo(x + offset, y);
          });
          c.closePath();
        }
        c.fill('evenodd');
        c.stroke();
      }
    }
  }
  if (world) land(world, dark ? '#466051' : '#d9d3b6');
  s.geo.features.forEach((f) =>
    land(f.geometry.coordinates, dark ? '#81a481' : cfg.base === 'terrain' ? '#90a06a' : '#eee4b9'),
  );
  c.font = (flat ? '26' : '10') + 'px Plex';
  c.fillStyle = dark ? 'white' : '#182d24';
  c.textAlign = 'center';
  for (const [name, x, y] of [
    ['Sumatra', 101, -1],
    ['Kalimantan', 114, 0],
    ['Papua', 137, -4],
    ['Jawa', 111, -7],
    ['Sulawesi', 121, -2],
  ])
    c.fillText(name, ...paint([x, y]));
  const texture = new T.CanvasTexture(tex);
  texture.colorSpace = T.SRGBColorSpace;
  const surface = new T.Mesh(
    flat ? new T.PlaneGeometry(2, 20 / 24) : new T.SphereGeometry(1, 144, 96),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: flat,
      opacity: flat ? 0.52 : 1,
      depthWrite: !flat,
      side: T.DoubleSide,
    }),
  );
  if (flat) surface.rotation.x = -Math.PI / 2;
  else surface.rotation.y = -Math.PI / 2;
  scene.add(surface);
  const points = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 8),
    new T.MeshBasicMaterial(),
    Math.max(1, arr.length),
  );
  points.frustumCulled = false;
  scene.add(points);
  const guides = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color: dark ? 0xcab38c : 0x5f5b49, transparent: true, opacity: 0.18 }),
  );
  if (flat) scene.add(guides);
  const dummy = new T.Object3D();
  let active = arr,
    zoomAt,
    anim,
    dead,
    selected = cfg.selected;
  function saveCamera() {
    cfg.view?.([...cam.position.toArray(), ...ctl.target.toArray()].map((v) => +v.toFixed(6)));
  }
  function set(a) {
    active = a;
    if (flat && $('[name=section]').checked) {
      const lat = Number($('[name=latitude]').value);
      a = a.filter((e) => Math.abs(e.lat - lat) <= 0.5);
      $('#sliceText').textContent = lat + '° ± 0.5° · ' + a.length;
    }
    points.count = a.length;
    points.userData.visible = a;
    const vertices = [];
    const exaggeration = flat ? Number($('[name=factor]').value) : 1;
    a.forEach((e, i) => {
      const p = flat
        ? new T.Vector3(
            (e.lon - 118) / 24,
            (-e.depth * exaggeration) / (111.195 * 24),
            (-e.lat - 2) / 24,
          )
        : globe(e.xy, 1.002);
      dummy.position.copy(p);
      dummy.scale.setScalar(
        (0.0028 + (e.mag - 4.5) * 0.0023) * (flat ? 1.7 : 1) * (e.id === selected ? 2 : 1),
      );
      dummy.updateMatrix();
      points.setMatrixAt(i, dummy.matrix);
      points.setColorAt(
        i,
        new T.Color(e.id === selected ? '#fad62f' : color(e, flat ? 'dc' : cfg.color)),
      );
      if (flat) vertices.push(p, new T.Vector3(p.x, 0, p.z));
    });
    points.instanceMatrix.needsUpdate = true;
    if (points.instanceColor) points.instanceColor.needsUpdate = true;
    points.computeBoundingSphere();
    if (flat) {
      guides.geometry.dispose();
      guides.geometry = new T.BufferGeometry().setFromPoints(vertices);
    }
    draw();
  }
  function draw() {
    if (!dead) render.render(scene, cam);
  }
  function resize() {
    cam.aspect = canvas.clientWidth / (canvas.clientHeight || 1);
    cam.updateProjectionMatrix();
    render.setSize(canvas.clientWidth, canvas.clientHeight, false);
    draw();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  function reset() {
    zoomAt = null;
    ctl.target.set(0, 0, 0);
    const adj = Math.max(1, 1.5 / cam.aspect);
    cam.position.copy(
      flat
        ? new T.Vector3(0.15, 1.1, 1.6).multiplyScalar(adj)
        : globe([118, -2], Math.min(4, 1 + 0.85 * adj)),
    );
    ctl.update();
  }
  function fly(x, y, z) {
    const target = flat ? new T.Vector3((x - 118) / 24, 0, (-y - 2) / 24) : new T.Vector3();
    zoomAt = {
      time: performance.now(),
      pos: cam.position.clone(),
      look: ctl.target.clone(),
      target,
      end: flat ? target.clone().add(new T.Vector3(0, 0.45, 0.6)) : globe([x, y], 1 + 1 / z),
    };
    schedule();
  }
  const ray = new T.Raycaster(),
    tip = $('.tooltip', canvas.parentElement);
  function hit(e) {
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(
      { x: ((e.clientX - b.left) / b.width) * 2 - 1, y: 1 - ((e.clientY - b.top) / b.height) * 2 },
      cam,
    );
    const obj = ray.intersectObject(points)[0];
    if (!obj || (!flat && obj.distance > ray.intersectObject(surface)[0]?.distance)) return;
    return points.userData.visible[obj.instanceId];
  }
  let origin;
  canvas.addEventListener('pointerdown', (e) => {
    origin = [e.clientX, e.clientY];
    zoomAt = null;
  });
  canvas.onpointermove = (e) => {
    if (e.buttons) return;
    const v = hit(e);
    tip.hidden = !v;
    if (v) {
      tip.style.left = Math.min(e.offsetX, canvas.clientWidth - 215) + 'px';
      tip.style.top = Math.max(0, e.offsetY - 80) + 'px';
      tip.textContent = 'M ' + mag(v.mag) + ' · ' + v.depth + ' km · ' + v.place;
    }
  };
  canvas.onpointerup = (e) => {
    if (!origin || Math.hypot(e.clientX - origin[0], e.clientY - origin[1]) > 5) return;
    const v = hit(e);
    if (v) {
      selected = v.id;
      s.params.event = v.id;
      set(active);
      fly(...v.xy, 6);
      s.event(v.id);
    }
  };
  $('[name=orbit]').onchange = (e) => {
    ctl.autoRotate = e.target.checked;
    if (ctl.autoRotate) schedule();
  };
  if (flat) {
    const slice = $('[name=section]');
    function section() {
      const enabled = slice.checked;
      $('[name=latitude]').disabled = !enabled;
      const lat = Number($('[name=latitude]').value);
      $('#sliceText').textContent = enabled
        ? lat + '° ± 0.5° · ' + active.filter((e) => Math.abs(e.lat - lat) <= 0.5).length
        : '';
      if (enabled) {
        zoomAt = null;
        cam.position.set(0, -0.18, 2.4);
        ctl.target.set(0, -0.18, 0);
        ctl.update();
      } else reset();
      set(active);
    }
    slice.onchange = section;
    $('[name=latitude]').oninput = section;
    $('[name=guides]').onchange = (e) => {
      guides.visible = e.target.checked;
      draw();
    };
    $('[name=factor]').onchange = () => set(active);
  }
  // Let OrbitControls wake the camera only while it is moving.
  function schedule() {
    if (!dead && anim == null) anim = requestAnimationFrame(frame);
  }
  ctl.addEventListener('change', () => {
    draw();
    if (ctl.enableDamping) schedule();
  });
  reset();
  if (cfg.viewpoint) {
    cam.position.fromArray(cfg.viewpoint);
    ctl.target.fromArray(cfg.viewpoint, 3);
    ctl.update();
  }
  ctl.addEventListener('end', saveCamera);
  set(arr);
  function frame(now) {
    if (dead) return;
    anim = null;
    if (zoomAt) {
      const { time, pos, look, target, end } = zoomAt,
        p = reduced() ? 1 : Math.min(1, Math.max(0, (now - time) / 900)),
        k = 1 - (1 - p) ** 3;
      cam.position.lerpVectors(pos, end, k);
      ctl.target.lerpVectors(look, target, k);
      if (!flat) cam.position.setLength(pos.length() * (1 - k) + end.length() * k);
      if (p === 1) {
        zoomAt = null;
        saveCamera();
      }
    }
    ctl.update();
    if (zoomAt || ctl.autoRotate) schedule();
  }
  return {
    records: () => points.userData.visible,
    set,
    fly,
    reset: () => {
      reset();
      saveCamera();
    },
    zoom: (f) => {
      const delta = cam.position.clone().sub(ctl.target);
      cam.position.copy(ctl.target).add(delta.multiplyScalar(1 / f));
      ctl.update();
      saveCamera();
    },
    capture: () => {
      draw();
      png(canvas, cfg.mode);
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(anim);
      ro.disconnect();
      ctl.dispose();
      texture.dispose();
      for (const o of [surface, guides, points]) {
        o.geometry.dispose();
        o.material.dispose();
      }
      points.dispose();
      render.dispose();
      render.forceContextLoss();
    },
  };
}
