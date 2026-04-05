const reloadBtn = document.getElementById("reloadBtn");
const exportBtn = document.getElementById("exportBtn");
const htmlEditor = document.getElementById("htmlEditor");
const cssEditor = document.getElementById("cssEditor");
const jsEditor = document.getElementById("jsEditor");
const previewFrame = document.getElementById("previewFrame");
const pageTitle = document.getElementById("pageTitle");
const pageUrl = document.getElementById("pageUrl");
const inspectorHint = document.getElementById("inspectorHint");
const propTag = document.getElementById("propTag");
const propText = document.getElementById("propText");
const propPlaceholder = document.getElementById("propPlaceholder");
const propFontSize = document.getElementById("propFontSize");
const propBackground = document.getElementById("propBackground");
const propBackgroundHex = document.getElementById("propBackgroundHex");
const propBackgroundSwatch = document.getElementById("propBackgroundSwatch");
const propColor = document.getElementById("propColor");
const propColorHex = document.getElementById("propColorHex");
const propColorSwatch = document.getElementById("propColorSwatch");
const propBorderColor = document.getElementById("propBorderColor");
const propBorderColorHex = document.getElementById("propBorderColorHex");
const propBorderColorSwatch = document.getElementById("propBorderColorSwatch");
const propBorderWidth = document.getElementById("propBorderWidth");
const propRadius = document.getElementById("propRadius");
const colorPopover = document.getElementById("colorPopover");
const colorSaturation = document.getElementById("colorSaturation");
const colorSaturationHandle = document.getElementById("colorSaturationHandle");
const colorHue = document.getElementById("colorHue");
const colorAlpha = document.getElementById("colorAlpha");
const colorMode = document.getElementById("colorMode");
const colorHueInput = document.getElementById("colorHueInput");
const colorSaturationInput = document.getElementById("colorSaturationInput");
const colorBrightnessInput = document.getElementById("colorBrightnessInput");
const colorAlphaInput = document.getElementById("colorAlphaInput");
const tabs = [...document.querySelectorAll("[data-tab]")];
const editors = {
  html: htmlEditor,
  css: cssEditor,
  js: jsEditor,
};
const colorControlMap = {
  background: { input: propBackground, hex: propBackgroundHex, swatch: propBackgroundSwatch },
  color: { input: propColor, hex: propColorHex, swatch: propColorSwatch },
  borderColor: { input: propBorderColor, hex: propBorderColorHex, swatch: propBorderColorSwatch },
};

let snapshotState = {
  title: "",
  url: "",
  html: "",
  css: "",
  js: "",
};

let selectedElement = null;
let colorPickerState = null;

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((item) => item.classList.toggle("is-active", item === tab));
    Object.entries(editors).forEach(([key, editor]) => {
      editor.classList.toggle("is-active", key === tab.dataset.tab);
    });
  });
});

[htmlEditor, cssEditor, jsEditor].forEach((editor) => {
  editor.addEventListener("input", syncPreviewFromEditors);
});

[
  propText,
  propPlaceholder,
  propFontSize,
  propBackground,
  propBackgroundHex,
  propColor,
  propColorHex,
  propBorderColor,
  propBorderColorHex,
  propBorderWidth,
  propRadius,
].forEach((input) => {
  input.addEventListener("input", onInspectorInput);
});

reloadBtn.addEventListener("click", loadLatestSnapshot);
exportBtn.addEventListener("click", exportSnapshot);
window.addEventListener("message", onWindowMessage);
window.addEventListener("pointerdown", onWindowPointerDown);

propBackgroundSwatch.addEventListener("click", (event) => openColorPicker("background", event.currentTarget));
propColorSwatch.addEventListener("click", (event) => openColorPicker("color", event.currentTarget));
propBorderColorSwatch.addEventListener("click", (event) => openColorPicker("borderColor", event.currentTarget));
colorSaturation.addEventListener("pointerdown", onColorSaturationPointerDown);
colorHue.addEventListener("input", onColorPickerControlInput);
colorAlpha.addEventListener("input", onColorPickerControlInput);
colorHueInput.addEventListener("input", onColorPickerControlInput);
colorSaturationInput.addEventListener("input", onColorPickerControlInput);
colorBrightnessInput.addEventListener("input", onColorPickerControlInput);
colorAlphaInput.addEventListener("input", onColorPickerControlInput);
colorMode.addEventListener("change", onColorPickerControlInput);

