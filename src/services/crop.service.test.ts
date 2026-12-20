import { describe, expect, it } from 'vitest';
import { calculateCropBounds } from './crop.service';

describe('calculateCropBounds', () => {
  it('maps CSS pixel coordinates accurately at 1x DPR', () => {
    expect(
      calculateCropBounds(
        {
          x: 100,
          y: 50,
          width: 300,
          height: 200,
          viewportWidth: 1000,
          viewportHeight: 800,
          devicePixelRatio: 1,
        },
        1000,
        800,
      ),
    ).toEqual({ sx: 100, sy: 50, sw: 300, sh: 200 });
  });

  it('scales accurately using image/viewport ratio on HiDPI displays and zoom', () => {
    expect(
      calculateCropBounds(
        {
          x: 100,
          y: 50,
          width: 200,
          height: 150,
          viewportWidth: 800,
          viewportHeight: 600,
          devicePixelRatio: 2,
        },
        2000,
        1500,
      ),
    ).toEqual({ sx: 250, sy: 125, sw: 500, sh: 375 });
  });

  it('clamps bounds that extend past the image edge', () => {
    expect(
      calculateCropBounds(
        {
          x: 750,
          y: 550,
          width: 200,
          height: 200,
          viewportWidth: 800,
          viewportHeight: 600,
          devicePixelRatio: 1,
        },
        800,
        600,
      ),
    ).toEqual({ sx: 750, sy: 550, sw: 50, sh: 50 });
  });

  it('returns null for invalid image or selection dimensions', () => {
    expect(
      calculateCropBounds(
        {
          x: 10,
          y: 10,
          width: 0,
          height: 20,
          viewportWidth: 800,
          viewportHeight: 600,
          devicePixelRatio: 1,
        },
        800,
        600,
      ),
    ).toBeNull();

    expect(
      calculateCropBounds(
        {
          x: 10,
          y: 10,
          width: 20,
          height: 20,
          viewportWidth: 800,
          viewportHeight: 600,
          devicePixelRatio: 1,
        },
        0,
        600,
      ),
    ).toBeNull();
  });
});
