figma.showUI(__html__, {
  width: 420,
  height: 720,
  themeColors: true,
});

figma.ui.onmessage = async (message) => {
  if (!message || typeof message !== "object") return;

  if (message.type === "cancel") {
    figma.closePlugin();
    return;
  }

  if (message.type === "import-design") {
    try {
      await importDesign(message.payload || {});
    } catch (error) {
      figma.notify(`Import failed: ${error?.message || "Unknown error"}`, { error: true });
      figma.ui.postMessage({
        type: "import-error",
        message: error?.message || "Unknown error",
      });
    }
  }
};

async function importDesign(payload) {
  const width = clampNumber(payload.width, 1920);
  const height = clampNumber(payload.height, 1080);
  const frameName = payload.title || "Imported HTML Design";
  const layers = Array.isArray(payload.layers) ? payload.layers : [];

  await loadRequiredFonts(layers);

  const frame = figma.createFrame();
  frame.name = frameName;
  frame.resize(width, height);
  frame.clipsContent = false;
  frame.x = figma.viewport.center.x - width / 2;
  frame.y = figma.viewport.center.y - height / 2;
  frame.fills = [solidPaint(payload.background || "#FFFFFF")];

  const createdNodes = [];
  for (const layer of layers) {
    const node = await createNodeFromLayer(layer);
    if (!node) continue;
    frame.appendChild(node);
    createdNodes.push(node);
  }

  figma.currentPage.appendChild(frame);
  figma.currentPage.selection = [frame];
  figma.viewport.scrollAndZoomIntoView([frame]);

  figma.ui.postMessage({
    type: "import-complete",
    count: createdNodes.length,
    frameName,
  });
  figma.notify(`Imported ${createdNodes.length} layers into "${frameName}"`);
}

async function createNodeFromLayer(layer) {
  const type = layer?.type || "shape";

  if (type === "text") {
    return createTextNode(layer);
  }

  if (type === "button") {
    return createButtonNode(layer);
  }

  if (type === "input") {
    return createInputNode(layer);
  }

  if (type === "image") {
    return createImageNode(layer);
  }

  return createShapeNode(layer);
}

async function createTextNode(layer) {
  const node = figma.createText();
  node.name = layer.name || "Text";
  node.x = clampNumber(layer.x, 0);
  node.y = clampNumber(layer.y, 0);

  await figma.loadFontAsync(resolveFont(layer.fontWeight));
  node.fontName = resolveFont(layer.fontWeight);
  node.characters = layer.text || "";
  node.fontSize = clampNumber(layer.fontSize, 16);
  node.lineHeight = { unit: "AUTO" };
  node.letterSpacing = { unit: "PERCENT", value: 0 };
  node.textAutoResize = "WIDTH_AND_HEIGHT";
  node.fills = [solidPaint(layer.color || "#111827")];

  const align = String(layer.textAlign || "").toUpperCase();
  if (align === "CENTER" || align === "RIGHT" || align === "JUSTIFIED") {
    node.textAlignHorizontal = align;
  }

  if (typeof layer.opacity === "number") {
    node.opacity = Math.max(0, Math.min(1, layer.opacity));
  }

  if (layer.width && layer.height) {
    node.resize(Math.max(1, layer.width), Math.max(1, layer.height));
    node.textAutoResize = "HEIGHT";
  }

  return node;
}

async function createButtonNode(layer) {
  const frame = figma.createFrame();
  frame.name = layer.name || "Button";
  frame.layoutMode = "NONE";
  frame.clipsContent = false;
  frame.x = clampNumber(layer.x, 0);
  frame.y = clampNumber(layer.y, 0);
  frame.resize(clampNumber(layer.width, 120), clampNumber(layer.height, 40));
  frame.cornerRadius = clampNumber(layer.borderRadius, 8);
  frame.fills = [solidPaint(layer.background || "#2563EB")];
  frame.strokes = createStrokeArray(layer.borderColor, layer.borderWidth);
  frame.strokeWeight = clampNumber(layer.borderWidth, 0);

  const text = figma.createText();
  await figma.loadFontAsync(resolveFont(layer.fontWeight));
  text.fontName = resolveFont(layer.fontWeight);
  text.characters = layer.text || "Button";
  text.fontSize = clampNumber(layer.fontSize, 14);
  text.fills = [solidPaint(layer.color || "#FFFFFF")];
  text.textAutoResize = "WIDTH_AND_HEIGHT";
  text.x = Math.max(0, frame.width / 2 - text.width / 2);
  text.y = Math.max(0, frame.height / 2 - text.height / 2);
  frame.appendChild(text);

  return frame;
}

