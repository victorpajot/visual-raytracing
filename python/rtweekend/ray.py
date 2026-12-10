"""ray du livre (chapitre 4) : P(t) = A + t·b."""

from dataclasses import dataclass

import numpy as np


@dataclass
class Ray:
    origin: np.ndarray
    direction: np.ndarray

    def at(self, t: float) -> np.ndarray:
        return self.origin + self.direction * t
