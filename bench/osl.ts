/**
 * Banc d'essai du WGSL généré par le lecteur OSL (osl/wgsl.ts) : un shader qui emploie tout le
 * sous-ensemble lu (types, opérateurs, fonctions, if / else, Ci = / +=) est exécuté sur le GPU pour des
 * globals tirées au hasard, et ses lobes sont comparés à ceux de l'interpréteur CPU (même nombre, mêmes
 * closures, mêmes poids et paramètres à la précision float32 près). Lancé par scripts/parity-gpu.mjs
 * (bench.html?auto=osl).
 */
import { CLOSURE_IDS } from '../src/engine/closures';
import { compileOsl } from '../src/engine/osl/compile';
import { packParamValues, shaderWgsl, varyingWgsl } from '../src/engine/osl/wgsl';
import { bindShader, flatten } from '../src/engine/shaders';
import { Rng } from '../src/engine/rng';
import { Vec3 } from '../src/engine/vec3';

export const EVERYTHING_OSL = `surface everything (float k = 0.5, int n = 3 [[ int min = 0, int max = 9 ]], color Cs = color(0.1, 0.2, 0.3), vector V = vector(0, 1, 0), point Q = 0, normal M = 1)
{
    int a = 7 / n;
    a += 2;
    a /= 2;
    a *= 3;
    float f = a;
    f -= 0.5;
    f /= 2;
    color c = 0;
    c[1] = a;
    c[a - 4] += 1;
    c *= 2;
    c += k;
    c = -c;
    vector w = cross(V, normalize(I)) + Q - M;
    float g = length(w) + distance(P, Q) + dot(w, N) + dot(Ng, V);
    float h = backfacing() ? 1 : 0.5;
    int b = backfacing();
    color m = mix(Cs, c, k) + clamp(c, 0, 1) + min(c, 0.5) + max(0.2, c) + pow(abs(c), 2) + mod(c, 0.3) + step(0.5, c) + smoothstep(0, 1, c);
    float s = sqrt(abs(g)) + floor(g) + ceil(g) + sin(g) + cos(g) + exp(-g * g) + log(1 + abs(g)) + float(a) + int(g) + pow(2, 3) + mod(5, 3) + clamp(g, 0, 1) + mix(0, 1, k) + step(0, g) + smoothstep(0, 1, g);
    if (!(s > 1) || (h == 1 && b != 0) || c == m) {
        Ci = m * diffuse(N) + s * Cs * reflection(N, k);
    } else if (g > 2.5 && a >= 4) {
        Ci = (dielectric(N, 1.5) + diffuse(N)) / 2 * k;
        Ci += 0.1 * color(f, g, h) * diffuse(N);
    } else {
        float z = 1;
        Ci = z * diffuse(N) / color(1, 2, 3);
    }
}`;

const IN = 10;
const OUT = 41;

export interface OslCheck {
  cases: number;
  bad: number;
  maxRel: number;
  firstBad?: string;
}