async function createInputNode(layer) {
  const frame = figma.createFrame();
  frame.name = layer.name || "Input";
  frame.layoutMode = "NONE";
  frame.clipsContent = false;
  frame.x = clampNumber(layer.x, 0);
  frame.y = clampNumber(layer.y, 0);
  frame.resize(clampNumber(layer.width, 240), clampNumber(layer.height, 44));
  frame.cornerRadius = clampNumber(layer.borderRadius, 8);
  frame.fills = [solidPaint(layer.background || "#FFFFFF")];
  frame.strokes = createStrokeArray(layer.borderColor || "#D1D5DB", layer.borderWidth ?? 1);
  frame.strokeWeight = clampNumber(layer.borderWidth, 1);

  const text = figma.createText();
  await figma.loadFontAsync(resolveFont(layer.fontWeight));
  text.fontName = resolveFont(layer.fontWeight);
  text.characters = layer.text || layer.placeholder || "Input";
  text.fontSize = clampNumber(layer.fontSize, 14);
  text.fills = [solidPaint(layer.text ? layer.color || "#111827" : "#94A3B8")];
  text.textAutoResize = "WIDTH_AND_HEIGHT";
  text.x = 12;
  text.y = Math.max(0, frame.height / 2 - text.height / 2);
  frame.appendChild(text);

  return frame;
}

async function createImageNode(layer) {
  const rect = figma.createRectangle();
  rect.name = layer.name || "Image";
  rect.x = clampNumber(layer.x, 0);
  rect.y = clampNumber(layer.y, 0);
  rect.resize(clampNumber(layer.width, 120), clampNumber(layer.height, 120));
  rect.cornerRadius = clampNumber(layer.borderRadius, 0);
  rect.fills = [solidPaint("#E2E8F0")];
  rect.strokes = createStrokeArray(layer.borderColor || "#CBD5E1", layer.borderWidth ?? 1);
  rect.strokeWeight = clampNumber(layer.borderWidth, 1);

  if (layer.src && isRemoteOrDataUrl(layer.src)) {
    try {
      const response = await fetch(layer.src);
      if (response.ok) {
        const bytes = new Uint8Array(await response.arrayBuffer());
        const image = figma.createImage(bytes);
        rect.fills = [
          {
            type: "IMAGE",
            scaleMode: "FILL",
            imageHash: image.hash,
          },
        ];
        rect.strokes = [];
        rect.strokeWeight = 0;
      }
    } catch (error) {
      // Keep the placeholder rectangle if the image cannot be fetched.
    }
  }

  return rect;
}

function createShapeNode(layer) {
  const rect = figma.createRectangle();
  rect.name = layer.name || "Block";
  rect.x = clampNumber(layer.x, 0);
  rect.y = clampNumber(layer.y, 0);
  rect.resize(clampNumber(layer.width, 100), clampNumber(layer.height, 100));
  rect.cornerRadius = clampNumber(layer.borderRadius, 0);
  rect.fills = [solidPaint(layer.background || "#F8FAFC")];
  rect.strokes = createStrokeArray(layer.borderColor, layer.borderWidth);
  rect.strokeWeight = clampNumber(layer.borderWidth, 0);
  if (typeof layer.opacity === "number") {
    rect.opacity = Math.max(0, Math.min(1, layer.opacity));
  }
  return rect;
}

function createStrokeArray(color, width) {
  return clampNumber(width, 0) > 0 ? [solidPaint(color || "#D1D5DB")] : [];
}

async function loadRequiredFonts(layers) {
  const weights = new Set(["regular"]);
  for (const layer of layers) {
    if (layer?.type === "text" || layer?.type === "button" || layer?.type === "input") {
      weights.add(isBoldWeight(layer.fontWeight) ? "bold" : "regular");
    }
  }

  for (const weight of weights) {
    await figma.loadFontAsync(resolveFont(weight));
  }
}

function resolveFont(weight) {
  return {
    family: "Inter",
    style: isBoldWeight(weight) ? "Bold" : "Regular",
  };
}

function isBoldWeight(weight) {
  if (typeof weight === "number") return weight >= 600;
  const value = String(weight || "").toLowerCase();
  return ["bold", "semibold", "600", "700", "800", "900"].includes(value);
}

function solidPaint(color) {
  const rgb = hexToRgb(color || "#FFFFFF");
  return {
    type: "SOLID",
    color: {
      r: rgb.r / 255,
      g: rgb.g / 255,
      b: rgb.b / 255,
    },
  };
}

function hexToRgb(color) {
  const value = String(color || "").trim();
  const normalized = value.startsWith("#") ? value.slice(1) : value;

  if (normalized.length === 3) {
    return {
      r: Number.parseInt(normalized[0] + normalized[0], 16),
      g: Number.parseInt(normalized[1] + normalized[1], 16),
      b: Number.parseInt(normalized[2] + normalized[2], 16),
    };
  }

  const full = normalized.padEnd(6, "0").slice(0, 6);
  return {
    r: Number.parseInt(full.slice(0, 2), 16),
    g: Number.parseInt(full.slice(2, 4), 16),
    b: Number.parseInt(full.slice(4, 6), 16),
  };
}

function clampNumber(value, fallback) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(0, parsed);
}

function isRemoteOrDataUrl(value) {
  return /^https?:\/\//i.test(value) || /^data:/i.test(value);
}
