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
};

// 0 = lambertian, 1 = metal, 2 = dielectric. param = fuzz (metal) ou indice de réfraction (verre).
struct Sphere {
  center: vec3f, radius: f32,
  albedo: vec3f, param: f32,
  matType: u32, _p0: u32, _p1: u32, _p2: u32,
};

@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> spheres: array<Sphere>;
@group(0) @binding(2) var<storage, read_write> accum: array<f32>;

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
fn hitSphereT(s: Sphere, ro: vec3f, rd: vec3f, tMin: f32, tMax: f32) -> f32 {
  let oc = s.center - ro;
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

fn hitWorld(ro: vec3f, rd: vec3f, tMin: f32) -> Hit {
  var closest = 3.4e38;
  var best = -1;
  for (var i = 0u; i < P.sphereCount; i++) {
    let t = hitSphereT(spheres[i], ro, rd, tMin, closest);
    if (t < closest) { closest = t; best = i32(i); }
  }
  var hit: Hit;
  hit.index = best;
  if (best < 0) { return hit; }
  let s = spheres[best];
  hit.t = closest;
  hit.p = ro + closest * rd;
  let outward = (hit.p - s.center) / s.radius;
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
fn directColor(ro: vec3f, rd: vec3f, integrator: u32) -> vec3f {
  if (integrator == INT_BACKGROUND) { return background(rd); }
  let rec = hitWorld(ro, rd, P.tMin);
  if (rec.index < 0) { return background(rd); }
  if (integrator == INT_NORMALS) { return 0.5 * (rec.normal + vec3f(1.0)); }
  let s = spheres[rec.index];
  return select(s.albedo, vec3f(1.0), s.matType == 2u);
}

// ray_color en boucle, comme rayColor() en TS.
fn rayColor(ro0: vec3f, rd0: vec3f, state: ptr<function, u32>) -> vec3f {
  var ro = ro0;
  var rd = rd0;
  var throughput = vec3f(1.0);
  for (var depth = P.maxDepth; depth > 0u; depth--) {
    let rec = hitWorld(ro, rd, P.tMin);
    if (rec.index < 0) { return throughput * background(rd); }
    let s = spheres[rec.index];
    var dir: vec3f;
    var attenuation: vec3f;
    if (s.matType == 0u) {
      if ((P.flags & 16u) != 0u) {
        // Chapitre 9.1 : un vecteur unitaire au hasard, retourné s'il part sous la surface (random_on_hemisphere).
        let u = randomUnitVector(state);
        dir = select(-u, u, dot(u, rec.normal) > 0.0);
      } else {
        dir = rec.normal + randomUnitVector(state);
        if (nearZero(dir)) { dir = rec.normal; }
      }
      attenuation = s.albedo;
    } else if (s.matType == 1u) {
      let reflected = reflectV(rd, rec.normal);
      dir = normalize(reflected) + s.param * randomUnitVector(state);
      if (dot(dir, rec.normal) <= 0.0) { return vec3f(0.0); }
      attenuation = s.albedo;
    } else {
      let ri = select(s.param, 1.0 / s.param, rec.frontFace);
      let unitDirection = normalize(rd);
      let cosTheta = min(dot(-unitDirection, rec.normal), 1.0);
      let sinTheta = sqrt(1.0 - cosTheta * cosTheta);
      let cannotRefract = ri * sinTheta > 1.0;
      // Comme en TS : le tirage n'a lieu que si la réfraction est possible (évaluation court-circuitée).
      var doReflect = cannotRefract;
      if (!cannotRefract) { doReflect = reflectance(cosTheta, ri) > random(state); }
      if (doReflect) { dir = reflectV(unitDirection, rec.normal); }
      else { dir = refractV(unitDirection, rec.normal, ri); }
      attenuation = vec3f(1.0);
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
      ox = random(&state) - 0.5;
      oy = random(&state) - 0.5;
    }
    let pixelSample = P.pixel00 + (f32(i) + ox) * P.deltaU + (f32(j) + oy) * P.deltaV;
    var origin = P.center;
    if (P.defocusAngle > 0.0) {
      let p = randomInUnitDisk(&state);
      origin = P.center + p.x * P.defocusU + p.y * P.defocusV;
    }
    if (integrator == INT_PATH) { sum += rayColor(origin, pixelSample - origin, &state); }
    else { sum += directColor(origin, pixelSample - origin, integrator); }
  }
  let o = 3u * pixelIndex;
  accum[o] += sum.x;
  accum[o + 1u] += sum.y;
  accum[o + 2u] += sum.z;
}