loadLatestSnapshot();
renderInspector();

async function loadLatestSnapshot() {
  try {
    const response = await fetch("/latest-snapshot");
    if (!response.ok) {
      throw new Error("No snapshot captured yet. Use the extension on a page first.");
    }

    snapshotState = await response.json();
    selectedElement = null;
    htmlEditor.value = snapshotState.html || "";
    cssEditor.value = snapshotState.css || "";
    jsEditor.value = snapshotState.js || "";
    pageTitle.textContent = snapshotState.title || "Captured page";
    pageUrl.textContent = snapshotState.url || "Captured source";
    pageUrl.href = snapshotState.url || "#";
    renderInspector();
    syncPreviewFromEditors();
  } catch (error) {
    pageTitle.textContent = error.message || "Could not load snapshot";
    pageUrl.textContent = "No source page";
    pageUrl.href = "#";
    previewFrame.srcdoc = `<html><body style="font-family:Inter,Segoe UI,sans-serif;padding:24px;color:#334155;">${escapeHtml(error.message || "Could not load snapshot")}</body></html>`;
  }
}

function syncPreviewFromEditors() {
  previewFrame.srcdoc = buildPreviewDocument(
    htmlEditor.value,
    cssEditor.value,
    jsEditor.value,
    snapshotState.url,
    selectedElement?.path || null
  );
}

function buildPreviewDocument(html, css, js, baseUrl, selectedPath) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html || "<!DOCTYPE html><html><head></head><body></body></html>", "text/html");
  const head = doc.head || doc.documentElement.insertBefore(doc.createElement("head"), doc.body || null);
  const body = doc.body || doc.documentElement.appendChild(doc.createElement("body"));

  if (baseUrl) {
    const base = doc.createElement("base");
    base.setAttribute("href", baseUrl);
    base.setAttribute("target", "_blank");
    head.prepend(base);
  }

  const style = doc.createElement("style");
  style.textContent = `${css || ""}

[data-prototype-selected="true"] {
  outline: 2px solid #2563eb !important;
  outline-offset: 1px !important;
}
`;
  head.append(style);

  const bridge = doc.createElement("script");
  bridge.textContent = `
    (() => {
      const selectedPath = ${JSON.stringify(selectedPath)};

      const pathFor = (element) => {
        const path = [];
        let current = element;
        while (current && current !== document.body) {
          const parent = current.parentElement;
          if (!parent) break;
          path.unshift(Array.from(parent.children).indexOf(current));
          current = parent;
        }
        return path;
      };

      const getElementByPath = (path) => {
        if (!Array.isArray(path)) return null;
        let current = document.body;
        for (const index of path) {
          current = current?.children?.[index] ?? null;
          if (!current) return null;
        }
        return current;
      };

      const clearSelection = () => {
        document.querySelectorAll('[data-prototype-selected="true"]').forEach((node) => {
          node.removeAttribute("data-prototype-selected");
        });
      };

      const postSelection = (element) => {
        const style = window.getComputedStyle(element);
        clearSelection();
        element.setAttribute("data-prototype-selected", "true");
        window.parent.postMessage({
          type: "prototype-select",
          path: pathFor(element),
          tag: element.tagName.toLowerCase(),
          text: element.tagName.toLowerCase() === "input" || element.tagName.toLowerCase() === "textarea"
            ? (element.value || element.getAttribute("value") || "")
            : (element.innerText || element.textContent || "").trim(),
          placeholder: element.getAttribute("placeholder") || "",
          background: style.backgroundColor,
          color: style.color,
          borderColor: style.borderTopColor,
          borderWidth: Number.parseFloat(style.borderTopWidth) || 0,
          borderRadius: Number.parseFloat(style.borderTopLeftRadius) || 0,
          fontSize: Number.parseFloat(style.fontSize) || 0
        }, "*");
      };

      const initial = getElementByPath(selectedPath);
      if (initial) {
        clearSelection();
        initial.setAttribute("data-prototype-selected", "true");
      }

      document.addEventListener("click", (event) => {
        const target = event.target.closest("body *");
        if (!target) return;
        event.preventDefault();
        event.stopPropagation();
        postSelection(target);
      }, true);
    })();
  `;
  body.append(bridge);

  if (js.trim()) {
    const script = doc.createElement("script");
    script.textContent = js;
    body.append(script);
  }

  return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
}

