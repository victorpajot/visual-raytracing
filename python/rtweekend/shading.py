"""Shaders et closures, à la manière d'OSL : miroir de src/engine/closures.ts et src/engine/shaders.ts.

Un matériau de la scène devient un shader (matte, metal, glass, matte_metal) et ses paramètres. À
l'impact, le shader rend Ci : un arbre de closures pondérées. L'adaptateur l'aplatit en lobes, en
choisit un au prorata de son poids, le tire, et rend (atténuation, rayon diffusé), comme le
material::scatter du livre. Les opérations sont faites dans le même ordre qu'en TypeScript : les
valeurs sont identiques au bit près (tests/test_parity.py).
"""

import math
from dataclasses import dataclass

import numpy as np

from .ray import Ray
from .rng import Rng
from .vec3 import dot, near_zero, random_on_hemisphere, random_unit_vector, reflect, refract, unit_vector, vec3

ONE = vec3(1, 1, 1)
MAX_LOBES = 8


# ---- Closures : sample rend (direction, poids propre) ou None --------------------------------

def sample_diffuse(dir_in, n, rng: Rng, variant: str):
    if variant == "hemisphere":
        return random_on_hemisphere(rng, n), ONE
    direction = n + random_unit_vector(rng)
    if near_zero(direction):
        direction = n
    return direction, ONE


def sample_reflection(dir_in, n, rng: Rng, fuzz: float):
    reflected = reflect(dir_in, n)
    reflected = unit_vector(reflected) + random_unit_vector(rng) * fuzz
    if dot(reflected, n) <= 0:
        return None
    return reflected, ONE


def reflectance(cosine: float, refraction_index: float) -> float:
    """Approximation de Schlick (chapitre 11.4)."""
    r0 = (1 - refraction_index) / (1 + refraction_index)
    r0 = r0 * r0
    return r0 + (1 - r0) * math.pow(1 - cosine, 5)


def sample_dielectric(dir_in, n, rng: Rng, eta: float):
    unit_direction = unit_vector(dir_in)
    cos_theta = min(dot(-unit_direction, n), 1.0)
    sin_theta = math.sqrt(1.0 - cos_theta * cos_theta)
    cannot_refract = eta * sin_theta > 1.0
    if cannot_refract or reflectance(cos_theta, eta) > rng.random():
        direction = reflect(unit_direction, n)
    else:
        direction = refract(unit_direction, n, eta)
    return direction, ONE


SAMPLERS = {"diffuse": sample_diffuse, "reflection": sample_reflection, "dielectric": sample_dielectric}


# ---- L'arbre Ci : ("closure", nom, paramètre, poids) | ("mul", poids, arbre) | ("add", a, b) ----

def closure(name, param):
    return ("closure", name, param, ONE)


def mul(w, c):
    return ("mul", w if isinstance(w, np.ndarray) else vec3(w, w, w), c)


def add(a, b):
    return ("add", a, b)


def flatten(c, weight=ONE, out=None):
    """Aplatit l'arbre en lobes (nom, paramètre, poids accumulé)."""
    if out is None:
        out = []
    if len(out) >= MAX_LOBES:
        return out
    if c[0] == "mul":
        return flatten(c[2], weight * c[1], out)
    if c[0] == "add":
        flatten(c[1], weight, out)
        return flatten(c[2], weight, out)
    out.append((c[1], c[2], weight * c[3]))
    return out


def _mean(c) -> float:
    return float((c[0] + c[1] + c[2]) / 3)