export async function oslCodegenCheck(device: GPUDevice, count = 512): Promise<OslCheck> {
  const shader = compileOsl(EVERYTHING_OSL);
  const { params } = bindShader({ type: 'shader', shader: shader.name, osl: EVERYTHING_OSL, params: {} });
  const values: number[] = [];
  packParamValues(shader, params, values);

  // Des globals sur une grille de 1/64 : exactes en float32, le CPU et le GPU partent des mêmes nombres.
  const rng = new Rng(3);
  const r = () => Math.round((rng.random() * 4 - 2) * 64) / 64;
  const cases: number[] = [];
  const expected: number[][] = [];
  for (let k = 0; k < count; k++) {
    const P = new Vec3(r(), r(), r());
    const I = new Vec3(r(), r(), r());
    const N = new Vec3(0, 1, 0);
    const backfacing = rng.random() < 0.5;
    cases.push(P.x, P.y, P.z, I.x, I.y, I.z, N.x, N.y, N.z, backfacing ? 1 : 0);
    const lobes = flatten(shader.surface({ P, I, N, Ng: N, backfacing }, params, { diffuse: 'lambert' }));
    expected.push([
      lobes.length,
      ...lobes.flatMap((l) => {
        const p = l.params as { fuzz?: number; eta?: number };
        return [l.weight.x, l.weight.y, l.weight.z, CLOSURE_IDS.indexOf(l.id), p.fuzz ?? p.eta ?? 0];
      }),
    ]);
  }

  const code = `struct Lobe { weight: vec3f, param: f32, closure: u32, _p0: u32, _p1: u32, _p2: u32, };
@group(0) @binding(3) var<storage, read> lobes: array<Lobe>;
@group(0) @binding(0) var<storage, read> inp: array<f32>;
@group(0) @binding(1) var<storage, read_write> outp: array<f32>;
${varyingWgsl([shaderWgsl(shader, 'osl_1')])}
@compute @workgroup_size(1) fn main(@builtin(global_invocation_id) g: vec3u) {
  let o = g.x * ${IN}u;
  let v = vec3f(inp[o + 3u], inp[o + 4u], inp[o + 5u]);
  let n = shadeVarying(1u, 0u, vec3f(inp[o], inp[o + 1u], inp[o + 2u]), v, vec3f(inp[o + 6u], inp[o + 7u], inp[o + 8u]), inp[o + 9u] > 0.5);
  let w = g.x * ${OUT}u;
  outp[w] = f32(n);
  for (var k = 0u; k < n; k++) {
    let l = lobeAt(0xFFFFFFFFu, k);
    let q = w + 1u + k * 5u;
    outp[q] = l.weight.x;
    outp[q + 1u] = l.weight.y;
    outp[q + 2u] = l.weight.z;
    outp[q + 3u] = f32(l.closure);
    outp[q + 4u] = l.param;
  }
}`;
  const module = device.createShaderModule({ code });
  const info = await module.getCompilationInfo();
  const errors = info.messages.filter((m) => m.type === 'error');
  if (errors.length) throw new Error(errors.map((m) => `${m.lineNum}:${m.linePos} ${m.message}`).join('\n'));
  const pipeline = device.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'main' } });
  const upload = (a: Float32Array) => {
    const b = device.createBuffer({ size: Math.max(16, a.byteLength), usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(b, 0, a);
    return b;
  };
  const size = count * OUT * 4;
  const outp = device.createBuffer({ size, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
  const staging = device.createBuffer({ size, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  const bindGroup = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: upload(new Float32Array(cases)) } },
      { binding: 1, resource: { buffer: outp } },
      { binding: 3, resource: { buffer: upload(new Float32Array(8)) } },
      { binding: 4, resource: { buffer: upload(new Float32Array(values)) } },
    ],
  });
  const enc = device.createCommandEncoder();
  const pass = enc.beginComputePass();
  pass.setPipeline(pipeline);
  pass.setBindGroup(0, bindGroup);
  pass.dispatchWorkgroups(count);
  pass.end();
  enc.copyBufferToBuffer(outp, 0, staging, 0, size);
  device.queue.submit([enc.finish()]);
  await staging.mapAsync(GPUMapMode.READ);
  const got = new Float32Array(staging.getMappedRange().slice(0));
  staging.unmap();

  const res: OslCheck = { cases: count, bad: 0, maxRel: 0 };
  expected.forEach((e, k) => {
    const g = got.subarray(k * OUT, k * OUT + e.length);
    const fail = (what: string) => {
      res.bad++;
      res.firstBad ??= `cas ${k} : ${what}`;
    };
    if (g[0] !== e[0]) return fail(`${g[0]} lobes au lieu de ${e[0]}`);
    for (let j = 1; j < e.length; j++) {
      const rel = Math.abs(g[j] - e[j]) / Math.max(1, Math.abs(e[j]));
      res.maxRel = Math.max(res.maxRel, rel);
      if (rel > 1e-4) return fail(`valeur ${j} : ${g[j]} au lieu de ${e[j]}`);
    }
  });
  return res;
}
