import { describe, expect, it } from 'vitest';
import { compileOsl, OslError } from '../src/engine/osl/compile';
import { flatten, SHADERS, type ParamValues, type ShaderGlobals } from '../src/engine/shaders';
import { compileScene, traceSample } from '../src/engine/cpu/tracer';
import { packScene } from '../src/engine/gpu/pack';
import type { Scene } from '../src/engine/scene';
import { finalScene } from '../src/scenes/final';
import { TILES_OSL, withOslTiles } from '../src/scenes/mixed';
import { EVERYTHING_OSL } from '../bench/osl';
import { EDITOR_PRESETS } from '../src/app/figures/osl';
import { Rng } from '../src/engine/rng';
import { Vec3 } from '../src/engine/vec3';

const opts = { diffuse: 'lambert' as const };

/** Des globals et des paramètres au hasard, pour comparer deux shaders sur beaucoup de cas. */
function randomCase(rng: Rng, shader: (typeof SHADERS)[string]): { sg: ShaderGlobals; params: ParamValues } {
  const v = () => new Vec3(rng.random() * 2 - 1, rng.random() * 2 - 1, rng.random() * 2 - 1);
  const n = v();
  const sg: ShaderGlobals = { P: v(), I: v(), N: n, Ng: n, backfacing: rng.random() < 0.5 };
  const params: ParamValues = {};
  for (const p of shader.params) {
    params[p.id] = p.type === 'color' ? new Vec3(rng.random(), rng.random(), rng.random()) : p.min + rng.random() * (p.max - p.min);
  }
  return { sg, params };
}

const lobesOf = (c: ReturnType<(typeof SHADERS)[string]['surface']>) =>
  flatten(c).map((l) => ({ id: l.id, params: l.params, weight: l.weight.toArray() }));

