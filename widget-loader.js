// Yêu ơi – widget đếm ngày yêu cho iPhone (app Scriptable)
// Chỉ cần dán MỘT LẦN. Giao diện widget tự cập nhật theo app, không cần dán lại.
// Cách dùng: Scriptable → + → dán toàn bộ code này → đặt tên "Yêu ơi" → thêm widget Scriptable ra màn hình → chọn script "Yêu ơi".
const CFG = __CFG__;

const fm = FileManager.local();
const corePath = fm.joinPath(fm.documentsDirectory(), "yeuoi-widget-core.js");
let src = null;
try {
  const r = new Request(CFG.app + "widget-core.js?t=" + Date.now());
  r.headers = { "Cache-Control": "no-cache" };
  r.timeoutInterval = 10;
  const s = await r.loadString();
  if (s && s.indexOf("YEUOI_CORE") >= 0) { src = s; fm.writeString(corePath, s); }
} catch (e) {}
if (!src && fm.fileExists(corePath)) src = fm.readString(corePath);

let widget;
if (src) {
  try {
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    widget = await new AsyncFunction("CFG", src)(CFG);
  } catch (e) { widget = null; }
}
if (!widget) {
  widget = new ListWidget();
  widget.backgroundColor = new Color("#f8d9d9");
  const t = widget.addText("Yêu ơi");
  t.font = Font.boldRoundedSystemFont(16); t.textColor = new Color("#c95468");
  widget.addSpacer(4);
  const m = widget.addText(src ? "Widget đang lỗi, mở lại sau nhé" : "Cần mạng cho lần chạy đầu tiên");
  m.font = Font.mediumRoundedSystemFont(12); m.textColor = new Color("#5a2e38");
}
const fam = config.widgetFamily || "large";
if (config.runsInWidget) Script.setWidget(widget);
else if (fam === "small") await widget.presentSmall();
else if (fam === "medium") await widget.presentMedium();
else await widget.presentLarge();
Script.complete();
