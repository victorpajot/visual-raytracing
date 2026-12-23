// Moteur rapide : le même algorithme que src/engine/cpu/tracer.ts, en compute shader WebGPU.
// Toute modification ici doit être reportée côté TypeScript (et inversement) :
// le test de parité (npm run test:gpu) compare les deux images à graine égale.
//
// Différences assumées avec le moteur de référence :
//  - calcul en float32 (le TS calcule en float64) ;
//  - randomUnitVector teste 0 < lensq au lieu de 1e-160 < lensq (1e-160 n'existe pas en float32).

struct Params {
  pixel00: vec3f, imageWidth: u32,
  deltaU: vec3f, imageHeight: u32,
  deltaV: vec3f, seed: u32,
  center: vec3f, sampleStart: u32,
  defocusU: vec3f, sampleCount: u32,
  defocusV: vec3f, maxDepth: u32,
  defocusAngle: f32, tMin: f32, sphereCount: u32,
  // bits 0-2 : intégrateur (0 gradient, 1 background, 2 flat, 3 normals, 4 path, 5 random) ; bit 3 : pas de jitter ;
  // bit 4 : rebond diffus « hémisphère » (chapitre 9.1) au lieu de Lambert (chapitre 9.4).
  flags: u32,
  // L'obturateur (tome 2, chapitre 2), lu seulement si HAS_MOTION.
  shutterOpen: f32, shutterClose: f32,
  // L'arbre de boîtes dans ext (tome 2, chapitre 3), lu seulement si HAS_BVH.
  bvhStart: u32, bvhCount: u32,
  // Le fond uni (tome 2, chapitre 7), lu seulement si HAS_BACKGROUND.
  backgroundColor: vec3f,
  // La grille d'un pixel (tome 3, chapitre 2), lue seulement si HAS_STRATA : son côté, ici ; le pas de visite, plus bas.
  strata: u32,
  // Le tirage des rebonds mats (tome 3), lu seulement si HAS_SAMPLING : la stratégie (0 uniforme, 1 cosinus, 2 cibles, 3 mélange),
  // la part des cibles, et où elles sont dans ext.
  strategy: u32, lightShare: f32, targetStart: u32, targetCount: u32,
  strataStride: u32, _pad0: u32, _pad1: u32, _pad2: u32,
};

// Les blocs du tome 2, activés par gpu/renderer.ts selon la scène. Ce sont des constantes : quand un bloc
// ne sert pas, le compilateur le retire, et les scènes du tome 1 gardent leur vitesse.
const HAS_MOTION: bool = false;
const HAS_BVH: bool = false;
const HAS_TEXTURE: bool = false;
const HAS_SHAPE: bool = false;
const HAS_LIGHT: bool = false;
const HAS_BACKGROUND: bool = false;
const HAS_VOLUME: bool = false;
const HAS_STRATA: bool = false;
const HAS_SAMPLING: bool = false;

// Le matériau d'une sphère = l'arbre Ci de son shader, déjà aplati en lobes par le CPU (gpu/pack.ts),
// une fois vu de face et une fois vu de dos (le verre lit backfacing). flatColor = somme des poids (chapitre 5).
struct Sphere {
  center: vec3f, radius: f32,
  flatColor: vec3f, frontStart: u32,
  frontCount: u32, backStart: u32, backCount: u32,
  // 0 = lire la table ; k > 0 = exécuter le shader OSL généré n° k (il lit P, I ou N : voir osl/wgsl.ts),
  // avec ses paramètres lus dans oslParams à partir de frontStart.
  shaderFn: u32,
};

// Un lobe : une closure (0 = diffuse, 1 = reflection, 2 = dielectric, 3 = emission, 4 = isotropic, l'ordre de CLOSURE_IDS dans
// closures.ts), son poids, et son paramètre (fuzz pour reflection, eta pour dielectric).
struct Lobe {
  weight: vec3f, param: f32,
  closure: u32, _p0: u32, _p1: u32, _p2: u32,
};

