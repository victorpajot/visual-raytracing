"""vec3 du livre, avec numpy : un point, une direction ou une couleur est un np.array de 3 réels."""

import math

import numpy as np

from .rng import Rng


def vec3(x: float, y: float, z: float) -> np.ndarray:
    return np.array([x, y, z], dtype=np.float64)


def length_squared(v: np.ndarray) -> float:
    return float(v[0] * v[0] + v[1] * v[1] + v[2] * v[2])


def length(v: np.ndarray) -> float:
    return math.sqrt(length_squared(v))


def dot(u: np.ndarray, v: np.ndarray) -> float:
    # Écrit à la main plutôt que np.dot pour garder l'ordre des opérations du livre
    # (et donc les mêmes arrondis que le moteur TypeScript).
    return float(u[0] * v[0] + u[1] * v[1] + u[2] * v[2])


def cross(u: np.ndarray, v: np.ndarray) -> np.ndarray:
    return vec3(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])


def unit_vector(v: np.ndarray) -> np.ndarray:
    return v * (1.0 / length(v))


def near_zero(v: np.ndarray) -> bool:
    s = 1e-8
    return abs(v[0]) < s and abs(v[1]) < s and abs(v[2]) < s


def random_vec3(rng: Rng, lo: float = 0.0, hi: float = 1.0) -> np.ndarray:
    x = rng.range(lo, hi)
    y = rng.range(lo, hi)
    z = rng.range(lo, hi)
    return vec3(x, y, z)


def random_in_unit_disk(rng: Rng) -> np.ndarray:
    while True:
        x = rng.range(-1, 1)
        y = rng.range(-1, 1)
        p = vec3(x, y, 0)
        if length_squared(p) < 1:
            return p


def random_unit_vector(rng: Rng) -> np.ndarray:
    while True:
        p = random_vec3(rng, -1, 1)
        lensq = length_squared(p)
        if 1e-160 < lensq <= 1:
            return p * (1.0 / math.sqrt(lensq))


def random_on_hemisphere(rng: Rng, normal: np.ndarray) -> np.ndarray:
    """Chapitre 9.1 : un vecteur unitaire au hasard, retourné s'il part sous la surface."""
    on_unit_sphere = random_unit_vector(rng)
    if dot(on_unit_sphere, normal) > 0.0:
        return on_unit_sphere
    return -on_unit_sphere


def reflect(v: np.ndarray, n: np.ndarray) -> np.ndarray:
    return v - n * (2 * dot(v, n))


def refract(uv: np.ndarray, n: np.ndarray, etai_over_etat: float) -> np.ndarray:
    cos_theta = min(dot(-uv, n), 1.0)
    r_out_perp = (uv + n * cos_theta) * etai_over_etat
    r_out_parallel = n * -math.sqrt(abs(1.0 - length_squared(r_out_perp)))
    return r_out_perp + r_out_parallel
