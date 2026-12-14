"""Scènes : chargement de la description partagée avec l'app (vocabulaire USD) et scène finale du livre."""


from .camera import Camera
from .hittable import HittableList, Sphere
from .material import Dielectric, Lambertian, Metal
from .rng import Rng
from .vec3 import length, random_vec3, vec3


def make_material(m: dict, diffuse: str = "lambert"):
    if m["type"] == "lambertian":
        return Lambertian(vec3(*m["albedo"]), diffuse)
    if m["type"] == "metal":
        return Metal(vec3(*m["albedo"]), m["fuzz"])
    if m["type"] == "dielectric":
        return Dielectric(m["refractionIndex"])
    raise ValueError(f"Matériau inconnu : {m['type']}")


def load_scene(scene: dict):
    """Construit (world, camera) à partir d'une scène au format de l'app (src/engine/scene.ts)."""
    diffuse = scene["render"].get("diffuse", "lambert")
    materials = {path: make_material(m, diffuse) for path, m in scene["materials"].items()}
    world = HittableList(
        Sphere(vec3(*p["xformOp:translate"]), p["radius"], materials[p["material:binding"]]) for p in scene["prims"]
    )
    c, r = scene["camera"], scene["render"]
    cam = Camera(
        aspect_ratio=c["aspectRatio"], image_width=c["imageWidth"], vfov=c["vfov"], lookfrom=c["lookfrom"],
        lookat=c["lookat"], vup=c["vup"], defocus_angle=c["defocusAngle"], focus_dist=c["focusDist"],
        samples_per_pixel=r["samplesPerPixel"], max_depth=r["maxDepth"], seed=r["seed"], t_min=r["tMin"],
        focal_length=c.get("focalLength"), vertical_aperture=c.get("verticalAperture"),
    )
    return world, cam


def final_scene_dict(image_width=1200, samples_per_pixel=500, max_depth=50, seed=0, layout_seed=1) -> dict:
    """La couverture du livre (chapitre 14), identique à src/scenes/final.ts."""
    rng = Rng(layout_seed)
    materials = {"/World/Looks/ground": {"type": "lambertian", "albedo": [0.5, 0.5, 0.5]}}
    prims = [_sphere("/World/ground", [0, -1000, 0], 1000, "/World/Looks/ground")]

    avoid = vec3(4, 0.2, 0)
    for a in range(-11, 11):
        for b in range(-11, 11):
            choose_mat = rng.random()
            cx = a + 0.9 * rng.random()
            cz = b + 0.9 * rng.random()
            center = vec3(cx, 0.2, cz)
            if length(center - avoid) <= 0.9:
                continue
            name = f"s_{a + 11}_{b + 11}"
            look = f"/World/Looks/{name}"
            if choose_mat < 0.8:
                albedo = random_vec3(rng) * random_vec3(rng)
                materials[look] = {"type": "lambertian", "albedo": albedo.tolist()}
            elif choose_mat < 0.95:
                albedo = random_vec3(rng, 0.5, 1)
                fuzz = rng.range(0, 0.5)
                materials[look] = {"type": "metal", "albedo": albedo.tolist(), "fuzz": fuzz}
            else:
                materials[look] = {"type": "dielectric", "refractionIndex": 1.5}
            prims.append(_sphere(f"/World/{name}", center.tolist(), 0.2, look))

    materials["/World/Looks/glass"] = {"type": "dielectric", "refractionIndex": 1.5}
    prims.append(_sphere("/World/big_glass", [0, 1, 0], 1, "/World/Looks/glass"))
    materials["/World/Looks/brown"] = {"type": "lambertian", "albedo": [0.4, 0.2, 0.1]}
    prims.append(_sphere("/World/big_diffuse", [-4, 1, 0], 1, "/World/Looks/brown"))
    materials["/World/Looks/mirror"] = {"type": "metal", "albedo": [0.7, 0.6, 0.5], "fuzz": 0}
    prims.append(_sphere("/World/big_metal", [4, 1, 0], 1, "/World/Looks/mirror"))

    return {
        "camera": {"aspectRatio": 16 / 9, "imageWidth": image_width, "vfov": 20, "lookfrom": [13, 2, 3],
                   "lookat": [0, 0, 0], "vup": [0, 1, 0], "defocusAngle": 0.6, "focusDist": 10},
        "render": {"samplesPerPixel": samples_per_pixel, "maxDepth": max_depth, "seed": seed, "tMin": 0.001},
        "materials": materials,
        "prims": prims,
    }


def _sphere(path, center, radius, material):
    return {"path": path, "type": "Sphere", "radius": radius, "xformOp:translate": list(center),
            "material:binding": material}


__all__ = ["load_scene", "final_scene_dict", "make_material"]