@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> spheres: array<Sphere>;
@group(0) @binding(2) var<storage, read_write> accum: array<f32>;
@group(0) @binding(3) var<storage, read> lobes: array<Lobe>;
// Le binding 4 est celui des paramètres OSL (osl/wgsl.ts). Ce que le tome 2 ajoute aux scènes (gpu/pack.ts) :
// d'abord un vec4u par objet, son déplacement entre les instants 0 et 1 et la place de sa texture (0 = aucune) ;
// si la scène a d'autres formes que des sphères, un second vec4u par objet : sa forme (0 = sphère, 1 = quad, 2 = boîte), où
// sont ses données, son test intérieur, et la densité du milieu qui le remplit (0 = une surface) ; puis l'arbre de boîtes, trois vec4u par nœud ; puis les quads, quatre vec4u chacun ; puis les boîtes, trois vec4u ; puis les textures, trois vec4u chacune, et les pixels de l'image ; enfin les cibles du tome 3, quatre vec4u chacune.
@group(0) @binding(5) var<storage, read> ext: array<vec4u>;

// ---- textures : identiques à src/engine/textures.ts -----------------------------------
const PI = 3.14159265358979;
fn sphereUv(n: vec3f) -> vec2f {
  let theta = acos(clamp(-n.y, -1.0, 1.0));
  let phi = atan2(-n.z, n.x) + PI;
  return vec2f(phi / (2.0 * PI), theta / PI);
}
// Le bruit : identique à src/engine/perlin.ts. À `at`, 256 vec4u (un vecteur, et les trois permutations
// dans w, un octet chacune), puis 64 vec4u qui rangent les 256 valeurs du bruit par cases.
fn noiseCell(at: u32, c: vec3i) -> u32 {
  let k = vec3u(c & vec3i(255));
  return (ext[at + k.x].w & 255u) ^ ((ext[at + k.y].w >> 8u) & 255u) ^ ((ext[at + k.z].w >> 16u) & 255u);
}
// Valeurs (vectors = false) ou vecteurs aux huit coins de la case, mélangés selon la place de p dans la case.
fn noiseBlend(at: u32, p: vec3f, soft: bool, vectors: bool) -> f32 {
  let c = floor(p);
  let f = p - c;
  let s = select(f, f * f * (3.0 - 2.0 * f), soft);
  var sum = 0.0;
  for (var k = 0u; k < 8u; k++) {
    let d = vec3u(k >> 2u, (k >> 1u) & 1u, k & 1u);
    let w = select(1.0 - s, s, d == vec3u(1u));
    let n = noiseCell(at, vec3i(c) + vec3i(d));
    var value: f32;
    if (vectors) { value = dot(bitcast<vec3f>(ext[at + n].xyz), f - vec3f(d)); }
    else { value = bitcast<f32>(ext[at + 256u + (n >> 2u)][n & 3u]); }
    sum += w.x * w.y * w.z * value;
  }
  return sum;
}
fn turbulence(at: u32, p: vec3f) -> f32 {
  var sum = 0.0;
  var q = p;
  var weight = 1.0;
  for (var k = 0; k < 7; k++) {
    sum += weight * noiseBlend(at, q, true, true);
    weight *= 0.5;
    q *= 2.0;
  }
  return abs(sum);
}
fn noiseValue(at: u32, kind: u32, scale: f32, p: vec3f) -> f32 {
  if (kind == 5u) { return 0.5 * (1.0 + sin(scale * p.z + 10.0 * turbulence(at, p))); }
  if (kind == 4u) { return turbulence(at, p); }
  if (kind == 3u) { return 0.5 * (1.0 + noiseBlend(at, scale * p, true, true)); }
  if (kind == 0u) {
    let n = noiseCell(at, vec3i(floor(scale * p)));
    return bitcast<f32>(ext[at + 256u + (n >> 2u)][n & 3u]);
  }
  return noiseBlend(at, scale * p, kind == 2u, false);
}
// `slot` = où commence la texture dans ext.
fn textureValue(slot: u32, uv: vec2f, p: vec3f) -> vec3f {
  let a = ext[slot];
  let b = ext[slot + 1u];
  if (a.x == 0u) {
    let cell = vec3i(floor(bitcast<f32>(a.y) * p));
    if (((cell.x + cell.y + cell.z) & 1) == 0) { return bitcast<vec3f>(b.xyz); }
    return bitcast<vec3f>(ext[slot + 2u].xyz);
  }
  if (a.x == 2u) { return vec3f(noiseValue(a.z, a.w, bitcast<f32>(a.y), p)); }
  let size = vec2u(a.w, b.w);
  let i = min(size.x - 1u, u32(uv.x * f32(size.x)));
  let j = min(size.y - 1u, u32((1.0 - uv.y) * f32(size.y)));
  let at = a.z + j * size.x + i;
  let c = ext[at >> 2u][at & 3u];
  let encoded = vec3f(vec3u(c, c >> 8u, c >> 16u) & vec3u(255u)) / 255.0;
  return encoded * encoded;
}

