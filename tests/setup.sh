#!/usr/bin/env bash
# Cài công cụ để chạy test Yêu ơi (chạy 1 lần trên máy mới / môi trường mới).
#   bash tests/setup.sh          # cơ bản: Playwright + Pillow + numpy + font thật
#   bash tests/setup.sh --tools  # thêm onnxruntime + scipy cho tests/tools/cutout.py (tách nền ảnh)
set -e
cd "$(dirname "$0")/.."
PIP="pip install -q"
$PIP playwright pillow numpy 2>/dev/null || $PIP --break-system-packages playwright pillow numpy
python3 -m playwright install chromium >/dev/null 2>&1 || echo "⚠️  Không tải được Chromium – nếu máy đã có sẵn thì bỏ qua."
if [ "$1" = "--tools" ]; then
  $PIP onnxruntime scipy 2>/dev/null || $PIP --break-system-packages onnxruntime scipy
fi
python3 -c "import sys; sys.path.insert(0,'tests'); import common; print('Font:', common.build_fonts() or 'không có (dùng font thay thế)')"
echo "Xong. Chạy thử: python3 tests/smoke.py"
