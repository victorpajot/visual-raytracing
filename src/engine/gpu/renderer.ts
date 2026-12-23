/**
 * Moteur WebGPU : accumule les samples dans un buffer float32 RGB (somme, comme le moteur CPU).
 * Le rendu est découpé en passes de quelques samples pour rester réactif et ne pas
 * déclencher le chien de garde du GPU (surtout sur mobile).
 */
import shaderSource from './pathtracer.wgsl?raw';
import { cameraGeometry, type CameraGeometry } from '../camera';
import type { Scene } from '../scene';
import { packParams, packScene, PARAMS_BYTES, type Feature, type PackedScene } from './pack';

/** Le source du path tracer, avec le code des shaders OSL qui lisent P, I ou N à la place du bloc @osl. */
export function withOsl(generated: string | null): string {
  if (!generated) return shaderSource;
  const begin = shaderSource.indexOf('// @osl-begin');
  const end = shaderSource.indexOf('// @osl-end');
  return shaderSource.slice(0, begin) + generated + '\n' + shaderSource.slice(end + '// @osl-end'.length);
}

/** Allume les blocs du tome 2 dont la scène a besoin (constantes HAS_… de pathtracer.wgsl). */
export function withFeatures(code: string, features: Feature[]): string {
  return features.reduce((src, f) => src.replace(`const HAS_${f}: bool = false;`, `const HAS_${f}: bool = true;`), code);
}

export async function requestDevice(): Promise<GPUDevice | null> {
  if (!('gpu' in navigator)) return null;
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) return null;
  return adapter.requestDevice();
}

export class GpuRenderer {
  readonly camera: CameraGeometry;
  private pipeline: GPUComputePipeline;
  private params: GPUBuffer;
  private spheres: GPUBuffer;
  private lobes: GPUBuffer;
  private ext: GPUBuffer;
  private bvh: PackedScene['bvh'];
  private sampling: PackedScene['sampling'];
  private oslParams: GPUBuffer | null = null;
  private accum: GPUBuffer;
  private bindGroup: GPUBindGroup;
  samplesDone = 0;

  constructor(
    private device: GPUDevice,
    private scene: Scene,
  ) {
    this.camera = cameraGeometry(scene.camera);
    const packed = packScene(scene);
    this.bvh = packed.bvh;
    this.sampling = packed.sampling;
    const module = device.createShaderModule({ code: withFeatures(withOsl(packed.wgsl), packed.features) });
    this.pipeline = device.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'main' } });

    this.params = device.createBuffer({ size: PARAMS_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.spheres = device.createBuffer({ size: packed.spheres.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(this.spheres, 0, packed.spheres);
    this.lobes = device.createBuffer({ size: packed.lobes.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(this.lobes, 0, packed.lobes);
    this.ext = device.createBuffer({ size: packed.ext.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(this.ext, 0, packed.ext as Uint32Array<ArrayBuffer>);
    if (packed.oslParams) {
      this.oslParams = device.createBuffer({ size: packed.oslParams.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
      device.queue.writeBuffer(this.oslParams, 0, packed.oslParams);
    }
    const pixels = this.camera.imageWidth * this.camera.imageHeight;
    this.accum = device.createBuffer({
      size: pixels * 3 * 4,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST,
    });
    this.bindGroup = device.createBindGroup({
      layout: this.pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: this.params } },
        { binding: 1, resource: { buffer: this.spheres } },
        { binding: 2, resource: { buffer: this.accum } },
        { binding: 3, resource: { buffer: this.lobes } },
        { binding: 5, resource: { buffer: this.ext } },
        // Les paramètres des shaders OSL exécutés à chaque impact (binding absent du WGSL sinon).
        ...(this.oslParams ? [{ binding: 4, resource: { buffer: this.oslParams } }] : []),
      ],
    });
  }

  /** Ajoute `count` samples par pixel et attend la fin du calcul. */
  async addSamples(count: number): Promise<void> {
    const { device } = this;
    device.queue.writeBuffer(this.params, 0, packParams(this.camera, this.scene, this.samplesDone, count, this.bvh, this.sampling));
    const enc = device.createCommandEncoder();
    const pass = enc.beginComputePass();
    pass.setPipeline(this.pipeline);
    pass.setBindGroup(0, this.bindGroup);
    pass.dispatchWorkgroups(Math.ceil(this.camera.imageWidth / 8), Math.ceil(this.camera.imageHeight / 8));
    pass.end();
    device.queue.submit([enc.finish()]);
    await device.queue.onSubmittedWorkDone();
    this.samplesDone += count;
  }

  /** Copie le buffer d'accumulation (somme des samples) vers le CPU. */
  async readAccum(): Promise<Float32Array> {
    const size = this.accum.size;
    const staging = this.device.createBuffer({ size, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
    const enc = this.device.createCommandEncoder();
    enc.copyBufferToBuffer(this.accum, 0, staging, 0, size);
    this.device.queue.submit([enc.finish()]);
    await staging.mapAsync(GPUMapMode.READ);
    const out = new Float32Array(staging.getMappedRange().slice(0));
    staging.unmap();
    staging.destroy();
    return out;
  }

  destroy(): void {
    this.params.destroy();
    this.spheres.destroy();
    this.lobes.destroy();
    this.ext.destroy();
    this.oslParams?.destroy();
    this.accum.destroy();
  }
}