// ---- PRNG : identique à src/engine/rng.ts -------------------------------------------
fn pcgStep(s: u32) -> u32 { return s * 747796405u + 2891336453u; }
fn pcgOutput(s: u32) -> u32 {
  let word = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (word >> 22u) ^ word;
}
fn pcgHash(x: u32) -> u32 { return pcgOutput(pcgStep(x)); }
fn sampleSeed(globalSeed: u32, pixelIndex: u32, sampleIndex: u32) -> u32 {
  return pcgHash(pixelIndex + pcgHash(sampleIndex + pcgHash(globalSeed)));
}
fn random(state: ptr<function, u32>) -> f32 {
  *state = pcgStep(*state);
  return f32(pcgOutput(*state) >> 8u) * (1.0 / 16777216.0);
}
fn randomRange(state: ptr<function, u32>, lo: f32, hi: f32) -> f32 {
  return lo + (hi - lo) * random(state);
}

// ---- vec3 -----------------------------------------------------------------------------
fn randomInUnitDisk(state: ptr<function, u32>) -> vec3f {
  loop {
    // L'ordre des tirages compte : x puis y, comme en TS.
    let x = randomRange(state, -1.0, 1.0);
    let y = randomRange(state, -1.0, 1.0);
    let p = vec3f(x, y, 0.0);
    if (dot(p, p) < 1.0) { return p; }
  }
}
fn randomUnitVector(state: ptr<function, u32>) -> vec3f {
  loop {
    let x = randomRange(state, -1.0, 1.0);
    let y = randomRange(state, -1.0, 1.0);
    let z = randomRange(state, -1.0, 1.0);
    let p = vec3f(x, y, z);
    let lensq = dot(p, p);
    if (0.0 < lensq && lensq <= 1.0) { return p / sqrt(lensq); }
  }
}
fn nearZero(v: vec3f) -> bool {
  let s = 1e-8;
  return abs(v.x) < s && abs(v.y) < s && abs(v.z) < s;
}
fn reflectV(v: vec3f, n: vec3f) -> vec3f { return v - 2.0 * dot(v, n) * n; }
fn refractV(uv: vec3f, n: vec3f, etaiOverEtat: f32) -> vec3f {
  let cosTheta = min(dot(-uv, n), 1.0);
  let rOutPerp = etaiOverEtat * (uv + cosTheta * n);
  let rOutParallel = -sqrt(abs(1.0 - dot(rOutPerp, rOutPerp))) * n;
  return rOutPerp + rOutParallel;
}

// ---- intersection ---------------------------------------------------------------------
struct Hit { p: vec3f, normal: vec3f, t: f32, frontFace: bool, index: i32 };

// Renvoie t, ou tMax si pas d'intersection dans (tMin, tMax). t peut être négatif si tMin l'est (chapitre 5).
fn hitSphereT(s: Sphere, center: vec3f, ro: vec3f, rd: vec3f, tMin: f32, tMax: f32) -> f32 {
  let oc = center - ro;
  let a = dot(rd, rd);
  let h = dot(rd, oc);
  let c = dot(oc, oc) - s.radius * s.radius;
  let discriminant = h * h - a * c;
  if (discriminant < 0.0) { return tMax; }
  let sqrtd = sqrt(discriminant);
  var root = (h - sqrtd) / a;
  if (root <= tMin || tMax <= root) {
    root = (h + sqrtd) / a;
    if (root <= tMin || tMax <= root) { return tMax; }
  }
  return root;
}

