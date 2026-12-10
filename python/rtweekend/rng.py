"""Générateur pseudo-aléatoire partagé avec l'app (PCG 32 bits).

On n'utilise pas random.random() : pour comparer Python, TypeScript et GPU, chaque
sample d'un pixel doit tirer exactement la même suite de nombres. Chaque sample a donc
sa propre graine, calculée à partir de (graine globale, pixel, sample).
"""

MASK32 = 0xFFFFFFFF


def pcg_step(state: int) -> int:
    return (state * 747796405 + 2891336453) & MASK32


def pcg_output(state: int) -> int:
    word = (((state >> ((state >> 28) + 4)) ^ state) * 277803737) & MASK32
    return (word >> 22) ^ word


def pcg_hash(x: int) -> int:
    return pcg_output(pcg_step(x & MASK32))


def sample_seed(global_seed: int, pixel_index: int, sample_index: int) -> int:
    return pcg_hash((pixel_index + pcg_hash((sample_index + pcg_hash(global_seed)) & MASK32)) & MASK32)


class Rng:
    def __init__(self, seed: int):
        self.state = seed & MASK32
        self.count = 0

    def next_u32(self) -> int:
        self.state = pcg_step(self.state)
        self.count += 1
        return pcg_output(self.state)

    def random(self) -> float:
        """random_double() du livre : réel uniforme dans [0, 1)."""
        return (self.next_u32() >> 8) / 16777216.0

    def range(self, lo: float, hi: float) -> float:
        """random_double(min, max) du livre."""
        return lo + (hi - lo) * self.random()
