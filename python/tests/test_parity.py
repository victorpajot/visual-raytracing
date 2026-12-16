"""Le Python doit donner les mêmes valeurs que le moteur de référence TypeScript.

fixtures/reference-pixels.json est produit par tests/reference.test.ts (côté TS).
"""

import json
from pathlib import Path

import pytest

from rtweekend.rng import Rng, pcg_hash, sample_seed
from rtweekend.scene import final_scene_dict, load_scene

FIXTURES = Path(__file__).resolve().parents[2] / "fixtures"
REF = json.loads((FIXTURES / "reference-pixels.json").read_text())
# La même scène, surfaces mates remplacées par le shader matte_metal (deux lobes) : le choix du lobe.
REF_SHADERS = json.loads((FIXTURES / "reference-shaders.json").read_text())


def test_prng_valeurs_figees():
    # Mêmes valeurs que tests/__snapshots__/rng.test.ts.snap
    assert [pcg_hash(0), pcg_hash(1), pcg_hash(42)] == [129708002, 2831084092, 1223963391]
    assert sample_seed(0, 0, 0) == 2145236065
    r = Rng(sample_seed(0, 123, 4))
    assert [r.next_u32(), r.next_u32()] == [1579403273, 2925034408]
    assert r.random() == pytest.approx(0.2591938376426697, abs=0)


def test_scene_finale_identique():
    c, r = REF["scene"]["camera"], REF["scene"]["render"]
    mine = final_scene_dict(image_width=c["imageWidth"], samples_per_pixel=r["samplesPerPixel"],
                            max_depth=r["maxDepth"], seed=r["seed"])
    assert [p["path"] for p in mine["prims"]] == [p["path"] for p in REF["scene"]["prims"]]
    for a, b in zip(mine["prims"], REF["scene"]["prims"]):
        assert a["xformOp:translate"] == pytest.approx(b["xformOp:translate"], abs=1e-12)
    for path, m in REF["scene"]["materials"].items():
        assert mine["materials"][path]["type"] == m["type"]


CASES = [("livre", REF, p) for p in REF["pixels"]] + [("shaders", REF_SHADERS, p) for p in REF_SHADERS["pixels"]]


@pytest.mark.parametrize("name,ref_file,pixel", CASES, ids=lambda x: x if isinstance(x, str) else "")
def test_pixels_identiques_au_moteur_ts(name, ref_file, pixel):
    world, cam = load_scene(ref_file["scene"])
    for s, ref in enumerate(pixel["samples"]):
        path = []
        color = cam.sample(world, pixel["i"], pixel["j"], s, path)
        assert len(path) == ref["segments"], f"sample {s} : nombre de segments"
        assert color.tolist() == pytest.approx(ref["color"], abs=1e-9), f"sample {s} : couleur"