// quad::hit (hitQuad() en TS). Dans ext : normale et D ; coin Q ; v × w ; w × u.
fn quadCoords(slot: u32, p: vec3f) -> vec2f {
  let d = p - bitcast<vec3f>(ext[slot + 1u].xyz);
  return vec2f(dot(d, bitcast<vec3f>(ext[slot + 2u].xyz)), dot(d, bitcast<vec3f>(ext[slot + 3u].xyz)));
}
fn isInterior(shape: u32, c: vec2f) -> bool {
  if (shape == 1u) { return c.x >= 0.0 && c.y >= 0.0 && c.x + c.y <= 1.0; }
  if (shape == 2u) { return dot(c - vec2f(0.5), c - vec2f(0.5)) <= 0.25; }
  return 0.0 <= c.x && c.x <= 1.0 && 0.0 <= c.y && c.y <= 1.0;
}
fn hitQuadT(slot: u32, shape: u32, ro: vec3f, rd: vec3f, tMin: f32, tMax: f32) -> f32 {
  let plane = bitcast<vec4f>(ext[slot]);
  let denom = dot(plane.xyz, rd);
  if (abs(denom) < 1e-8) { return tMax; }
  let t = (plane.w - dot(plane.xyz, ro)) / denom;
  if (t <= tMin || tMax <= t) { return tMax; }
  return select(tMax, t, isInterior(shape, quadCoords(slot, ro + t * rd)));
}
// Une instance (hitBoxPrim() en TS). Dans ext : min et cosinus ; max et sinus ; translation.
fn rotateToObject(slot: u32, v: vec3f) -> vec3f {
  let c = bitcast<f32>(ext[slot].w);
  let s = bitcast<f32>(ext[slot + 1u].w);
  return vec3f(c * v.x - s * v.z, v.y, s * v.x + c * v.z);
}
struct BoxSpan { t0: vec3f, t1: vec3f, dir: vec3f, enter: f32, exit: f32 };
fn boxSpan(slot: u32, ro: vec3f, rd: vec3f) -> BoxSpan {
  let o = rotateToObject(slot, ro - bitcast<vec3f>(ext[slot + 2u].xyz));
  var out: BoxSpan;
  out.dir = rotateToObject(slot, rd);
  let a = (bitcast<vec3f>(ext[slot].xyz) - o) / out.dir;
  let b = (bitcast<vec3f>(ext[slot + 1u].xyz) - o) / out.dir;
  out.t0 = min(a, b);
  out.t1 = max(a, b);
  out.enter = max(out.t0.x, max(out.t0.y, out.t0.z));
  out.exit = min(out.t1.x, min(out.t1.y, out.t1.z));
  return out;
}
fn hitBoxT(slot: u32, ro: vec3f, rd: vec3f, tMin: f32, tMax: f32) -> f32 {
  let s = boxSpan(slot, ro, rd);
  if (s.enter >= s.exit) { return tMax; }
  if (tMin < s.enter && s.enter < tMax) { return s.enter; }
  if (tMin < s.exit && s.exit < tMax) { return s.exit; }
  return tMax;
}
fn boxNormal(slot: u32, ro: vec3f, rd: vec3f, t: f32) -> vec3f {
  let s = boxSpan(slot, ro, rd);
  let entering = t == s.enter;
  let ts = select(s.t1, s.t0, entering);
  // L'axe de la face touchée : le premier dont le t est celui du point.
  var axis = vec3f(0.0, 0.0, 1.0);
  if (ts.x == t) { axis = vec3f(1.0, 0.0, 0.0); }
  else if (ts.y == t) { axis = vec3f(0.0, 1.0, 0.0); }
  let n = axis * sign(dot(s.dir, axis)) * select(1.0, -1.0, entering);
  let c = bitcast<f32>(ext[slot].w);
  let sn = bitcast<f32>(ext[slot + 1u].w);
  return vec3f(c * n.x + sn * n.z, n.y, -sn * n.x + c * n.z);
}

// hitVolume() en TS : la distance avant une particule est tirée au hasard, entre l'entrée et la sortie.
fn hitVolumeT(i: u32, shape: vec4u, ro: vec3f, rd: vec3f, time: f32, tMin: f32, tMax: f32, state: ptr<function, u32>) -> f32 {
  var enter = 0.0;
  var exit = 0.0;
  if (shape.x == 2u) {
    let s = boxSpan(shape.y, ro, rd);
    enter = s.enter;
    exit = s.exit;
  } else {
    let oc = centerAt(i, time) - ro;
    let a = dot(rd, rd);
    let h = dot(rd, oc);
    let discriminant = h * h - a * (dot(oc, oc) - spheres[i].radius * spheres[i].radius);
    if (discriminant < 0.0) { return tMax; }
    enter = (h - sqrt(discriminant)) / a;
    exit = (h + sqrt(discriminant)) / a;
  }
  if (enter >= exit) { return tMax; }
  enter = max(enter, tMin);
  exit = min(exit, tMax);
  if (enter >= exit) { return tMax; }
  let rayLength = length(rd);
  let hitDistance = -log(max(1e-30, random(state))) / bitcast<f32>(shape.w);
  if (hitDistance > (exit - enter) * rayLength) { return tMax; }
  return enter + hitDistance / rayLength;
}

