import { describe, expect, it } from 'vitest';
import { decimal, decompose, fromWindow, readable, toFloat32, STEPS_32 } from '../src/app/figures/floats';

describe('flottants', () => {
  it('range 1 dans la fenêtre [1, 2) à la graduation 0', () => {
    const p = decompose(1);
    expect(p.sign).toBe(0);
    expect(p.exponent).toBe(0);
    expect(p.mantissa).toBe(0);
    expect(p.bits.exponent).toBe('01111111');
    expect(p.bits.mantissa).toBe('0'.repeat(23));
    // Le pas de la fenêtre [1, 2) : 2^-23, un peu plus d'un dix-millionième.
    expect(p.step).toBeCloseTo(1.1920929e-7, 14);
  });

  it('met 1,5 au milieu de la fenêtre [1, 2)', () => {
    const p = decompose(1.5);
    expect(p.exponent).toBe(0);
    expect(p.mantissa).toBe(STEPS_32 / 2);
  });

  it('ne tombe pas juste sur 3,14 ni sur 0,1', () => {
    expect(toFloat32(3.14).toPrecision(15)).toBe('3.14000010490417');
    expect(toFloat32(0.1).toPrecision(15)).toBe('0.100000001490116');
    expect(decompose(3.14).exponent).toBe(1);
    expect(decompose(0.1).exponent).toBe(-4);
  });

  it('refabrique un nombre depuis sa fenêtre et sa position', () => {
    expect(fromWindow(0, 0)).toBe(1);
    expect(fromWindow(0, STEPS_32 / 2)).toBe(1.5);
    expect(fromWindow(3, 0)).toBe(8);
    const p = decompose(3.14);
    expect(fromWindow(p.exponent, p.mantissa)).toBe(toFloat32(3.14));
  });

  it('écrit les nombres sans notation scientifique ni chiffres inventés', () => {
    expect(readable(1)).toBe('1');
    expect(readable(toFloat32(3.14))).toBe('3.1400001');
    expect(readable(1.5)).toBe('1.5');
    expect(readable(2 ** 30)).toBe('1073741824');
    // Le pas d'une fenêtre ne s'écrit jamais 2,38e-7 : on veut voir les zéros.
    expect(decimal(2 ** -22)).toBe('0.00000024');
    expect(decimal(128)).toBe('128');
  });

  it('double le pas à chaque fenêtre', () => {
    expect(decompose(1024).step).toBe(2 ** -13);
    // Au-delà de 2^23, float32 ne compte plus de un en un : le pas vaut 1, puis 2, puis 4…
    expect(decompose(2 ** 23).step).toBe(1);
    expect(decompose(2 ** 24).step).toBe(2);
  });
});
