"""Chaque extrait python/etapes/*.py, affiché dans l'app, doit produire les mêmes pixels que le
moteur TypeScript avec les réglages par défaut de l'étape (fixtures/etapes-pixels.json,
produit par tests/etapes.test.ts).
"""

import json
import runpy
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
FIXTURE = json.loads((ROOT / "fixtures" / "etapes-pixels.json").read_text())
REF = FIXTURE["steps"]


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


@pytest.mark.parametrize("step_id", sorted(FIXTURE["numbers"]))
def test_nombres_identiques_au_moteur(step_id, tmp_path, monkeypatch, capsys):
    """Un extrait sans image (Monte-Carlo, densités) : ses résultats sont ceux des schémas de l'app."""
    ref = FIXTURE["numbers"][step_id]
    monkeypatch.chdir(tmp_path)
    results = runpy.run_path(str(ROOT / ref["script"]))["results"]
    assert results == pytest.approx(ref["results"], abs=1e-9)


def test_variation_aleatoire(tmp_path, monkeypatch):
    """La variation tire ses nombres avec random : on vérifie la forme et les bornes, pas les valeurs."""
    monkeypatch.chdir(tmp_path)
    image = runpy.run_path(str(ROOT / "python" / "etapes" / "01_grille_aleatoire.py"))["image"]
    assert (len(image[0]), len(image)) == (8, 8)
    assert all(len(p) == 3 and all(0.0 <= c < 1.0 for c in p) for row in image for p in row)
    assert (tmp_path / "image.ppm").read_text().startswith("P3\n8 8\n255\n")