fn hitObjectT(i: u32, ro: vec3f, rd: vec3f, time: f32, tMin: f32, tMax: f32, state: ptr<function, u32>) -> f32 {
  if (HAS_SHAPE) {
    let shape = ext[P.sphereCount + i];
    if (HAS_VOLUME && shape.w != 0u) { return hitVolumeT(i, shape, ro, rd, time, tMin, tMax, state); }
    if (shape.x == 2u) { return hitBoxT(shape.y, ro, rd, tMin, tMax); }
    if (shape.x == 1u) { return hitQuadT(shape.y, shape.z, ro, rd, tMin, tMax); }
  }
  return hitSphereT(spheres[i], centerAt(i, time), ro, rd, tMin, tMax);
}

// centerAt() en TS : le centre de la sphère à l'instant du rayon.
fn centerAt(i: u32, time: f32) -> vec3f {
  if (HAS_MOTION) { return spheres[i].center + time * bitcast<vec3f>(ext[i].xyz); }
  return spheres[i].center;
}

// aabb::hit, la méthode des slabs (hitBox() en TS).
fn hitBox(lo: vec3f, hi: vec3f, ro: vec3f, inv: vec3f, tMin: f32, tMax: f32) -> bool {
  let t0 = (lo - ro) * inv;
  let t1 = (hi - ro) * inv;
  let a = min(t0, t1);
  let b = max(t0, t1);
  return max(max(a.x, a.y), max(a.z, tMin)) < min(min(b.x, b.y), min(b.z, tMax));
}

fn hitWorld(ro: vec3f, rd: vec3f, time: f32, tMin: f32, state: ptr<function, u32>) -> Hit {
  var closest = 3.4e38;
  var best = -1;
  if (HAS_BVH) {
    // bvh_node::hit en boucle : l'arbre est rangé dans l'ordre du parcours, skip saute un sous-arbre (bvh.ts).
    let inv = 1.0 / rd;
    var k = 0u;
    while (k < P.bvhCount) {
      let node = P.bvhStart + 3u * k;
      let lo = ext[node];
      let hi = ext[node + 1u];
      if (!hitBox(bitcast<vec3f>(lo.xyz), bitcast<vec3f>(hi.xyz), ro, inv, tMin, closest)) { k = lo.w; continue; }
      if (hi.w != 0xFFFFFFFFu) {
        let ta = hitObjectT(hi.w, ro, rd, time, tMin, closest, state);
        if (ta < closest) { closest = ta; best = i32(hi.w); }
        let second = ext[node + 2u].x;
        if (second != 0xFFFFFFFFu) {
          let tb = hitObjectT(second, ro, rd, time, tMin, closest, state);
          if (tb < closest) { closest = tb; best = i32(second); }
        }
      }
      k++;
    }
  } else {
    for (var i = 0u; i < P.sphereCount; i++) {
      let t = hitObjectT(i, ro, rd, time, tMin, closest, state);
      if (t < closest) { closest = t; best = i32(i); }
    }
  }
  var hit: Hit;
  hit.index = best;
  if (best < 0) { return hit; }
  let s = spheres[best];
  hit.t = closest;
  hit.p = ro + closest * rd;
  var outward = (hit.p - centerAt(u32(best), time)) / s.radius;
  if (HAS_SHAPE) {
    let shape = ext[P.sphereCount + u32(best)];
    // Les scènes à quads du tome 2 comptent en centaines d'unités : en float32, le point calculé peut tomber plus
    // loin que tMin sous la surface d'une petite sphère, et le rebond la toucherait par l'intérieur. On le repose dessus.
    if (shape.x == 0u && shape.w == 0u) {
      outward = normalize(outward);
      hit.p = centerAt(u32(best), time) + s.radius * outward;
    }
    if (shape.x == 2u) { outward = boxNormal(shape.y, ro, rd, closest); }
    if (shape.x == 1u) { outward = bitcast<vec3f>(ext[shape.y].xyz); }
    // Une particule n'a pas de normale : une direction quelconque, que rien ne lit.
    if (HAS_VOLUME && shape.w != 0u) { hit.frontFace = true; hit.normal = vec3f(1.0, 0.0, 0.0); return hit; }
  }
  hit.frontFace = dot(rd, outward) < 0.0;
  hit.normal = select(-outward, outward, hit.frontFace);
  return hit;
}

fn reflectance(cosine: f32, ri: f32) -> f32 {
  var r0 = (1.0 - ri) / (1.0 + ri);
  r0 = r0 * r0;
  return r0 + (1.0 - r0) * pow(1.0 - cosine, 5.0);
}