describe('lecteur OSL', () => {
  // Le lecteur ne lit que les shaders de surface : la source d'un volume est une référence.
  for (const [name, shader] of Object.entries(SHADERS).filter(([, s]) => !s.osl.startsWith('volume '))) {
    it(`${name}.osl lu et exécuté donne les mêmes lobes que le shader écrit à la main, au bit près`, () => {
      const osl = compileOsl(shader.osl);
      expect(osl.name).toBe(shader.name);
      expect(osl.uniform).toBe(shader.uniform);
      expect(osl.varying).toBe(false);
      expect(osl.params.map((p) => [p.id, p.type, p.default, p.min, p.max])).toEqual(shader.params.map((p) => [p.id, p.type, p.default, p.min, p.max]));
      const rng = new Rng(7);
      for (let k = 0; k < 200; k++) {
        const { sg, params } = randomCase(rng, shader);
        for (const o of [opts, { diffuse: 'hemisphere' as const }]) {
          expect(lobesOf(osl.surface(sg, params, o))).toEqual(lobesOf(shader.surface(sg, params, o)));
        }
      }
    });
  }

  it('un motif qui lit P est « varying » et change selon le point', () => {
    const osl = compileOsl(`
surface checker [[ string help = "Damier" ]]
(
    color Ca = color(0.2, 0.3, 0.1),
    color Cb = 0.9,
    float scale = 10 [[ float min = 1, float max = 40 ]]
)
{
    float s = sin(scale * P[0]) * sin(scale * P[2]);
    color c = s < 0 ? Ca : Cb;
    Ci = c * diffuse(N);
}`);
    expect(osl.varying).toBe(true);
    expect(osl.uniform).toBe(false);
    expect(osl.params[0].default).toEqual([0.2, 0.3, 0.1]);
    expect(osl.params[2]).toMatchObject({ id: 'scale', default: 10, min: 1, max: 40 });
    const params: ParamValues = { Ca: new Vec3(0.2, 0.3, 0.1), Cb: new Vec3(0.9, 0.9, 0.9), scale: 10 };
    const at = (x: number, z: number) => {
      const n = new Vec3(0, 1, 0);
      return flatten(osl.surface({ P: new Vec3(x, 0, z), I: n.neg(), N: n, Ng: n, backfacing: false }, params, opts))[0].weight.toArray();
    };
    expect(at(0.1, 0.1)).toEqual([0.9, 0.9, 0.9]);
    expect(at(-0.1, 0.1)).toEqual([0.2, 0.3, 0.1]);
  });

  it('if / else, +=, composantes, entiers, et Ci absent', () => {
    const osl = compileOsl(`
surface t (float k = 0.5)
{
    int a = 7 / 2;
    color c = 0;
    c[1] = a;
    c += 1;
    if (k > 0.25 && a == 3) {
        Ci = c * diffuse(N);
        Ci += k * reflection(N, 0.1);
    } else
        Ci = dielectric(N, 1.5) / 2;
}`);
    const sg = { P: Vec3.zero, I: new Vec3(0, -1, 0), N: new Vec3(0, 1, 0), Ng: new Vec3(0, 1, 0), backfacing: false };
    const lobes = flatten(osl.surface(sg, { k: 0.5 }, opts));
    expect(lobes.map((l) => [l.id, l.weight.toArray()])).toEqual([
      ['diffuse', [1, 4, 1]],
      ['reflection', [0.5, 0.5, 0.5]],
    ]);
    expect(flatten(osl.surface(sg, { k: 0 }, opts)).map((l) => [l.id, l.weight.toArray()])).toEqual([['dielectric', [0.5, 0.5, 0.5]]]);
    expect(flatten(compileOsl('surface vide () { float x = 1; }').surface(sg, {}, opts))).toEqual([]);
  });

  const fails = (src: string) => {
    try {
      compileOsl(src);
    } catch (e) {
      expect(e).toBeInstanceOf(OslError);
      return e as OslError;
    }
    throw new Error('aucune erreur');
  };

  it('les erreurs donnent la ligne et la colonne', () => {
    let e = fails('surface s ()\n{\n    Ci = Cs * diffuse(N);\n}');
    expect(e.pos).toEqual({ line: 3, col: 10 });
    expect(e.message).toContain('Cs');
    e = fails('surface s (color Cs = 1)\n{\n  Ci = Cs * diffuse(N)\n}');
    expect(e.pos.line).toBe(4);
    e = fails('surface s () {\n  Ci = diffuse(normalize(P));\n}');
    expect(e.pos).toEqual({ line: 2, col: 16 });
    e = fails('surface s () { Ci = 1; }');
    expect(e.message).toContain('closure');
    e = fails('surface s () { Ci = diffuse(N) * diffuse(N); }');
    expect(e.message).toContain('closure');
    e = fails('surface s () { float x = foo(1); }');
    expect(e.message).toContain('foo');
    e = fails('surface s () { for (int i = 0; i < 2; i += 1) {} }');
    expect(e.message).toContain('for');
  });

  it('une scène dont les matériaux portent leur source OSL rend la même image que les shaders écrits à la main', () => {
    const scene = finalScene({ imageWidth: 40, maxDepth: 10 });
    const asOsl: Scene = {
      ...scene,
      materials: Object.fromEntries(
        Object.entries(scene.materials).map(([path, m]) => {
          if (m.type === 'lambertian') return [path, { type: 'shader', shader: 'matte', osl: SHADERS.matte.osl, params: { Cs: m.albedo } }];
          if (m.type === 'metal') return [path, { type: 'shader', shader: 'metal', osl: SHADERS.metal.osl, params: { Cs: m.albedo, fuzz: m.fuzz } }];
          if (m.type === 'dielectric') return [path, { type: 'shader', shader: 'glass', osl: SHADERS.glass.osl, params: { ior: m.refractionIndex } }];
          return [path, m];
        }),
      ),
    };
    const a = compileScene(scene);
    const b = compileScene(asOsl);
    for (let j = 0; j < 22; j += 3) {
      for (let i = 0; i < 40; i += 3) expect(traceSample(b, i, j, 0).color.toArray()).toEqual(traceSample(a, i, j, 0).color.toArray());
    }
    // Sur le GPU aussi, rien ne change : ces shaders ne lisent pas P, I ou N, ils restent une table de lobes.
    expect(packScene(asOsl)).toEqual(packScene(scene));
  });

  it('un shader qui lit P part en WGSL généré : une fonction par source, les valeurs dans oslParams', () => {
    const scene = withOslTiles(finalScene({ imageWidth: 40 }));
    const packed = packScene(scene);
    expect(packed.wgsl).toContain('fn osl_1(sg: OslGlobals, base: u32)');
    expect(packed.wgsl).not.toContain('fn osl_2');
    expect(packed.wgsl).toContain('fn shadeVarying(');
    const mattes = Object.values(scene.materials).filter((m) => m.type === 'shader' && m.osl === TILES_OSL).length;
    expect(packed.oslParams!.length).toBe(mattes * 4);
    expect(packScene(finalScene({ imageWidth: 40 })).wgsl).toBeNull();
  });

  it('le shader du banc WGSL emploie tout le sous-ensemble et passe par ses trois branches', () => {
    const osl = compileOsl(EVERYTHING_OSL);
    expect(osl.varying).toBe(true);
    const counts = new Set<number>();
    for (let k = 0; k < 200; k++) {
      const t = k / 200;
      const n = new Vec3(0, 1, 0);
      const sg = { P: new Vec3(4 * t - 2, Math.sin(9 * t), 1 - 2 * t), I: new Vec3(Math.cos(7 * t), -1, t), N: n, Ng: n, backfacing: k % 2 === 0 };
      counts.add(flatten(osl.surface(sg, Object.fromEntries(osl.params.map((p) => [p.id, typeof p.default === 'number' ? p.default : Vec3.fromArray(p.default)])), opts)).length);
    }
    expect([...counts].sort()).toEqual([1, 2, 3]);
  });

  it("les sources de départ de l'éditeur se lisent, et leurs réglages sont des paramètres du shader", () => {
    for (const p of EDITOR_PRESETS) {
      const s = compileOsl(p.source);
      expect(s.name).toBe(p.name);
      for (const id of Object.keys(p.params)) expect(s.params.map((q) => q.id)).toContain(id);
    }
    expect(compileOsl(EDITOR_PRESETS.find((p) => p.name === 'tiles')!.source).varying).toBe(true);
  });
});
