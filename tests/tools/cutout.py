"""Tách nền một nhân vật hoạt hình (viền đậm) thành PNG trong suốt + bản avatar tròn có nền.

Đã dùng để làm rồng/rắn mặc định (icons/dragon*.png, icons/snake*.png) ngày 07/12/2026.

Chạy:
  python3 tests/tools/cutout.py ANH.png --box x0,y0,x1,y1 --name dragon
    --box   vùng chứa nhân vật trong ảnh gốc (bỏ qua nếu ảnh chỉ có 1 nhân vật)
    --name  tên file ra: tests/out/<name>-cut.png (tách nền) và tests/out/<name>.png (avatar có nền)
    --avatar cx,cy,size   (tuỳ chọn) khung vuông lấy avatar có nền, mặc định = tâm nhân vật
Xem ảnh trong tests/out/ rồi mới copy vào icons/ và tăng phiên bản cache trong sw.js.

Cần: pip install onnxruntime scipy pillow numpy
Model isnet-anime (~170MB, của dự án rembg) tự tải về tests/.cache/ lần đầu:
  https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-anime.onnx

Cách tách: model AI cho mặt nạ thô → bù các mảng kín nằm trong viền đậm sát nhân vật (bông hoa đang cầm...)
→ bỏ mảng màu cỏ lọt giữa chân và đuôi → lấy lại viền đen → lấp lỗ nhỏ → làm mềm mép 1px → nén 256 màu.
"""
import argparse
import sys
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import CACHE, OUT  # noqa: E402

MODEL_URL = "https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-anime.onnx"


def model():
    import onnxruntime as ort
    path = CACHE / "isnet-anime.onnx"
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        print("Đang tải model isnet-anime (~170MB)…")
        urllib.request.urlretrieve(MODEL_URL, path)
    return ort.InferenceSession(str(path), providers=["CPUExecutionProvider"])


def soft_mask(sess, img):
    x = np.asarray(img.resize((1024, 1024), Image.LANCZOS)).astype(np.float32)
    x = x / x.max() - np.array([0.485, 0.456, 0.406])
    x = x.transpose(2, 0, 1)[None].astype(np.float32)
    o = sess.run(None, {sess.get_inputs()[0].name: x})[0][0, 0]
    o = (o - o.min()) / (o.max() - o.min())
    return np.asarray(Image.fromarray((o * 255).astype(np.uint8)).resize(img.size, Image.LANCZOS)).astype(float) / 255


def clean(a, soft):
    core = soft > 0.45
    darkraw = (a @ [0.299, 0.587, 0.114]) < 95          # nét viền đậm
    lab, _ = nd.label(~nd.binary_dilation(darkraw, iterations=2))
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    near = nd.binary_dilation(core, iterations=14)
    add = np.zeros_like(core)
    for k in np.unique(lab[near]):
        if k == 0 or k in border:
            continue
        comp = lab == k
        if comp.sum() >= 80000:
            continue
        cm = a[comp].mean(axis=0)
        grass = cm[1] >= cm[0] - 5 and cm[1] > cm[2] + 60 and soft[comp].mean() < 0.35
        if (comp & core).sum() < 0.5 * comp.sum() and grass:
            continue                                     # mảng cỏ lọt vào giữa
        add |= comp
    m = core | add
    m |= nd.binary_dilation(m, iterations=4) & nd.binary_dilation(darkraw, iterations=1)
    holes = nd.binary_fill_holes(m) & ~m
    hl, hn = nd.label(holes)
    for i, v in enumerate(nd.sum(holes, hl, range(1, hn + 1)) if hn else []):
        if v < 2500:
            m |= hl == i + 1
    lab2, n2 = nd.label(m)
    sz = nd.sum(m, lab2, range(1, n2 + 1))
    return np.isin(lab2, [i + 1 for i, v in enumerate(sz) if v > 0.02 * sz.max()])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("image")
    ap.add_argument("--box")
    ap.add_argument("--name", required=True)
    ap.add_argument("--avatar")
    ap.add_argument("--size", type=int, default=360, help="cạnh ảnh tách nền (px)")
    args = ap.parse_args()

    src = Image.open(args.image).convert("RGB")
    part = src.crop(tuple(map(int, args.box.split(",")))) if args.box else src
    a = np.asarray(part).astype(int)
    m = clean(a, soft_mask(model(), part))

    alpha = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.9))
    rgba = part.convert("RGBA")
    rgba.putalpha(alpha)
    ys, xs = np.where(m)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    side = max(x1 - x0, y1 - y0) + 48
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(rgba.crop((x0, y0, x1 + 1, y1 + 1)), ((side - (x1 - x0)) // 2, (side - (y1 - y0)) // 2))
    cut = canvas.resize((args.size, args.size), Image.LANCZOS)
    OUT.mkdir(parents=True, exist_ok=True)
    cut.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG) \
       .save(OUT / f"{args.name}-cut.png", optimize=True)

    if args.avatar:
        cx, cy, s = map(int, args.avatar.split(","))
    else:
        cx, cy, s = (x0 + x1) // 2, (y0 + y1) // 2, int(max(x1 - x0, y1 - y0) * 0.9)
    av = part.crop((cx - s // 2, cy - s // 2, cx + s // 2, cy + s // 2)).resize((480, 480), Image.LANCZOS)
    av.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG) \
      .save(OUT / f"{args.name}.png", optimize=True)
    print(f"Xong: tests/out/{args.name}-cut.png (tách nền), tests/out/{args.name}.png (avatar có nền)")


if __name__ == "__main__":
    main()