fn background(rd: vec3f) -> vec3f {
  if (HAS_BACKGROUND) { return P.backgroundColor; }
  let u = normalize(rd);
  let a = 0.5 * (u.y + 1.0);
  return (1.0 - a) * vec3f(1.0) + a * vec3f(0.5, 0.7, 1.0);
}

const INT_GRADIENT = 0u;
const INT_BACKGROUND = 1u;
const INT_NORMALS = 3u;
const INT_PATH = 4u;
const INT_RANDOM = 5u;

// Intégrateurs des premiers chapitres (directColor() en TS) : un seul rayon, pas de rebond.
fn directColor(ro: vec3f, rd: vec3f, time: f32, integrator: u32, state: ptr<function, u32>) -> vec3f {
  if (integrator == INT_BACKGROUND) { return background(rd); }
  let rec = hitWorld(ro, rd, time, P.tMin, state);
  if (rec.index < 0) { return background(rd); }
  if (integrator == INT_NORMALS) { return 0.5 * (rec.normal + vec3f(1.0)); }
  return spheres[rec.index].flatColor;
}

const CL_DIFFUSE = 0u;
const CL_REFLECTION = 1u;
const CL_DIELECTRIC = 2u;
const CL_EMISSION = 3u;
const CL_ISOTROPIC = 4u;

struct LobeSample { dir: vec3f, ok: bool };

// Le tirage d'une closure, comme Closure.sample dans closures.ts. Son poids propre vaut 1 pour les trois.
fn sampleClosure(l: Lobe, rd: vec3f, n: vec3f, state: ptr<function, u32>) -> LobeSample {
  var out: LobeSample;
  out.ok = true;
  if (l.closure == CL_DIFFUSE) {
    if ((P.flags & 16u) != 0u) {
      // Chapitre 9.1 : un vecteur unitaire au hasard, retourné s'il part sous la surface (random_on_hemisphere).
      let u = randomUnitVector(state);
      out.dir = select(-u, u, dot(u, n) > 0.0);
    } else {
      out.dir = n + randomUnitVector(state);
      if (nearZero(out.dir)) { out.dir = n; }
    }
  } else if (l.closure == CL_REFLECTION) {
    let reflected = reflectV(rd, n);
    out.dir = normalize(reflected) + l.param * randomUnitVector(state);
    out.ok = dot(out.dir, n) > 0.0;
  } else if (HAS_VOLUME && l.closure == CL_ISOTROPIC) {
    out.dir = randomUnitVector(state);
  } else {
    let ri = l.param;
    let unitDirection = normalize(rd);
    let cosTheta = min(dot(-unitDirection, n), 1.0);
    let sinTheta = sqrt(1.0 - cosTheta * cosTheta);
    let cannotRefract = ri * sinTheta > 1.0;
    // Comme en TS : le tirage n'a lieu que si la réfraction est possible (évaluation court-circuitée).
    var doReflect = cannotRefract;
    if (!cannotRefract) { doReflect = reflectance(cosTheta, ri) > random(state); }
    if (doReflect) { out.dir = reflectV(unitDirection, n); }
    else { out.dir = refractV(unitDirection, n, ri); }
  }
  return out;
}

