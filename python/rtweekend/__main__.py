"""python -m rtweekend [largeur] [samples] : rend la scène finale du livre dans image.png."""

import sys

from .camera import to_srgb8
from .scene import final_scene_dict, load_scene


def main():
    width = int(sys.argv[1]) if len(sys.argv) > 1 else 200
    spp = int(sys.argv[2]) if len(sys.argv) > 2 else 10
    world, cam = load_scene(final_scene_dict(image_width=width, samples_per_pixel=spp))
    image = to_srgb8(cam.render(world))
    try:
        from PIL import Image
    except ImportError:
        sys.exit("Installe Pillow pour écrire le PNG : pip install pillow")
    Image.fromarray(image).save("image.png")
    print(f"image.png écrite ({cam.image_width}×{cam.image_height}, {spp} samples par pixel)")


if __name__ == "__main__":
    main()
