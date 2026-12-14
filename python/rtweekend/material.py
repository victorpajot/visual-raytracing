"""Matériaux du tome 1 (chapitres 9 à 11). scatter renvoie (atténuation, rayon diffusé) ou None."""

import math
from dataclasses import dataclass

import numpy as np

from .ray import Ray
from .rng import Rng
from .vec3 import dot, near_zero, random_on_hemisphere, random_unit_vector, reflect, refract, unit_vector, vec3


@dataclass
class Lambertian:
    """La closure diffuse : variant 'lambert' (chapitre 9.4, le défaut) ou 'hemisphere' (chapitre 9.1)."""

    albedo: np.ndarray
    variant: str = "lambert"

    def scatter(self, r_in: Ray, rec, rng: Rng):
        if self.variant == "hemisphere":
            return self.albedo, Ray(rec.p, random_on_hemisphere(rng, rec.normal))
        scatter_direction = rec.normal + random_unit_vector(rng)
        if near_zero(scatter_direction):
            scatter_direction = rec.normal
        return self.albedo, Ray(rec.p, scatter_direction)


@dataclass
class Metal:
    albedo: np.ndarray
    fuzz: float

    def scatter(self, r_in: Ray, rec, rng: Rng):
        reflected = reflect(r_in.direction, rec.normal)
        reflected = unit_vector(reflected) + random_unit_vector(rng) * self.fuzz
        scattered = Ray(rec.p, reflected)
        if dot(scattered.direction, rec.normal) <= 0:
            return None
        return self.albedo, scattered


def reflectance(cosine: float, refraction_index: float) -> float:
    """Approximation de Schlick."""
    r0 = (1 - refraction_index) / (1 + refraction_index)
    r0 = r0 * r0
    return r0 + (1 - r0) * math.pow(1 - cosine, 5)


@dataclass
class Dielectric:
    refraction_index: float

    def scatter(self, r_in: Ray, rec, rng: Rng):
        ri = 1.0 / self.refraction_index if rec.front_face else self.refraction_index
        unit_direction = unit_vector(r_in.direction)
        cos_theta = min(dot(-unit_direction, rec.normal), 1.0)
        sin_theta = math.sqrt(1.0 - cos_theta * cos_theta)
        cannot_refract = ri * sin_theta > 1.0
        if cannot_refract or reflectance(cos_theta, ri) > rng.random():
            direction = reflect(unit_direction, rec.normal)
        else:
            direction = refract(unit_direction, rec.normal, ri)
        return vec3(1, 1, 1), Ray(rec.p, direction)