// ---- tome 3 : choisir la direction, et sa densité (src/engine/sampling.ts et steer() en TS) ------
struct Onb { u: vec3f, v: vec3f, w: vec3f };
fn onb(n: vec3f) -> Onb {
  var b: Onb;
  b.w = normalize(n);
  let a = select(vec3f(1.0, 0.0, 0.0), vec3f(0.0, 1.0, 0.0), abs(b.w.x) > 0.9);
  b.v = normalize(cross(b.w, a));
  b.u = cross(b.w, b.v);
  return b;
}
fn fromOnb(b: Onb, p: vec3f) -> vec3f { return p.x * b.u + p.y * b.v + p.z * b.w; }
// Une cible = quatre vec4u : sa forme (1 = quad, 0 = sphère) et le rang de son objet ; Q et l'aire, ou centre et rayon ; u ; v.
fn cosMaxOf(target_: u32, p: vec3f) -> f32 {
  let ball = bitcast<vec4f>(ext[target_ + 1u]);
  let axis = ball.xyz - p;
  return sqrt(max(0.0, 1.0 - ball.w * ball.w / dot(axis, axis)));
}
fn towards(target_: u32, p: vec3f, state: ptr<function, u32>) -> vec3f {
  let r1 = random(state);
  let r2 = random(state);
  let head = bitcast<vec3f>(ext[target_ + 1u].xyz);
  if (ext[target_].x == 1u) { return head + r1 * bitcast<vec3f>(ext[target_ + 2u].xyz) + r2 * bitcast<vec3f>(ext[target_ + 3u].xyz) - p; }
  let phi = 2.0 * PI * r1;
  let z = 1.0 + r2 * (cosMaxOf(target_, p) - 1.0);
  let radius = sqrt(max(0.0, 1.0 - z * z));
  return fromOnb(onb(head - p), vec3f(cos(phi) * radius, sin(phi) * radius, z));
}
fn lightsPdf(p: vec3f, dir: vec3f, state: ptr<function, u32>) -> f32 {
  var sum = 0.0;
  let len2 = dot(dir, dir);
  for (var k = 0u; k < P.targetCount; k++) {
    let target_ = P.targetStart + 4u * k;
    let index = ext[target_].y;
    let t = hitObjectT(index, p, dir, 0.0, 0.001, 3.4e38, state);
    if (t >= 3.4e38) { continue; }
    if (ext[target_].x == 1u) {
      let plane = bitcast<vec3f>(ext[ext[P.sphereCount + index].y].xyz);
      let cosine = abs(dot(dir, plane)) / sqrt(len2);
      sum += t * t * len2 / (cosine * bitcast<f32>(ext[target_ + 1u].w));
    } else {
      sum += 1.0 / (2.0 * PI * (1.0 - cosMaxOf(target_, p)));
    }
  }
  return sum / f32(P.targetCount);
}
// steer() en TS : la direction, et ce qui la pondère (scattering_pdf / pdf_value) ; ok = false si elle ne rapporte rien.
struct Steered { dir: vec3f, weight: f32, ok: bool };
fn steer(p: vec3f, n: vec3f, state: ptr<function, u32>) -> Steered {
  var out: Steered;
  var aims = P.strategy == 2u;
  if (P.strategy == 3u) { aims = random(state) < P.lightShare; }
  if (P.strategy == 0u) {
    let v = randomUnitVector(state);
    out.dir = select(-v, v, dot(v, n) > 0.0);
  } else if (aims) {
    var k = 0u;
    if (P.targetCount > 1u) { k = min(P.targetCount - 1u, u32(random(state) * f32(P.targetCount))); }
    out.dir = towards(P.targetStart + 4u * k, p, state);
  } else {
    let r1 = random(state);
    let r2 = random(state);
    let phi = 2.0 * PI * r1;
    out.dir = fromOnb(onb(n), vec3f(cos(phi) * sqrt(r2), sin(phi) * sqrt(r2), sqrt(1.0 - r2)));
  }
  let scattering = max(0.0, dot(n, normalize(out.dir)) / PI);
  var pdf = select((1.0 - P.lightShare) * scattering, 1.0 / (2.0 * PI), P.strategy == 0u);
  if (P.strategy >= 2u) { pdf += P.lightShare * lightsPdf(p, out.dir, state); }
  out.ok = scattering > 0.0 && pdf > 0.0;
  out.weight = scattering / pdf;
  return out;
}

// @osl-begin : remplacé par le code généré (osl/wgsl.ts) quand un shader de la scène lit P, I ou N.
fn lobeAt(start: u32, k: u32) -> Lobe { return lobes[start + k]; }
fn shadeVarying(fnId: u32, base: u32, p: vec3f, i: vec3f, n: vec3f, backfacing: bool) -> u32 { return 0u; }
// @osl-end

fn lobeAlbedo(w: vec3f) -> f32 { return max(0.0, (w.x + w.y + w.z) / 3.0); }

