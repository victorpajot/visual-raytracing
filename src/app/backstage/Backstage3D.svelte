<script lang="ts">
  /**
   * Vue coulisses 3D : la scène, la caméra du livre (œil, viewport, grille de pixels),
   * et les chemins des samples du pixel inspecté. Tout est dessiné à partir des mêmes
   * données que le rendu (cameraGeometry, chemins rejoués par le moteur de référence).
   */
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { isSphere, type Scene, type SpherePrim, type Vec3Tuple } from '../../engine/scene';
  import { compileTexture } from '../../engine/textures';
  import { Vec3 } from '../../engine/vec3';
  import { cameraGeometry } from '../../engine/camera';
  import { compileMaterial, compileQuad, compileScene, getRay, hitWorld, primBox, sceneBvh, traceSample } from '../../engine/cpu/tracer';
  import { Rng, sampleSeed } from '../../engine/rng';
    import type { Inspection } from '../inspector';

  let {
    scene,
    inspection,
    renderWidth,
    raysPercent = 0,
    frameLookat = false,
    frameScene = false,
    boxes = false,
    layers = { camera: true, bounces: false, sky: false, normals: false },
  }: {
    scene: Scene;
    inspection: Inspection | null;
    renderWidth: number;
    /** Part des pixels dont le rayon est dessiné, en % (100 = un rayon par pixel, 0 = aucun). */
    raysPercent?: number;
    /** Centre la vue sur le point visé, et la recule : une scène qui s'étend loin autour (étape 12). */
    frameLookat?: boolean;
    /** Centre la vue entre la caméra et le milieu des objets : une pièce, derrière le point visé (étape 18). */
    frameScene?: boolean;
    /** Dessine les boîtes des premiers étages du BVH. */
    boxes?: boolean;
    /** Familles de rayons affichées : caméra, rebonds (GI), segments qui atteignent le ciel, normales aux points touchés. */
    layers?: { camera: boolean; bounces: boolean; sky: boolean; normals?: boolean };
  } = $props();

  let host: HTMLDivElement;
  /** Plafond de rayons primaires dessinés : au-delà, la vue n'est plus lisible et le rejeu des chemins devient lent. */
  const MAX_PRIMARY_RAYS = 4096;
  /** Plafond quand on dessine aussi les chemins (rebonds et ciel) : un chemin coûte jusqu'à max_depth rayons. */
  const MAX_PATH_RAYS = 400;
  /** Couleurs des familles de rayons (reprises dans la légende de StepView). */
  const BOUNCE = [1, 0.66, 0.3];
  const SKY = [0.56, 0.83, 1];
  const v3 = (v: Vec3) => new THREE.Vector3(v.x, v.y, v.z);

  /**
   * La couleur d'un rayon de path tracing à l'écran : ce qu'il rapporte, jamais tout à fait noir,
   * sinon un rayon qui ne rapporte rien disparaîtrait du dessin alors qu'il existe.
   */
  const shown = (c: readonly number[]): number[] => c.map((x) => Math.max(0.14, Math.min(1, x)));

  /** La normale peinte, comme dans le rendu de l'étape 4 : (n + 1) / 2. */
  const paintedNormal = (nrm: Vec3): [number, number, number] => [0.5 * (nrm.x + 1), 0.5 * (nrm.y + 1), 0.5 * (nrm.z + 1)];
  /** Longueur dessinée d'une normale : un quart du plus petit objet (le sol, immense, ne compte pas). */
  function normalLength(scene: Scene) {
    const radii = scene.prims.filter(isSphere).filter((p) => p.radius <= 100).map((p) => p.radius);
    return Math.max(0.3, 0.25 * (radii.length ? Math.min(...radii) : 1));
  }
  /** Une petite flèche (tube + cône) au point touché, dans la direction de la normale, de sa couleur peinte. */
  function normalArrow(group: THREE.Group, p: Vec3, nrm: Vec3, len: number) {
    const [r, g, b] = paintedNormal(nrm);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
    const A = v3(p);
    const dir = v3(nrm).normalize();
    const shaft = len * 0.7;
    const rad = len * 0.035;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, shaft, 8, 1, true), mat);
    tube.position.copy(A).addScaledVector(dir, shaft / 2);
    tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(rad * 3, len * 0.3, 10), mat);
    cone.position.copy(A).addScaledVector(dir, shaft + len * 0.15);
    cone.quaternion.copy(tube.quaternion);
    group.add(tube, cone);
  }

  let renderer: THREE.WebGLRenderer;
  let camera3: THREE.PerspectiveCamera;
  let controls: OrbitControls;
  const world = new THREE.Scene();
  const sceneGroup = new THREE.Group();
  const cameraGroup = new THREE.Group();
  const pathGroup = new THREE.Group();
  world.add(sceneGroup, cameraGroup, pathGroup);
  world.add(new THREE.HemisphereLight(0xdfeaff, 0x404040, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.2);
  sun.position.set(5, 10, 4);
  world.add(sun);

  function disposeGroup(g: THREE.Group) {
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach((mat) => {
        (mat as THREE.MeshStandardMaterial).map?.dispose();
        mat.dispose();
      });
    });
    g.clear();
  }

  function materialColor(scene: Scene, path: string): THREE.Color {
    const m = scene.materials[path];
    if (m.type === 'dielectric') return new THREE.Color(0.85, 0.92, 1);
    // La couleur à plat du shader (la somme des poids de ses lobes) : l'albedo pour les matériaux du livre.
    const flat = compileMaterial(m, { diffuse: 'lambert' }).flat;
    // Une lampe dépasse 1 : sa couleur, ramenée sous 1.
    const k = 1 / Math.max(1, flat.x, flat.y, flat.z);
    return new THREE.Color(flat.x * k, flat.y * k, flat.z * k);
  }

  function textureAt(scene: Scene, path: string) {
    const m = scene.materials[path];
    return 'texture' in m ? m.texture : undefined;
  }
  /** La texture d'une sphère, calculée sur une grille (u, v) : la SphereGeometry de Three.js a les mêmes coordonnées que le livre. */
  function bakeTexture(scene: Scene, p: SpherePrim): THREE.DataTexture {
    const W = 512, H = 256, data = new Uint8Array(W * H * 4).fill(255);
    const value = compileTexture(textureAt(scene, p['material:binding'])!), c = Vec3.fromArray(p['xformOp:translate']);
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const u = (i + 0.5) / W, v = (j + 0.5) / H, th = v * Math.PI, ph = u * 2 * Math.PI;
        const n = new Vec3(-Math.cos(ph) * Math.sin(th), -Math.cos(th), Math.sin(ph) * Math.sin(th));
        const [r, g, b] = value(u, v, c.add(n.scale(p.radius))).toArray();
        data.set([r, g, b].map((x) => 255 * Math.sqrt(x)), 4 * (j * W + i));
      }
    const map = new THREE.DataTexture(data, W, H);
    map.colorSpace = THREE.SRGBColorSpace;
    map.minFilter = map.magFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    return map;
  }

  function sceneCentre(scene: Scene): Vec3 {
    const boxes = scene.prims.filter((p) => !(isSphere(p) && p.radius > 100)).map(primBox);
    return boxes.length ? boxes.map((b) => b.min.add(b.max).scale(0.5 / boxes.length)).reduce((a, b) => a.add(b)) : Vec3.zero;
  }

  /** Les objets, en raster simple : une sphère instanciée par prim. */
  function buildScene(scene: Scene) {
    disposeGroup(sceneGroup);
    const geo = new THREE.SphereGeometry(1, 32, 16);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0 });
    const spheres = scene.prims.filter(isSphere);
    // Le centre de la scène : la face d'un quad tournée vers lui est pleine, l'autre transparente. On voit ainsi
    // l'intérieur d'une pièce sans que ses murs le cachent.
    const centre = sceneCentre(scene);
    // Les quads (ou triangles, ou disques) : leur contour, visible des deux côtés.
    for (const p of scene.prims) {
      if (p.type !== 'Quad') continue;
      const at = (a: number, b: number): Vec3Tuple => [0, 1, 2].map((k) => p.corner[k] + a * p.u[k] + b * p.v[k]) as Vec3Tuple;
      const g = new THREE.BufferGeometry();
      const outline: [number, number][] =
        p.shape === 'triangle' ? [[0, 0], [1, 0], [0, 1]]
          : p.shape === 'disk' ? Array.from({ length: 48 }, (_, k) => [0.5 + 0.5 * Math.cos((k * Math.PI) / 24), 0.5 + 0.5 * Math.sin((k * Math.PI) / 24)])
            : [[0, 0], [1, 0], [1, 1], [0, 1]];
      g.setAttribute('position', new THREE.Float32BufferAttribute(outline.flatMap(([a, b]) => at(a, b)), 3));
      g.setIndex(outline.slice(2).flatMap((_, k) => [0, k + 1, k + 2]));
      g.computeVertexNormals();
      const q = compileQuad(p), inward = q.normal.x * centre.x + q.normal.y * centre.y + q.normal.z * centre.z >= q.D;
      const lit = scene.materials[p['material:binding']].type === 'light';
      const look = (side: THREE.Side, extra: object) => {
        const color = materialColor(scene, p['material:binding']);
        return lit ? new THREE.MeshBasicMaterial({ color, side, ...extra }) : new THREE.MeshStandardMaterial({ color, roughness: 0.9, side, ...extra });
      };
      sceneGroup.add(
        new THREE.Mesh(g, look(inward ? THREE.FrontSide : THREE.BackSide, {})),
        new THREE.Mesh(g, look(inward ? THREE.BackSide : THREE.FrontSide, { transparent: true, opacity: lit ? 0.6 : 0.14, depthWrite: false })),
      );
    }
    // Les boîtes, avec la transformation de leur instance.
    for (const p of scene.prims) {
      if (p.type !== 'Box') continue;
      const [w, h, d] = [0, 1, 2].map((k) => p.max[k] - p.min[k]);
      const g = new THREE.BoxGeometry(w, h, d).translate(p.min[0] + w / 2, p.min[1] + h / 2, p.min[2] + d / 2);
      const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: materialColor(scene, p['material:binding']), roughness: 0.9, ...(p.density ? { transparent: true, opacity: 0.4, depthWrite: false } : {}) }));
      mesh.rotation.y = ((p['xformOp:rotateY'] ?? 0) * Math.PI) / 180;
      mesh.position.set(...(p['xformOp:translate'] ?? [0, 0, 0]));
      sceneGroup.add(mesh);
    }
    // Un volume sphérique : transparent, comme une boîte de fumée. Une brume qui contient la scène ne se dessine pas.
    for (const p of spheres) {
      if (!p.density || p.radius > 100) continue;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(p.radius, 48, 24), new THREE.MeshStandardMaterial({ color: materialColor(scene, p['material:binding']), roughness: 0.9, transparent: true, opacity: 0.4, depthWrite: false }));
      ball.position.set(...p['xformOp:translate']);
      sceneGroup.add(ball);
    }
    const big = spheres.filter((p) => p.radius > 100 && !p.density);
    // Une sphère à texture a son propre maillage : la texture, évaluée une fois pour toutes sur sa surface.
    const painted = spheres.filter((p) => p.radius <= 100 && textureAt(scene, p['material:binding']));
    const small = spheres.filter((p) => p.radius <= 100 && !p.density && !painted.includes(p));
    for (const p of painted) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(p.radius, 64, 32), new THREE.MeshStandardMaterial({ map: bakeTexture(scene, p), roughness: 0.8 }));
      ball.position.set(...p['xformOp:translate']);
      sceneGroup.add(ball);
    }
    const inst = new THREE.InstancedMesh(geo, mat, small.length);
    const m4 = new THREE.Matrix4();
    small.forEach((p, k) => {
      m4.makeScale(p.radius, p.radius, p.radius).setPosition(...p['xformOp:translate']);
      inst.setMatrixAt(k, m4);
      inst.setColorAt(k, materialColor(scene, p['material:binding']));
    });
    sceneGroup.add(inst);
    if (boxes) {
      // Les six premiers étages, de plus en plus discrets. Une boîte qui contient le sol n'a pas de bord visible.
      const levels = 6;
      for (const node of sceneBvh(scene)) {
        const size = node.box.max.sub(node.box.min);
        if (node.depth > levels || Math.max(size.x, size.y, size.z) > 100) continue;
        const shade = 1 - node.depth / (levels + 2);
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(size.x, size.y, size.z)),
          new THREE.LineBasicMaterial({ color: 0x8fd3ff, transparent: true, opacity: 0.25 + 0.75 * shade * shade }),
        );
        edges.position.copy(v3(node.box.min.add(node.box.max).scale(0.5)));
        sceneGroup.add(edges);
      }
    }
    // Une sphère en mouvement : sa position à l'instant 0, et en transparence celle de l'instant 1.
    const moving = small.filter((p) => p['xformOp:translate:end']);
    if (moving.length) {
      const ghost = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.8, transparent: true, opacity: 0.35, depthWrite: false }), moving.length);
      moving.forEach((p, k) => {
        m4.makeScale(p.radius, p.radius, p.radius).setPosition(...p['xformOp:translate:end']!);
        ghost.setMatrixAt(k, m4);
        ghost.setColorAt(k, materialColor(scene, p['material:binding']));
      });
      sceneGroup.add(ghost);
    }
    // Sols « sphère géante » du livre : dessinés comme un disque pour rester lisibles.
    // Étape 4 : de la couleur de sa normale peinte (vers le haut → vert clair), comme dans le rendu.
    const paintNormals = scene.render.integrator === 'normals';
    for (const p of big) {
      const [x, y, z] = p['xformOp:translate'];
      const disk = new THREE.Mesh(
        new THREE.CircleGeometry(40, 64),
        new THREE.MeshStandardMaterial({
          color: paintNormals ? new THREE.Color(0.5, 1, 0.5) : materialColor(scene, p['material:binding']),
          roughness: 1,
          transparent: true,
          opacity: paintNormals ? 0.35 : 0.45,
        }),
      );
      disk.rotation.x = -Math.PI / 2;
      disk.position.set(x, y + p.radius, z);
      sceneGroup.add(disk);
    }
  }

  /** La caméra du livre : œil, viewport sur le plan de mise au point, grille de pixels. */
  function buildCamera(scene: Scene, width: number) {
    disposeGroup(cameraGroup);
    const cam = cameraGeometry({ ...scene.camera, imageWidth: width });
    const eye = v3(cam.center);
    const ul = v3(cam.viewportUpperLeft);
    const du = v3(cam.pixelDeltaU);
    const dv = v3(cam.pixelDeltaV);
    const W = cam.imageWidth,
      H = cam.imageHeight;
    const corner = (a: number, b: number) => ul.clone().addScaledVector(du, a).addScaledVector(dv, b);
    const corners = [corner(0, 0), corner(W, 0), corner(W, H), corner(0, H)];

    // Le capteur (viewport) en ciel, comme dans les textes et les schémas ; l'œil reste en or.
    const lineMat = new THREE.LineBasicMaterial({ color: 0x8fd3ff });
    // Pyramide de vision.
    const pyr: THREE.Vector3[] = [];
    corners.forEach((c, k) => pyr.push(eye, c, c, corners[(k + 1) % 4]));
    cameraGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pyr), lineMat));

    // Grille de pixels : toutes les lignes si l'image est petite, sinon une sur k.
    const maxLines = 48;
    const ku = Math.max(1, Math.ceil(W / maxLines));
    const kv = Math.max(1, Math.ceil(H / maxLines));
    const grid: THREE.Vector3[] = [];
    for (let a = 0; a <= W; a += ku) grid.push(corner(a, 0), corner(a, H));
    for (let b = 0; b <= H; b += kv) grid.push(corner(0, b), corner(W, b));
    cameraGroup.add(
      new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(grid),
        new THREE.LineBasicMaterial({ color: 0x8fd3ff, transparent: true, opacity: 0.25 }),
      ),
    );
    // Rayons primaires : un pixel sur k dans chaque direction, de sorte que la part de pixels dessinés
    // soit raysPercent (100 % = un rayon par pixel, 25 % = un pixel sur deux en largeur et en hauteur).
    // Un rayon qui touche un objet s'arrête sur sa surface et prend sa couleur ; les autres continuent,
    // colorés par le fond qu'ils voient.
    if (raysPercent > 0 && (layers.camera || layers.bounces || layers.sky || layers.normals)) {
      const cs = compileScene({ ...scene, camera: { ...scene.camera, imageWidth: width } });
      // Path tracing : un rayon caméra prend la couleur que son premier sample rapporte, pas celle
      // de la surface touchée (une sphère grise mate renvoie du ciel, pas du gris).
      const isPath = (scene.render.integrator ?? 'path') === 'path';
      // Étape 4 : le rendu peint la normale, les rayons prennent la même couleur.
      const paintNormals = scene.render.integrator === 'normals';
      const nLen = normalLength(scene);
      const tMin = scene.render.tMin;
      const cap = isPath && (layers.bounces || layers.sky) ? MAX_PATH_RAYS : MAX_PRIMARY_RAYS;
      const share = Math.min(raysPercent / 100, cap / (W * H));
      const k = Math.sqrt(share);
      const cols = Math.max(1, Math.min(W, Math.round(W * k)));
      const rows = Math.max(1, Math.min(H, Math.round(H * k)));
      const pos: number[] = [];
      const col: number[] = [];
      // Longueur dessinée des rayons sans impact : un peu au-delà du viewport et des objets.
      const far = Math.max(0, ...cs.objects.filter((o) => o.quad || o.box || o.radius <= 100).map((o) => o.center.length() + o.radius));
      const reach = Math.max(1.6, (1.15 * far) / scene.camera.focusDist);
      const escape = Math.max(0.8, 0.2 * far);
      for (let b = 0; b < rows; b++) {
        for (let a = 0; a < cols; a++) {
          const i = Math.floor(((a + 0.5) * W) / cols);
          const j = Math.floor(((b + 0.5) * H) / rows);
          const pixel = cam.pixel00.add(cam.pixelDeltaU.scale(i)).add(cam.pixelDeltaV.scale(j));
          // Avec du défocus ou un obturateur, le rayon a sa propre origine et son instant : ceux du premier sample, comme au rendu.
          const ray =
            cam.defocusAngle > 0 || cam.shutter
              ? getRay(cs.camera, i, j, new Rng(sampleSeed(scene.render.seed, j * W + i, 0)), scene.render.jitter !== false)
              : { origin: cam.center, direction: pixel.sub(cam.center) };
          const hit = scene.prims.length ? hitWorld(cs, ray, tMin, Infinity) : null;
          const start = v3(ray.origin);
          const target = v3(ray.origin.add(ray.direction));
          let end = start.clone().lerp(target, reach);
          // Le premier sample de ce pixel : sa couleur pour le rayon caméra, son chemin pour les rebonds.
          const sample = isPath && (layers.camera || layers.bounces || layers.sky) ? traceSample(cs, i, j, 0, layers.bounces || layers.sky) : null;
          let c: number[];
          if (sample) {
            c = shown(sample.color.toArray());
            if (hit && hit.t > 0) end = v3(hit.p);
            if (layers.normals && hit && hit.t > 0) normalArrow(cameraGroup, hit.p, hit.normal, nLen);
          } else if (hit) {
            c = cs.objects[hit.primIndex].shading.flat.toArray();
            if (paintNormals) c = paintedNormal(hit.normal);
            // Impact devant l'œil : le rayon s'arrête sur la surface.
            if (hit.t > 0) end = v3(hit.p);
            if (layers.normals && hit.t > 0) normalArrow(cameraGroup, hit.p, hit.normal, nLen);
          } else {
            const dir = target.clone().sub(start).normalize();
            const k = 0.5 * (dir.y + 1);
            c = [1 - k + 0.5 * k, 1 - k + 0.7 * k, 1];
          }
          if (layers.camera) {
            pos.push(start.x, start.y, start.z, end.x, end.y, end.z);
            col.push(...c, ...c);
          }
          // Rebonds (GI) et segments vers le ciel : le chemin du premier sample de ce pixel,
          // rejoué par le moteur de référence (seulement en path tracing).
          if ((layers.bounces || layers.sky) && sample?.path) {
            sample.path.forEach((seg, n) => {
              if (n === 0) return;
              const a = v3(seg.origin);
              const dl = v3(seg.direction).normalize();
              const b = seg.hit ? v3(seg.hit.p) : a.clone().addScaledVector(dl, escape);
              // La lumière : le ciel, ou une lampe.
              const light = !seg.hit || seg.event === 'light';
              if (!(light ? layers.sky : layers.bounces)) return;
              const cc = light ? SKY : BOUNCE;
              pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
              col.push(...cc, ...cc);
            });
          }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      cameraGroup.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8 })));
    }
    const eyeRadius = 0.015 * Math.max(cam.viewportWidth, cam.center.length() || 1);
    const eyeMesh = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius, 16, 8), new THREE.MeshBasicMaterial({ color: 0xf2c94c }));
    eyeMesh.position.copy(eye);
    cameraGroup.add(eyeMesh);
    if (cam.defocusAngle > 0) {
      // Le disque de défocus, d'où partent les rayons (chapitre 13).
      const du = v3(cam.defocusDiskU), dv = v3(cam.defocusDiskV);
      const ring = Array.from({ length: 48 }, (_, k) => {
        const a = (k * Math.PI) / 24;
        return eye.clone().addScaledVector(du, Math.cos(a)).addScaledVector(dv, Math.sin(a));
      });
      cameraGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring), new THREE.LineBasicMaterial({ color: 0xf2c94c })));
    }
  }

  /** Chemins des samples du pixel cliqué, en rouge. */
  const PICK_RED = 0xff3b3b;
  const MAX_TUBES = 160;
  function buildPaths(scene: Scene, insp: Inspection | null) {
    disposeGroup(pathGroup);
    if (!insp) return;
    const cam = cameraGeometry({ ...scene.camera, imageWidth: insp.pixel.width });
    // Pixel inspecté sur le viewport.
    const ul = v3(cam.viewportUpperLeft);
    const du = v3(cam.pixelDeltaU);
    const dv = v3(cam.pixelDeltaV);
    const p0 = ul.clone().addScaledVector(du, insp.pixel.i).addScaledVector(dv, insp.pixel.j);
    const quad = [p0, p0.clone().add(du), p0.clone().add(du).add(dv), p0.clone().add(dv)];
    pathGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(quad), new THREE.LineBasicMaterial({ color: PICK_RED })));

    // Le rayon du pixel cliqué doit sauter aux yeux : rouge vif, en tubes (les lignes WebGL font 1 px).
    // Au-delà de MAX_TUBES segments (beaucoup de samples), le reste est dessiné en lignes rouges.
    const radius = Math.max(cam.viewportWidth, cam.viewportHeight) * 0.006;
    const redMat = new THREE.MeshBasicMaterial({ color: PICK_RED });
    // Étape 5 : plusieurs rayons par pixel, chacun de la couleur de ce qu'il voit (la normale peinte, ou le fond),
    // comme les pastilles de l'inspecteur ; à un seul sample, le rayon reste rouge (étapes 2 à 4).
    const isPath = (scene.render.integrator ?? 'path') === 'path';
    // Étape 5 (normales peintes) : un tube par sample, de la couleur de ce qu'il voit.
    const bySample = scene.render.integrator === 'normals' && insp.samples.length > 1;
    // Path tracing : les couleurs rapportées sont trop sombres pour se voir ; on reprend le code couleur
    // de la leçon, celui de la légende et de la coupe (rayon caméra rouge, rebond orange, ciel en ciel).
    const bounceMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(...(BOUNCE as [number, number, number])) });
    const skyMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(...(SKY as [number, number, number])) });
    const positions: number[] = [];
    // Longueur dessinée d'un rayon qui part dans le fond, à l'échelle de la scène.
    const escape = 6 * Math.max(1, v3(cam.center).distanceTo(new THREE.Vector3(...scene.camera.lookat)) / 40);
    const paintNormals = scene.render.integrator === 'normals';
    const nLen = normalLength(scene) * 1.4;
    let tubes = 0;
    for (const s of insp.samples) {
      const sampleMat = bySample ? new THREE.MeshBasicMaterial({ color: new THREE.Color(...s.color) }) : redMat;
      let n = -1;
      for (const seg of s.path) {
        n++;
        const tubeMat = isPath ? (n === 0 ? redMat : seg.hit && seg.event !== 'light' ? bounceMat : skyMat) : sampleMat;
        const a = seg.origin;
        const d = seg.direction;
        const len = Math.hypot(d.x, d.y, d.z);
        const t = seg.hit ? seg.hit.t : Math.max(escape, cam.viewportWidth * 3) / len;
        const A = new THREE.Vector3(a.x, a.y, a.z);
        const B = new THREE.Vector3(a.x + d.x * t, a.y + d.y * t, a.z + d.z * t);
        if (tubes < MAX_TUBES) {
          tubes++;
          const l = A.distanceTo(B);
          const tube = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, l, 8, 1, true), tubeMat);
          tube.position.copy(A).lerp(B, 0.5);
          tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
          pathGroup.add(tube);
          if (seg.hit) {
            const dot = new THREE.Mesh(new THREE.SphereGeometry(radius * 2.2, 12, 8), tubeMat);
            dot.position.copy(B);
            pathGroup.add(dot);
            // Étape 4 : la normale au point touché, de la couleur qu'elle donne au pixel.
            if (paintNormals) normalArrow(pathGroup, seg.hit.p, seg.hit.normal, nLen);
          }
        } else positions.push(A.x, A.y, A.z, B.x, B.y, B.z);
      }
    }
    if (positions.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      pathGroup.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: PICK_RED, transparent: true, opacity: 0.6 })));
    }
  }

  /** Cadre la vue : de côté, un peu au-dessus et en arrière de la caméra du livre. */
  function frame() {
    const cam = cameraGeometry(scene.camera);
    const from = v3(cam.center);
    const to = frameScene ? v3(sceneCentre(scene)) : new THREE.Vector3(...scene.camera.lookat);
    const mid = from.clone().lerp(to, frameScene ? 0.6 : frameLookat ? 0.85 : 0.5);
    const size = Math.max(scene.camera.focusDist, from.distanceTo(to), cam.viewportWidth) * (frameScene ? 1.5 : frameLookat ? 2.1 : 1.8);
    const offset = v3(cam.u).multiplyScalar(1.1).add(v3(cam.v).multiplyScalar(0.7)).add(v3(cam.w).multiplyScalar(0.5));
    camera3.position.copy(mid).addScaledVector(offset.normalize(), size);
    controls.target.copy(mid);
    // Une scène de plusieurs centaines d'unités (la Cornell box) recule le plan arrière d'autant.
    camera3.far = Math.max(500, size * 5);
    camera3.near = camera3.far / 10000;
    camera3.updateProjectionMatrix();
  }

  $effect(() => {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setClearColor(0x151a30);
    host.appendChild(renderer.domElement);
    camera3 = new THREE.PerspectiveCamera(45, 1, 0.05, 500);
    controls = new OrbitControls(camera3, renderer.domElement);
    controls.enableDamping = true;
    frame();

    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      renderer.setSize(width, height, false);
      camera3.aspect = width / Math.max(1, height);
      camera3.updateProjectionMatrix();
    });
    ro.observe(host);
    let raf = 0;
    const loop = () => {
      controls.update();
      renderer.render(world, camera3);
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      [sceneGroup, cameraGroup, pathGroup].forEach(disposeGroup);
      renderer.dispose();
      renderer.domElement.remove();
    };
  });

  $effect(() => buildScene(scene));
  $effect(() => buildCamera(scene, renderWidth || scene.camera.imageWidth));
  $effect(() => buildPaths(scene, inspection));
</script>

<div class="b3d" bind:this={host}></div>

<style>
  .b3d { width: 100%; height: 100%; min-height: 200px; touch-action: none; }
  .b3d :global(canvas) { width: 100% !important; height: 100% !important; display: block; border-radius: var(--radius); }
</style>
