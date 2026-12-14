"""camera du livre (chapitres 4, 8, 12, 13) : rayons, antialiasing, défocus, et la boucle de rendu."""

import math

import numpy as np

from .hittable import HittableList
from .ray import Ray
from .rng import Rng, sample_seed
from .vec3 import cross, random_in_unit_disk, unit_vector, vec3


def degrees_to_radians(deg: float) -> float:
    return deg * math.pi / 180


class Camera:
    def __init__(self, aspect_ratio=16 / 9, image_width=400, vfov=90.0, lookfrom=(0, 0, 0), lookat=(0, 0, -1),
                 vup=(0, 1, 0), defocus_angle=0.0, focus_dist=10.0, samples_per_pixel=10, max_depth=10,
                 seed=0, t_min=0.001, focal_length=None, vertical_aperture=None):
        self.image_width = image_width
        self.image_height = max(1, int(image_width / aspect_ratio))
        self.samples_per_pixel = samples_per_pixel
        self.max_depth = max_depth
        self.seed = seed
        self.t_min = t_min
        self.defocus_angle = defocus_angle

        self.center = vec3(*lookfrom)
        if focal_length and vertical_aperture:
            # Capteur explicite (leçons, UsdGeomCamera) : hauteur exacte, comme src/engine/camera.ts.
            viewport_height = (vertical_aperture * focus_dist) / focal_length
        else:
            theta = degrees_to_radians(vfov)
            h = math.tan(theta / 2)
            viewport_height = 2 * h * focus_dist
        viewport_width = viewport_height * (self.image_width / self.image_height)

        # Repère de la caméra : u à droite, v en haut, w vers l'arrière.
        w = unit_vector(self.center - vec3(*lookat))
        u = unit_vector(cross(vec3(*vup), w))
        v = cross(w, u)

        viewport_u = u * viewport_width
        viewport_v = -v * viewport_height
        self.pixel_delta_u = viewport_u * (1.0 / self.image_width)
        self.pixel_delta_v = viewport_v * (1.0 / self.image_height)

        viewport_upper_left = self.center - w * focus_dist - viewport_u * (1.0 / 2) - viewport_v * (1.0 / 2)
        self.pixel00_loc = viewport_upper_left + (self.pixel_delta_u + self.pixel_delta_v) * 0.5

        defocus_radius = focus_dist * math.tan(degrees_to_radians(defocus_angle / 2))
        self.defocus_disk_u = u * defocus_radius
        self.defocus_disk_v = v * defocus_radius

    def get_ray(self, i: int, j: int, rng: Rng) -> Ray:
        """Un rayon tiré au hasard dans le carré du pixel (i, j), depuis le disque de défocus."""
        ox = rng.random() - 0.5
        oy = rng.random() - 0.5
        pixel_sample = self.pixel00_loc + self.pixel_delta_u * (i + ox) + self.pixel_delta_v * (j + oy)
        origin = self.center
        if self.defocus_angle > 0:
            p = random_in_unit_disk(rng)
            origin = self.center + self.defocus_disk_u * p[0] + self.defocus_disk_v * p[1]
        return Ray(origin, pixel_sample - origin)

    def ray_color(self, r: Ray, world: HittableList, rng: Rng, path=None) -> np.ndarray:
        """ray_color en boucle : on multiplie l'atténuation à chaque rebond."""
        throughput = vec3(1, 1, 1)
        for _ in range(self.max_depth):
            rec = world.hit(r, self.t_min, math.inf)
            if rec is None:
                if path is not None:
                    path.append(("background", None))
                unit_direction = unit_vector(r.direction)
                a = 0.5 * (unit_direction[1] + 1.0)
                return throughput * (vec3(1, 1, 1) * (1.0 - a) + vec3(0.5, 0.7, 1.0) * a)
            scattered = rec.material.scatter(r, rec, rng)
            if path is not None:
                path.append(("scatter" if scattered else "absorbed", rec.index))
            if scattered is None:
                return vec3(0, 0, 0)
            attenuation, r = scattered
            throughput = throughput * attenuation
        return vec3(0, 0, 0)

    def sample(self, world: HittableList, i: int, j: int, s: int, path=None) -> np.ndarray:
        """Le sample s du pixel (i, j). Sa graine ne dépend que de (graine, pixel, sample)."""
        rng = Rng(sample_seed(self.seed, j * self.image_width + i, s))
        r = self.get_ray(i, j, rng)
        return self.ray_color(r, world, rng, path)

    def render(self, world: HittableList, progress=True) -> np.ndarray:
        """Image en couleur linéaire (hauteur, largeur, 3), moyenne des samples."""
        image = np.zeros((self.image_height, self.image_width, 3))
        for j in range(self.image_height):
            if progress:
                print(f"\rLignes restantes : {self.image_height - j} ", end="", flush=True)
            for i in range(self.image_width):
                pixel_color = vec3(0, 0, 0)
                for s in range(self.samples_per_pixel):
                    pixel_color = pixel_color + self.sample(world, i, j, s)
                image[j, i] = pixel_color / self.samples_per_pixel
        if progress:
            print("\rTerminé.                ")
        return image


def to_srgb8(image: np.ndarray) -> np.ndarray:
    """write_color : gamma 2 (racine carrée), clamp [0, 0.999], ×256."""
    gamma = np.sqrt(np.maximum(image, 0))
    return (256 * np.clip(gamma, 0, 0.999)).astype(np.uint8)