// ray_color en boucle, comme rayColor() en TS.
fn rayColor(ro0: vec3f, rd0: vec3f, time: f32, state: ptr<function, u32>) -> vec3f {
  var ro = ro0;
  var rd = rd0;
  var throughput = vec3f(1.0);
  for (var depth = P.maxDepth; depth > 0u; depth--) {
    let rec = hitWorld(ro, rd, time, P.tMin, state);
    if (rec.index < 0) { return throughput * background(rd); }
    let s = spheres[rec.index];
    var start = select(s.backStart, s.frontStart, rec.frontFace);
    var count = select(s.backCount, s.frontCount, rec.frontFace);
    if (s.shaderFn != 0u) {
      start = 0xFFFFFFFFu;
      count = shadeVarying(s.shaderFn, s.frontStart, rec.p, rd, rec.normal, !rec.frontFace);
    }
    if (count == 0u) { return vec3f(0.0); }
    // L'adaptateur de shaders.ts (sampleLobes) : un lobe au prorata de son poids ; aucun tirage s'il est seul.
    var chosen = 0u;
    var probability = 1.0;
    if (count > 1u) {
      var total = 0.0;
      for (var k = 0u; k < count; k++) { total += lobeAlbedo(lobeAt(start, k).weight); }
      if (total <= 0.0) { return vec3f(0.0); }
      let point = random(state) * total;
      chosen = count - 1u;
      var cumulative = 0.0;
      for (var k = 0u; k < count; k++) {
        cumulative += lobeAlbedo(lobeAt(start, k).weight);
        if (point < cumulative) { chosen = k; break; }
      }
      probability = lobeAlbedo(lobeAt(start, chosen).weight) / total;
      if (probability <= 0.0) { return vec3f(0.0); }
    }
    let l = lobeAt(start, chosen);
    var attenuation = l.weight;
    if (probability != 1.0) { attenuation = attenuation * (1.0 / probability); }
    // Une lampe termine le chemin et lui donne sa lumière.
    if (HAS_LIGHT && l.closure == CL_EMISSION) { return throughput * attenuation; }
    var dir: vec3f;
    if (HAS_SAMPLING && l.closure == CL_DIFFUSE) {
      let st = steer(rec.p, rec.normal, state);
      if (!st.ok) { return vec3f(0.0); }
      dir = st.dir;
      attenuation *= st.weight;
    } else {
      let ls = sampleClosure(l, rd, rec.normal, state);
      if (!ls.ok) { return vec3f(0.0); }
      dir = ls.dir;
    }
    if (HAS_TEXTURE) {
      let slot = ext[rec.index].w;
      if (slot != 0u) {
        var uv = sphereUv(select(-rec.normal, rec.normal, rec.frontFace));
        if (HAS_SHAPE) {
          let shape = ext[P.sphereCount + u32(rec.index)];
          if (shape.x == 1u) { uv = quadCoords(shape.y, rec.p); }
        }
        attenuation *= textureValue(slot, uv, rec.p);
      }
    }
    throughput *= attenuation;
    ro = rec.p;
    rd = dir;
  }
  return vec3f(0.0);
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  let j = gid.y;
  if (i >= P.imageWidth || j >= P.imageHeight) { return; }
  let pixelIndex = j * P.imageWidth + i;
  let integrator = P.flags & 7u;
  let jitter = (P.flags & 8u) == 0u;
  var sum = vec3f(0.0);
  for (var k = 0u; k < P.sampleCount; k++) {
    if (integrator == INT_GRADIENT) {
      sum += vec3f(f32(i) / f32(max(1u, P.imageWidth - 1u)), f32(j) / f32(max(1u, P.imageHeight - 1u)), 0.0);
      continue;
    }
    var state = sampleSeed(P.seed, pixelIndex, P.sampleStart + k);
    if (integrator == INT_RANDOM) {
      let r = random(&state);
      let g = random(&state);
      let b = random(&state);
      sum += vec3f(r, g, b);
      continue;
    }
    // camera::get_ray ; avant le chapitre 8, rayon au centre du pixel, sans tirage.
    var ox = 0.0;
    var oy = 0.0;
    if (jitter) {
      ox = random(&state);
      oy = random(&state);
      if (HAS_STRATA) {
        // La case du sample dans la grille du pixel, comme stratumOf() en TS.
        let cell = ((P.sampleStart + k) * P.strataStride) % (P.strata * P.strata);
        ox = (f32(cell % P.strata) + ox) / f32(P.strata);
        oy = (f32(cell / P.strata) + oy) / f32(P.strata);
      }
      ox -= 0.5;
      oy -= 0.5;
    }
    let pixelSample = P.pixel00 + (f32(i) + ox) * P.deltaU + (f32(j) + oy) * P.deltaV;
    var origin = P.center;
    if (P.defocusAngle > 0.0) {
      let p = randomInUnitDisk(&state);
      origin = P.center + p.x * P.defocusU + p.y * P.defocusV;
    }
    var time = 0.0;
    if (HAS_MOTION) { time = P.shutterOpen + (P.shutterClose - P.shutterOpen) * random(&state); }
    if (integrator == INT_PATH) { sum += rayColor(origin, pixelSample - origin, time, &state); }
    else { sum += directColor(origin, pixelSample - origin, time, integrator, &state); }
  }
  let o = 3u * pixelIndex;
  accum[o] += sum.x;
  accum[o + 1u] += sum.y;
  accum[o + 2u] += sum.z;
}