function onWindowMessage(event) {
  if (event.source !== previewFrame.contentWindow) return;
  const message = event.data;
  if (!message || message.type !== "prototype-select") return;

  selectedElement = {
    path: message.path,
    tag: message.tag,
    text: message.text,
    placeholder: message.placeholder,
    background: toHexColor(message.background),
    color: toHexColor(message.color),
    borderColor: toHexColor(message.borderColor),
    borderWidth: message.borderWidth,
    borderRadius: message.borderRadius,
    fontSize: message.fontSize,
  };
  renderInspector();
}

function renderInspector() {
  if (!selectedElement) {
    inspectorHint.textContent = "Click an element in the preview to edit it here.";
    propTag.value = "";
    propText.value = "";
    propPlaceholder.value = "";
    propFontSize.value = "";
    propBackground.value = "#ffffff";
    propBackgroundHex.value = "#FFFFFF";
    propColor.value = "#111827";
    propColorHex.value = "#111827";
    propBorderColor.value = "#D1D5DB";
    propBorderColorHex.value = "#D1D5DB";
    propBorderWidth.value = "";
    propRadius.value = "";
    setInspectorDisabled(true);
    updateColorSwatches();
    propTag.disabled = true;
    return;
  }

  inspectorHint.textContent = `Editing <${selectedElement.tag}> from the captured page.`;
  propTag.value = selectedElement.tag;
  propText.value = selectedElement.text || "";
  propPlaceholder.value = selectedElement.placeholder || "";
  propFontSize.value = selectedElement.fontSize || "";
  propBackground.value = selectedElement.background || "#ffffff";
  propBackgroundHex.value = (selectedElement.background || "#ffffff").toUpperCase();
  propColor.value = selectedElement.color || "#111827";
  propColorHex.value = (selectedElement.color || "#111827").toUpperCase();
  propBorderColor.value = selectedElement.borderColor || "#D1D5DB";
  propBorderColorHex.value = (selectedElement.borderColor || "#D1D5DB").toUpperCase();
  propBorderWidth.value = selectedElement.borderWidth || 0;
  propRadius.value = selectedElement.borderRadius || 0;
  setInspectorDisabled(false);
  propTag.disabled = true;
  propPlaceholder.disabled = !["input", "textarea"].includes(selectedElement.tag);
  updateColorSwatches();
}

function setInspectorDisabled(disabled) {
  [
    propText,
    propPlaceholder,
    propFontSize,
    propBackgroundHex,
    propColorHex,
    propBorderColorHex,
    propBorderWidth,
    propRadius,
    propBackgroundSwatch,
    propColorSwatch,
    propBorderColorSwatch,
  ].forEach((input) => {
    input.disabled = disabled;
  });
}