def sample_lobes(lobes, dir_in, n, rng: Rng):
    """Un lobe au prorata de son poids, aucun tirage s'il est seul ; poids / probabilité du choix."""
    if not lobes:
        return None
    chosen, probability = 0, 1.0
    if len(lobes) > 1:
        total = 0.0
        for lobe in lobes:
            total += max(0.0, _mean(lobe[2]))
        if total <= 0:
            return None
        point = rng.random() * total
        chosen = len(lobes) - 1
        cumulative = 0.0
        for k, lobe in enumerate(lobes):
            cumulative += max(0.0, _mean(lobe[2]))
            if point < cumulative:
                chosen = k
                break
        probability = max(0.0, _mean(lobes[chosen][2])) / total
        if probability <= 0:
            return None
    name, param, weight = lobes[chosen]
    s = SAMPLERS[name](dir_in, n, rng, param)
    if s is None:
        return None
    direction, own = s
    w = weight * own
    return direction, (w if probability == 1.0 else w * (1.0 / probability))


# ---- Shaders : (sg, paramètres, variante du diffus) -> Ci --------------------------------------

def matte(sg, p, diffuse):
    return mul(p["Cs"] * p["Kd"], closure("diffuse", diffuse))


def metal(sg, p, diffuse):
    return mul(p["Cs"], closure("reflection", p["fuzz"]))


def glass(sg, p, diffuse):
    ior = p["ior"]
    return mul(p["Cs"], closure("dielectric", ior if sg["backfacing"] else 1.0 / ior))


def matte_metal(sg, p, diffuse):
    m = p["metal_weight"]
    return add(
        mul(1 - m, mul(p["Cs"], closure("diffuse", diffuse))),
        mul(m, mul(p["Cm"], closure("reflection", p["fuzz"]))),
    )


# nom -> (fonction, paramètres par défaut, uniforme : Ci ne dépend pas de l'impact)
SHADERS = {
    "matte": (matte, {"Kd": 1.0, "Cs": [1, 1, 1]}, True),
    "metal": (metal, {"Cs": [0.8, 0.8, 0.8], "fuzz": 0.0}, True),
    "glass": (glass, {"Cs": [1, 1, 1], "ior": 1.5}, False),
    "matte_metal": (matte_metal, {"Cs": [0.5, 0.5, 0.5], "Cm": [0.8, 0.8, 0.8], "fuzz": 0.0, "metal_weight": 0.3}, True),
}


def bind_shader(m: dict):
    """Le shader d'un matériau de la scène et ses paramètres résolus, comme bindShader en TypeScript."""
    kind = m["type"]
    if kind == "lambertian":
        name, given = "matte", {"Cs": m["albedo"]}
    elif kind == "metal":
        name, given = "metal", {"Cs": m["albedo"], "fuzz": m["fuzz"]}
    elif kind == "dielectric":
        name, given = "glass", {"ior": m["refractionIndex"]}
    elif kind == "shader":
        name, given = m["shader"], m["params"]
    else:
        raise ValueError(f"Matériau inconnu : {kind}")
    fn, defaults, uniform = SHADERS[name]
    unknown = set(given) - set(defaults)
    if unknown:
        raise ValueError(f"Paramètres inconnus pour {name} : {sorted(unknown)}")
    params = {}
    for key, default in defaults.items():
        v = given.get(key, default)
        params[key] = float(v) if isinstance(v, (int, float)) else vec3(*v)
    return name, fn, params, uniform


@dataclass
class ShaderMaterial:
    """material::scatter, version shader : le shader écrit Ci, l'adaptateur en tire un rebond."""

    name: str
    fn: object
    params: dict
    uniform: bool
    diffuse: str = "lambert"
    lobes: list = None

    def __post_init__(self):
        if self.uniform:
            self.lobes = flatten(self.fn({"backfacing": False}, self.params, self.diffuse))

    def scatter(self, r_in: Ray, rec, rng: Rng):
        lobes = self.lobes
        if lobes is None:
            lobes = flatten(self.fn({"backfacing": not rec.front_face}, self.params, self.diffuse))
        s = sample_lobes(lobes, r_in.direction, rec.normal, rng)
        if s is None:
            return None
        direction, attenuation = s
        return attenuation, Ray(rec.p, direction)


def make_shader_material(m: dict, diffuse: str = "lambert") -> ShaderMaterial:
    name, fn, params, uniform = bind_shader(m)
    return ShaderMaterial(name, fn, params, uniform, diffuse)
