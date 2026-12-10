"""hittable, sphere, hittable_list (chapitres 5 et 6)."""

import math
from dataclasses import dataclass

import numpy as np

from .ray import Ray
from .vec3 import dot, length_squared


@dataclass
class HitRecord:
    p: np.ndarray
    normal: np.ndarray
    t: float
    front_face: bool
    material: object
    index: int


@dataclass
class Sphere:
    center: np.ndarray
    radius: float
    material: object

    def hit_t(self, r: Ray, t_min: float, t_max: float):
        """Renvoie le t de l'intersection la plus proche dans (t_min, t_max), ou None."""
        oc = self.center - r.origin
        a = length_squared(r.direction)
        h = dot(r.direction, oc)
        c = length_squared(oc) - self.radius * self.radius
        discriminant = h * h - a * c
        if discriminant < 0:
            return None
        sqrtd = math.sqrt(discriminant)

        root = (h - sqrtd) / a
        if root <= t_min or t_max <= root:
            root = (h + sqrtd) / a
            if root <= t_min or t_max <= root:
                return None
        return root


class HittableList:
    def __init__(self, objects=None):
        self.objects = list(objects or [])

    def hit(self, r: Ray, t_min: float, t_max: float):
        """Le hit le plus proche gagne."""
        closest = t_max
        best = -1
        for i, obj in enumerate(self.objects):
            t = obj.hit_t(r, t_min, closest)
            if t is not None:
                closest = t
                best = i
        if best < 0:
            return None
        s = self.objects[best]
        p = r.at(closest)
        outward_normal = (p - s.center) * (1.0 / s.radius)
        front_face = dot(r.direction, outward_normal) < 0
        normal = outward_normal if front_face else -outward_normal
        return HitRecord(p, normal, closest, front_face, s.material, best)
