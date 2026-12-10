"""Chaque extrait python/etapes/*.py, affiché dans l'app, doit produire les mêmes pixels que le
moteur TypeScript avec les réglages par défaut de l'étape (fixtures/etapes-pixels.json,
produit par tests/etapes.test.ts).
"""

import json
import runpy
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
REF = json.loads((ROOT / "fixtures" / "etapes-pixels.json").read_text())["steps"]


@pytest.mark.parametrize("step_id", sorted(REF))
def test_extrait_identique_au_moteur(step_id, tmp_path, monkeypatch, capsys):
    ref = REF[step_id]
    monkeypatch.chdir(tmp_path)
    env = runpy.run_path(str(ROOT / ref["script"]))
    image = env["image"]
    assert (len(image[0]), len(image)) == (ref["width"], ref["height"])
    for p in ref["pixels"]:
        assert image[p["j"]][p["i"]] == pytest.approx(p["color"], abs=1e-9), f"pixel ({p['i']}, {p['j']})"
    header = (tmp_path / "image.ppm").read_text().splitlines()[:3]
    assert header == ["P3", f"{ref['width']} {ref['height']}", "255"]