function onInspectorInput(event) {
  if (!selectedElement) return;

  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlEditor.value || "<!DOCTYPE html><html><head></head><body></body></html>", "text/html");
  const element = getElementByPath(doc, selectedElement.path);
  if (!element) return;

  if (event.currentTarget === propText) {
    if (["input", "textarea"].includes(selectedElement.tag)) {
      element.setAttribute("value", propText.value);
    } else {
      element.textContent = propText.value;
    }
  } else if (event.currentTarget === propPlaceholder) {
    element.setAttribute("placeholder", propPlaceholder.value);
  } else if (event.currentTarget === propFontSize) {
    element.style.fontSize = `${Math.max(8, Number(propFontSize.value) || 8)}px`;
  } else if (event.currentTarget === propBackground || event.currentTarget === propBackgroundHex) {
    element.style.background = getInspectorColorValue(propBackground, propBackgroundHex, selectedElement.background);
  } else if (event.currentTarget === propColor || event.currentTarget === propColorHex) {
    element.style.color = getInspectorColorValue(propColor, propColorHex, selectedElement.color);
  } else if (event.currentTarget === propBorderColor || event.currentTarget === propBorderColorHex) {
    element.style.borderColor = getInspectorColorValue(propBorderColor, propBorderColorHex, selectedElement.borderColor);
  } else if (event.currentTarget === propBorderWidth) {
    element.style.borderWidth = `${Math.max(0, Number(propBorderWidth.value) || 0)}px`;
    if (!element.style.borderStyle) {
      element.style.borderStyle = "solid";
    }
  } else if (event.currentTarget === propRadius) {
    element.style.borderRadius = `${Math.max(0, Number(propRadius.value) || 0)}px`;
  }

  htmlEditor.value = `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
  selectedElement = extractSelectedElement(doc, selectedElement.path);
  renderInspector();
  syncPreviewFromEditors();
}

function getElementByPath(doc, path) {
  if (!Array.isArray(path)) return null;
  let current = doc.body;
  for (const index of path) {
    current = current?.children?.[index] ?? null;
    if (!current) return null;
  }
  return current;
}

function extractSelectedElement(doc, path) {
  const element = getElementByPath(doc, path);
  if (!element) return null;
  const style = element.style;
  const tag = element.tagName.toLowerCase();
  return {
    path,
    tag,
    text: ["input", "textarea"].includes(tag)
      ? element.getAttribute("value") || ""
      : (element.textContent || "").trim(),
    placeholder: element.getAttribute("placeholder") || "",
    background: normalizeHexColor(style.background || style.backgroundColor || "#ffffff") || "#ffffff",
    color: normalizeHexColor(style.color || "#111827") || "#111827",
    borderColor: normalizeHexColor(style.borderColor || "#d1d5db") || "#d1d5db",
    borderWidth: Number.parseFloat(style.borderWidth) || 0,
    borderRadius: Number.parseFloat(style.borderRadius) || 0,
    fontSize: Number.parseFloat(style.fontSize) || 0,
  };
}

function exportSnapshot() {
  const standaloneHtml = buildPreviewDocument(
    htmlEditor.value,
    cssEditor.value,
    jsEditor.value,
    snapshotState.url,
    null
  );
  const files = [
    { path: "standalone-page.html", content: standaloneHtml },
    { path: "source/snapshot.html", content: htmlEditor.value },
    { path: "source/styles.css", content: cssEditor.value },
    { path: "source/script.js", content: jsEditor.value },
  ];
  downloadZip("prototype-capture.zip", files);
}

function downloadZip(filename, files) {
  const zipBlob = createZipArchive(files);
  const url = URL.createObjectURL(zipBlob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function createZipArchive(files) {
  const encoder = new TextEncoder();
  const normalizedFiles = files.map((file) => {
    const path = file.path.replace(/^\/+/, "");
    const data = file.content instanceof Uint8Array ? file.content : encoder.encode(file.content);
    const nameBytes = encoder.encode(path);
    const crc = crc32(data);
    return { data, nameBytes, crc };
  });

  const localParts = [];
  const centralParts = [];
  let offset = 0;

  normalizedFiles.forEach((file) => {
    const localHeader = new Uint8Array(30 + file.nameBytes.length);
    const localView = new DataView(localHeader.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0, true);
    localView.setUint16(8, 0, true);
    localView.setUint16(10, 0, true);
    localView.setUint16(12, 0, true);
    localView.setUint32(14, file.crc, true);
    localView.setUint32(18, file.data.length, true);
    localView.setUint32(22, file.data.length, true);
    localView.setUint16(26, file.nameBytes.length, true);
    localView.setUint16(28, 0, true);
    localHeader.set(file.nameBytes, 30);
    localParts.push(localHeader, file.data);

    const centralHeader = new Uint8Array(46 + file.nameBytes.length);
    const centralView = new DataView(centralHeader.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint16(12, 0, true);
    centralView.setUint16(14, 0, true);
    centralView.setUint32(16, file.crc, true);
    centralView.setUint32(20, file.data.length, true);
    centralView.setUint32(24, file.data.length, true);
    centralView.setUint16(28, file.nameBytes.length, true);
    centralView.setUint16(30, 0, true);
    centralView.setUint16(32, 0, true);
    centralView.setUint16(34, 0, true);
    centralView.setUint16(36, 0, true);
    centralView.setUint32(38, 0, true);
    centralView.setUint32(42, offset, true);
    centralHeader.set(file.nameBytes, 46);
    centralParts.push(centralHeader);
    offset += localHeader.length + file.data.length;
  });

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const endRecord = new Uint8Array(22);
  const endView = new DataView(endRecord.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, normalizedFiles.length, true);
  endView.setUint16(10, normalizedFiles.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, offset, true);
  return new Blob([...localParts, ...centralParts, endRecord], { type: "application/zip" });
}

function crc32(bytes) {
  let crc = -1;
  for (const byte of bytes) {
    crc = (crc >>> 8) ^ CRC32_TABLE[(crc ^ byte) & 0xff];
  }
  return (crc ^ -1) >>> 0;
}

function getInspectorColorValue(colorInput, hexInput, fallback) {
  if (document.activeElement === hexInput) {
    const normalized = normalizeHexColor(hexInput.value);
    if (!normalized) {
      return fallback;
    }
    colorInput.value = normalized;
    hexInput.value = normalized.toUpperCase();
    return normalized;
  }

  const nextColor = colorInput.value;
  hexInput.value = nextColor.toUpperCase();
  return nextColor;
}

function updateColorSwatches() {
  Object.values(colorControlMap).forEach(({ input, swatch }) => {
    swatch.style.background = input.value || "#ffffff";
  });
}

function openColorPicker(key, anchor) {
  if (anchor.disabled) return;
  const control = colorControlMap[key];
  const hsv = hexToHsv(control.input.value || control.hex.value || "#ffffff");
  colorPickerState = {
    key,
    hue: hsv.h,
    saturation: hsv.s,
    brightness: hsv.v,
    alpha: 100,
  };
  const rect = anchor.getBoundingClientRect();
  colorPopover.style.left = `${Math.min(rect.left, window.innerWidth - 288)}px`;
  colorPopover.style.top = `${Math.min(rect.bottom + 8, window.innerHeight - 360)}px`;
  colorPopover.hidden = false;
  renderColorPicker();
}

function closeColorPicker() {
  colorPickerState = null;
  colorPopover.hidden = true;
}

function renderColorPicker() {
  if (!colorPickerState) return;
  const hex = hsvToHex(colorPickerState.hue, colorPickerState.saturation, colorPickerState.brightness);
  colorSaturation.style.background = `
    linear-gradient(to top, #000, transparent),
    linear-gradient(to right, #fff, hsl(${colorPickerState.hue} 100% 50%))
  `;
  colorSaturationHandle.style.left = `${colorPickerState.saturation}%`;
  colorSaturationHandle.style.top = `${100 - colorPickerState.brightness}%`;
  colorHue.value = String(Math.round(colorPickerState.hue));
  colorAlpha.value = String(Math.round(colorPickerState.alpha));
  colorHueInput.value = String(Math.round(colorPickerState.hue));
  colorSaturationInput.value = String(Math.round(colorPickerState.saturation));
  colorBrightnessInput.value = String(Math.round(colorPickerState.brightness));
  colorAlphaInput.value = String(Math.round(colorPickerState.alpha));

  const { input, hex: hexInput } = colorControlMap[colorPickerState.key];
  input.value = hex;
  hexInput.value = hex.toUpperCase();
  updateColorSwatches();
}

function onColorSaturationPointerDown(event) {
  if (!colorPickerState) return;
  colorSaturation.setPointerCapture(event.pointerId);
  updateColorSaturationFromEvent(event);
  colorSaturation.addEventListener("pointermove", updateColorSaturationFromEvent);
  colorSaturation.addEventListener("pointerup", stopColorSaturationDrag, { once: true });
}

function updateColorSaturationFromEvent(event) {
  if (!colorPickerState) return;
  const rect = colorSaturation.getBoundingClientRect();
  colorPickerState.saturation = clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100);
  colorPickerState.brightness = clamp(100 - ((event.clientY - rect.top) / rect.height) * 100, 0, 100);
  renderColorPicker();
  applyActiveColorPickerValue();
}

function stopColorSaturationDrag() {
  colorSaturation.removeEventListener("pointermove", updateColorSaturationFromEvent);
}

function onColorPickerControlInput(event) {
  if (!colorPickerState) return;
  const target = event.currentTarget;
  if (target === colorHue) colorPickerState.hue = Number(colorHue.value) || 0;
  else if (target === colorAlpha) colorPickerState.alpha = Number(colorAlpha.value) || 100;
  else if (target === colorHueInput) colorPickerState.hue = clamp(Number(colorHueInput.value) || 0, 0, 360);
  else if (target === colorSaturationInput) colorPickerState.saturation = clamp(Number(colorSaturationInput.value) || 0, 0, 100);
  else if (target === colorBrightnessInput) colorPickerState.brightness = clamp(Number(colorBrightnessInput.value) || 0, 0, 100);
  else if (target === colorAlphaInput) colorPickerState.alpha = clamp(Number(colorAlphaInput.value) || 0, 0, 100);
  renderColorPicker();
  applyActiveColorPickerValue();
}

function applyActiveColorPickerValue() {
  if (!colorPickerState) return;
  const { input } = colorControlMap[colorPickerState.key];
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function onWindowPointerDown(event) {
  if (colorPopover.hidden || !colorPickerState) return;
  const target = event.target;
  if (colorPopover.contains(target) || target.closest(".color-swatch")) {
    return;
  }
  closeColorPicker();
}

function toHexColor(value) {
  const normalized = normalizeHexColor(value);
  return normalized || "#ffffff";
}

function normalizeHexColor(value) {
  if (!value) return null;
  if (value.startsWith("#") && (value.length === 7 || value.length === 4)) {
    return expandHex(value).toLowerCase();
  }
  const context = document.createElement("canvas").getContext("2d");
  context.fillStyle = value;
  const computed = context.fillStyle;
  if (computed.startsWith("#")) {
    return expandHex(computed).toLowerCase();
  }
  const rgb = computed.match(/\d+/g);
  if (!rgb || rgb.length < 3) return null;
  return `#${rgb.slice(0, 3).map((part) => Number(part).toString(16).padStart(2, "0")).join("")}`;
}

function expandHex(hex) {
  if (hex.length === 7) return hex;
  return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
}

function hexToHsv(hex) {
  const normalized = normalizeHexColor(hex) || "#ffffff";
  const r = Number.parseInt(normalized.slice(1, 3), 16) / 255;
  const g = Number.parseInt(normalized.slice(3, 5), 16) / 255;
  const b = Number.parseInt(normalized.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let h = 0;
  if (delta) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : (delta / max) * 100, v: max * 100 };
}

function hsvToHex(h, s, v) {
  const saturation = s / 100;
  const value = v / 100;
  const chroma = value * saturation;
  const segment = h / 60;
  const x = chroma * (1 - Math.abs((segment % 2) - 1));
  let r = 0;
  let g = 0;
  let b = 0;
  if (segment >= 0 && segment < 1) [r, g, b] = [chroma, x, 0];
  else if (segment < 2) [r, g, b] = [x, chroma, 0];
  else if (segment < 3) [r, g, b] = [0, chroma, x];
  else if (segment < 4) [r, g, b] = [0, x, chroma];
  else if (segment < 5) [r, g, b] = [x, 0, chroma];
  else [r, g, b] = [chroma, 0, x];
  const match = value - chroma;
  const toHex = (channel) => Math.round((channel + match) * 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) ? (0xedb88320 ^ (value >>> 1)) : (value >>> 1);
    }
    table[index] = value >>> 0;
  }
  return table;
})();
