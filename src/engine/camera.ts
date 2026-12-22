/**
 * Calcul de la caméra du livre (chapitres 4, 12, 13) à partir des paramètres de la scène.
 * Le résultat est partagé : le moteur CPU l'utilise directement, le moteur GPU le reçoit
 * en uniform, la vue coulisses s'en sert pour dessiner le viewport et la grille de pixels.
 */
import { cross, unitVector, Vec3 } from './vec3';
import type { CameraParams } from './scene';

export interface CameraGeometry {
  imageWidth: number;
  imageHeight: number;
  center: Vec3;
  /** Centre du pixel (0, 0), en haut à gauche. */
  pixel00: Vec3;
  pixelDeltaU: Vec3;
  pixelDeltaV: Vec3;
  /** Repère de la caméra : u vers la droite, v vers le haut, w vers l'arrière. */
  u: Vec3;
  v: Vec3;
  w: Vec3;
  viewportWidth: number;
  viewportHeight: number;
  /** Coin haut gauche du viewport (sur le plan de mise au point). */
  viewportUpperLeft: Vec3;
  defocusAngle: number;
  defocusDiskU: Vec3;
  defocusDiskV: Vec3;
  /** L'ouverture de l'obturateur, [début, fin] ; null = pas de flou de mouvement. */
  shutter: [number, number] | null;
}

export function degreesToRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function cameraGeometry(p: CameraParams): CameraGeometry {
  const imageWidth = p.imageWidth;
  const imageHeight = Math.max(1, Math.trunc(imageWidth / p.aspectRatio));

  const center = Vec3.fromArray(p.lookfrom);
  // Capteur explicite (leçons, UsdGeomCamera) : hauteur exacte ; sinon le champ vertical du livre.
  const viewportHeight =
    p.focalLength && p.verticalAperture ? (p.verticalAperture * p.focusDist) / p.focalLength : 2 * Math.tan(degreesToRadians(p.vfov) / 2) * p.focusDist;
  const viewportWidth = viewportHeight * (imageWidth / imageHeight);

  const w = unitVector(center.sub(Vec3.fromArray(p.lookat)));
  const u = unitVector(cross(Vec3.fromArray(p.vup), w));
  const v = cross(w, u);

  const viewportU = u.scale(viewportWidth);
  const viewportV = v.neg().scale(viewportHeight);
  const pixelDeltaU = viewportU.div(imageWidth);
  const pixelDeltaV = viewportV.div(imageHeight);

  const viewportUpperLeft = center
    .sub(w.scale(p.focusDist))
    .sub(viewportU.div(2))
    .sub(viewportV.div(2));
  const pixel00 = viewportUpperLeft.add(pixelDeltaU.add(pixelDeltaV).scale(0.5));

  const defocusRadius = p.focusDist * Math.tan(degreesToRadians(p.defocusAngle / 2));

  return {
    imageWidth,
    imageHeight,
    center,
    pixel00,
    pixelDeltaU,
    pixelDeltaV,
    u,
    v,
    w,
    viewportWidth,
    viewportHeight,
    viewportUpperLeft,
    defocusAngle: p.defocusAngle,
    defocusDiskU: u.scale(defocusRadius),
    defocusDiskV: v.scale(defocusRadius),
    shutter: p.shutterClose === undefined ? null : [p.shutterOpen ?? 0, p.shutterClose],
  };
}
