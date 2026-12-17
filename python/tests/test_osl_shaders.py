"""L'extrait de la leçon bonus OSL (python/etapes/osl_shaders.py) doit rester le code du paquet :
mêmes lobes et mêmes tirages que rtweekend.shading, au bit près."""

import runpy
from pathlib import Path

import numpy as np

from rtweekend import shading
from rtweekend.rng import Rng

ROOT = Path(__file__).resolve().parents[2]


def test_extrait_identique_au_paquet(capsys):
    env = runpy.run_path(str(ROOT / "python" / "etapes" / "osl_shaders.py"))
    out = capsys.readouterr().out
    assert "[5945, 4055]" in out
    for mw in (0.0, 0.3, 0.7, 1.0):
        cs, cm = np.array([0.5, 0.4, 0.3]), np.array([0.8, 0.6, 0.2])
        mine = env["flatten"](env["matte_metal"]({}, cs, cm, 0.2, mw))
        ref = shading.flatten(shading.matte_metal({}, {"Cs": cs, "Cm": cm, "fuzz": 0.2, "metal_weight": mw}, "lambert"))
        assert [(a[0], a[1]) for a in mine] == [(b[0], b[1]) for b in ref]
        for a, b in zip(mine, ref):
            assert np.array_equal(a[2], b[2])
        n, d = np.array([0.0, 1.0, 0.0]), np.array([0.6, -0.8, 0.0])
        for s in range(200):
            x = env["sample_lobes"](mine, d, n, Rng(s))
            y = shading.sample_lobes(ref, d, n, Rng(s))
            assert (x is None) == (y is None)
            if x is not None:
                assert np.array_equal(x[0], y[0]) and np.array_equal(x[1], y[1])
    for back in (False, True):
        (a,) = env["flatten"](env["glass"]({"backfacing": back}, np.ones(3), 1.5))
        (b,) = shading.flatten(shading.glass({"backfacing": back}, {"Cs": np.ones(3), "ior": 1.5}, "lambert"))
        assert a[:2] == b[:2]
