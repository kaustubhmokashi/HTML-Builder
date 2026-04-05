const landingScreen = document.getElementById("landingScreen");
const landingUrlForm = document.getElementById("landingUrlForm");
const landingUrlInput = document.getElementById("landingUrlInput");
const startBlankBtn = document.getElementById("startBlankBtn");
const appShell = document.querySelector(".app-shell");
const stage = document.getElementById("stage");
const fileTree = document.getElementById("fileTree");
const fileEditor = document.getElementById("fileEditor");
const activeFilePathLabel = document.getElementById("activeFilePath");
const activeFileTypeLabel = document.getElementById("activeFileType");
const projectSummary = document.getElementById("projectSummary");
const dropHint = document.getElementById("dropHint");
const syncBadge = document.getElementById("syncBadge");
const selectionLabel = document.getElementById("selectionLabel");
const inspectorHint = document.getElementById("inspectorHint");
const frameWidthInput = document.getElementById("frameWidth");
const frameHeightInput = document.getElementById("frameHeight");
const frameFields = document.getElementById("frameFields");

const propType = document.getElementById("propType");
const propText = document.getElementById("propText");
const propPlaceholder = document.getElementById("propPlaceholder");
const propX = document.getElementById("propX");
const propY = document.getElementById("propY");
const propWidth = document.getElementById("propWidth");
const propHeight = document.getElementById("propHeight");
const propBackground = document.getElementById("propBackground");
const propBackgroundHex = document.getElementById("propBackgroundHex");
const propBackgroundSwatch = document.getElementById("propBackgroundSwatch");
const propColor = document.getElementById("propColor");
const propColorHex = document.getElementById("propColorHex");
const propColorSwatch = document.getElementById("propColorSwatch");
const propBorderColor = document.getElementById("propBorderColor");
const propBorderColorHex = document.getElementById("propBorderColorHex");
const propBorderColorSwatch = document.getElementById("propBorderColorSwatch");
const propRadius = document.getElementById("propRadius");
const propBorderWidth = document.getElementById("propBorderWidth");
const propFontSize = document.getElementById("propFontSize");
const deleteBtn = document.getElementById("deleteBtn");
const duplicateBtn = document.getElementById("duplicateBtn");
const newFileBtn = document.getElementById("newFileBtn");
const visualModeBtn = document.getElementById("visualModeBtn");
const codeModeBtn = document.getElementById("codeModeBtn");
const importBtn = document.getElementById("importBtn");
const importInput = document.getElementById("importInput");
const importFolderBtn = document.getElementById("importFolderBtn");
const importFolderInput = document.getElementById("importFolderInput");
const importUrlBtn = document.getElementById("importUrlBtn");
const previewBtn = document.getElementById("previewBtn");
const exportBtn = document.getElementById("exportBtn");
const alignButtons = [...document.querySelectorAll("[data-align]")];
const addButtons = [...document.querySelectorAll("[data-add]")];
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

const elementTypes = {
  box: { label: "Box", tag: "div", text: "Box", placeholder: "", background: "#ffffff" },
  text: { label: "Text", tag: "p", text: "Headline", placeholder: "", background: "transparent" },
  button: { label: "Button", tag: "button", text: "Click me", placeholder: "", background: "#ffffff" },
  input: { label: "Input", tag: "input", text: "", placeholder: "Enter text", background: "#ffffff" },
};

const colorControlMap = {
  background: { input: propBackground, hex: propBackgroundHex, swatch: propBackgroundSwatch },
  color: { input: propColor, hex: propColorHex, swatch: propColorSwatch },
  borderColor: { input: propBorderColor, hex: propBorderColorHex, swatch: propBorderColorSwatch },
};

const initialNodes = [];

let state = {
  frame: {
    width: 1920,
    height: 1080,
  },
  nodes: structuredClone(initialNodes),
  script: "",
  projectFiles: createGeneratedProjectFiles("index.html", "styles.css", "script.js", ""),
  activeFilePath: "index.html",
  workspaceMode: "visual",
  canvasMode: "designer",
  entryPaths: {
    html: "index.html",
    css: "styles.css",
    js: "script.js",
  },
  selectedIds: [],
  primarySelectedId: null,
  lastParseError: "",
  hasStarted: false,
  importBaseUrl: "",
  snapshotSelection: null,
};

let dragState = null;
let resizeState = null;
let marqueeState = null;
let codeSyncTimer = null;
let colorPickerState = null;
let saturationDragState = null;

for (const [type, config] of Object.entries(elementTypes)) {
  const option = document.createElement("option");
  option.value = type;
  option.textContent = config.label;
  propType.append(option);
}

addButtons.forEach((button) => {
  button.addEventListener("click", () => {
    addNode(button.dataset.add);
  });
});

alignButtons.forEach((button) => {
  button.addEventListener("click", () => alignSelected(button.dataset.align));
});

stage.addEventListener("mousedown", onStageMouseDown);
stage.addEventListener("dragenter", onStageDragEnter);
stage.addEventListener("dragover", onStageDragOver);
stage.addEventListener("dragleave", onStageDragLeave);
stage.addEventListener("drop", onStageDrop);
window.addEventListener("mousemove", onPointerMove);
window.addEventListener("mouseup", stopInteractions);
window.addEventListener("keydown", onWindowKeyDown);
window.addEventListener("message", onWindowMessage);
window.addEventListener("pointerdown", onWindowPointerDown);

fileEditor.addEventListener("input", onFileEditorInput);
fileEditor.addEventListener("click", onFileEditorSelectionChange);
fileEditor.addEventListener("keyup", onFileEditorSelectionChange);
fileEditor.addEventListener("select", onFileEditorSelectionChange);

[
  frameWidthInput,
  frameHeightInput,
  propType,
  propText,
  propPlaceholder,
  propX,
  propY,
  propWidth,
  propHeight,
  propBackground,
  propBackgroundHex,
  propColor,
  propColorHex,
  propBorderColor,
  propBorderColorHex,
  propRadius,
  propBorderWidth,
  propFontSize,
].forEach((input) => {
  input.addEventListener("input", onInspectorInput);
});

deleteBtn.addEventListener("click", () => {
  if (!state.selectedIds.length) return;
  const selected = new Set(state.selectedIds);
  state.nodes = state.nodes.filter((node) => !selected.has(node.id));
  state.selectedIds = [];
  state.primarySelectedId = null;
  syncFromState();
});

duplicateBtn.addEventListener("click", () => {
  const selectedNodes = getSelectedNodes();
  if (!selectedNodes.length) return;
  const clones = selectedNodes.map((node) => ({ ...node, id: createId(), x: node.x + 24, y: node.y + 24 }));
  state.nodes.push(...clones);
  state.selectedIds = clones.map((node) => node.id);
  state.primarySelectedId = clones.at(-1)?.id ?? null;
  syncFromState();
});

previewBtn.addEventListener("click", openPreviewTab);
exportBtn.addEventListener("click", exportProject);
importBtn.addEventListener("click", () => importInput.click());
importFolderBtn.addEventListener("click", () => importFolderInput.click());
importInput.addEventListener("change", onImportFiles);
importFolderInput.addEventListener("change", onImportFiles);
importUrlBtn.addEventListener("click", onImportUrl);
newFileBtn.addEventListener("click", onCreateFile);
visualModeBtn.addEventListener("click", () => setWorkspaceMode("visual"));
codeModeBtn.addEventListener("click", () => setWorkspaceMode("code"));
landingUrlForm.addEventListener("submit", onLandingUrlSubmit);
startBlankBtn.addEventListener("click", startBlankProject);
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

function syncFromState() {
  syncProjectFilesFromState();
  renderAppState();
  renderWorkspaceMode();
  renderStage();
  renderInspector();
  renderProjectFiles();
  updateStatus("Synced");
}

function renderAppState() {
  landingScreen.hidden = state.hasStarted;
  appShell.hidden = !state.hasStarted;
}

function startBlankProject() {
  resetToBlankProject();
  state.hasStarted = true;
  syncFromState();
}

function resetToBlankProject() {
  state.frame = {
    width: 1920,
    height: 1080,
  };
  state.nodes = [];
  state.script = "";
  state.projectFiles = createGeneratedProjectFiles("index.html", "styles.css", "script.js", "");
  state.activeFilePath = "index.html";
  state.workspaceMode = "visual";
  state.canvasMode = "designer";
  state.entryPaths = {
    html: "index.html",
    css: "styles.css",
    js: "script.js",
  };
  state.lastParseError = "";
  state.importBaseUrl = "";
  state.snapshotSelection = null;
  setSelection([]);
}

function onLandingUrlSubmit(event) {
  event.preventDefault();
  onImportUrl(landingUrlInput.value.trim());
}

function createId() {
  return `node-${Math.random().toString(36).slice(2, 8)}`;
}

function createNode(type) {
  const config = elementTypes[type];
  return {
    id: createId(),
    type,
    tag: config.tag,
    text: config.text,
    placeholder: config.placeholder,
    x: 96,
    y: 96,
    width: type === "text" ? 280 : 180,
    height: type === "text" ? 44 : 44,
    background: config.background,
    color: "#111827",
    borderColor: type === "text" ? "transparent" : "#cbd5e1",
    borderWidth: type === "text" ? 0 : 1,
    borderRadius: type === "button" ? 8 : 8,
    fontSize: type === "text" ? 24 : 13,
  };
}

function addNode(type) {
  if (state.canvasMode !== "designer") return;
  const nextNode = createNode(type);
  state.nodes.push(nextNode);
  setSelection([nextNode.id], nextNode.id);
  syncFromState();
}

function getSelectedNode() {
  return state.nodes.find((node) => node.id === state.primarySelectedId) ?? null;
}

function getSelectedNodes() {
  const selected = new Set(state.selectedIds);
  return state.nodes.filter((node) => selected.has(node.id));
}

function isSelected(id) {
  return state.selectedIds.includes(id);
}

function setSelection(ids, primaryId = ids.at(-1) ?? null) {
  state.selectedIds = [...new Set(ids)];
  state.primarySelectedId = primaryId && state.selectedIds.includes(primaryId)
    ? primaryId
    : state.selectedIds.at(-1) ?? null;
}

function renderStage() {
  if (state.canvasMode === "snapshot") {
    renderSnapshotStage();
    return;
  }

  const root = document.createElement("div");
  root.className = "canvas-root";
  root.style.width = `${state.frame.width}px`;
  root.style.height = `${state.frame.height}px`;

  state.nodes.forEach((node) => {
    const element = document.createElement(node.tag === "input" ? "div" : node.tag);
    element.className = "canvas-node";
    element.dataset.nodeId = node.id;
    element.style.left = `${node.x}px`;
    element.style.top = `${node.y}px`;
    element.style.width = `${node.width}px`;
    element.style.height = `${node.height}px`;
    element.style.background = node.background;
    element.style.color = node.color;
    element.style.borderColor = node.borderColor;
    element.style.borderWidth = `${node.borderWidth}px`;
    element.style.borderStyle = "solid";
    element.style.borderRadius = `${node.borderRadius}px`;
    element.style.fontSize = `${node.fontSize}px`;

    if (node.type === "text") {
      element.style.justifyContent = "flex-start";
      element.style.alignItems = "flex-start";
      element.style.padding = "0";
      element.textContent = node.text;
    } else if (node.type === "input") {
      const input = document.createElement("input");
      input.type = "text";
      input.placeholder = node.placeholder;
      input.value = node.text;
      element.append(input);
      element.style.padding = "0 14px";
      element.style.justifyContent = "flex-start";
    } else {
      element.textContent = node.text;
    }

    if (isSelected(node.id)) {
      element.classList.add("is-selected");
    }

    if (node.id === state.primarySelectedId) {
      const handle = document.createElement("div");
      handle.className = "resize-handle";
      handle.dataset.resizeId = node.id;
      element.append(handle);
    }

    root.append(element);
  });

  stage.replaceChildren(root, dropHint);
  stage.classList.toggle("has-content", state.nodes.length > 0);
  if (state.selectedIds.length === 1 && getSelectedNode()) {
    selectionLabel.textContent = `${getSelectedNode().id} • ${elementTypes[getSelectedNode().type].label}`;
  } else if (state.selectedIds.length > 1) {
    selectionLabel.textContent = `${state.selectedIds.length} elements selected`;
  } else {
    selectionLabel.textContent = `Frame • ${state.frame.width} x ${state.frame.height}`;
  }
}

function renderSnapshotStage() {
  const frame = document.createElement("div");
  frame.className = "snapshot-frame";
  frame.style.width = `${state.frame.width}px`;
  frame.style.height = `${state.frame.height}px`;

  const iframe = document.createElement("iframe");
  iframe.className = "snapshot-iframe";
  iframe.setAttribute("title", "Imported page snapshot");
  iframe.setAttribute("sandbox", "allow-same-origin allow-scripts");
  iframe.srcdoc = generatePreviewDocument();
  frame.append(iframe);

  stage.replaceChildren(frame, dropHint);
  stage.classList.add("has-content");
  selectionLabel.textContent = `Live snapshot • ${basename(state.entryPaths.html)}`;
}

function renderInspector() {
  const snapshotMode = state.canvasMode === "snapshot";
  const snapshotSelection = state.snapshotSelection;
  const node = getSelectedNode();
  const multiSelect = state.selectedIds.length > 1;
  const fieldInputs = [
    propType,
    propText,
    propPlaceholder,
    propX,
    propY,
    propWidth,
    propHeight,
    propBackground,
    propBackgroundHex,
    propColor,
    propColorHex,
    propBorderColor,
    propBorderColorHex,
    propRadius,
    propBorderWidth,
    propFontSize,
  ];
  const hasSelection = state.selectedIds.length > 0;

  fieldInputs.forEach((input) => {
    input.disabled = !snapshotMode && (!node || multiSelect);
  });

  [deleteBtn, duplicateBtn, ...alignButtons].forEach((input) => {
    input.disabled = snapshotMode || !hasSelection;
  });

  addButtons.forEach((button) => {
    button.disabled = snapshotMode;
  });

  Object.values(colorControlMap).forEach(({ swatch }) => {
    swatch.disabled = snapshotMode ? !snapshotSelection : (!node || multiSelect);
  });

  if (snapshotMode) {
    frameFields.hidden = false;
    frameWidthInput.disabled = false;
    frameHeightInput.disabled = false;
    frameWidthInput.value = state.frame.width;
    frameHeightInput.value = state.frame.height;
    if (!snapshotSelection) {
      propType.value = "box";
      propText.value = "";
      propPlaceholder.value = "";
      propX.value = "";
      propY.value = "";
      propWidth.value = "";
      propHeight.value = "";
      propBackground.value = "#ffffff";
      propBackgroundHex.value = "#FFFFFF";
      propColor.value = "#111827";
      propColorHex.value = "#111827";
      propBorderColor.value = "#000000";
      propBorderColorHex.value = "#000000";
      propRadius.value = "";
      propBorderWidth.value = "";
      propFontSize.value = "";
      propPlaceholder.disabled = true;
      propText.disabled = true;
      propBackgroundHex.disabled = true;
      propColorHex.disabled = true;
      propBorderColorHex.disabled = true;
      propRadius.disabled = true;
      propBorderWidth.disabled = true;
      propFontSize.disabled = true;
      inspectorHint.hidden = false;
      inspectorHint.textContent =
        "Snapshot mode keeps imported pages faithful. Click an element inside the imported page to edit its text and inline styles.";
      return;
    }

    frameFields.hidden = true;
    frameWidthInput.disabled = true;
    frameHeightInput.disabled = true;
    inspectorHint.hidden = false;
    inspectorHint.textContent =
      `Editing imported <${snapshotSelection.tag}> element. Changes are written back into the imported HTML as inline edits.`;
    propType.value = inferSnapshotSelectionType(snapshotSelection);
    propText.value = snapshotSelection.text || "";
    propPlaceholder.value = snapshotSelection.placeholder || "";
    propPlaceholder.disabled = !["input", "textarea"].includes(snapshotSelection.tag);
    propX.value = snapshotSelection.x ?? "";
    propY.value = snapshotSelection.y ?? "";
    propWidth.value = snapshotSelection.width ?? "";
    propHeight.value = snapshotSelection.height ?? "";
    propBackground.value = toColorInput(snapshotSelection.background);
    propBackgroundHex.value = toColorInput(snapshotSelection.background).toUpperCase();
    propColor.value = toColorInput(snapshotSelection.color);
    propColorHex.value = toColorInput(snapshotSelection.color).toUpperCase();
    propBorderColor.value = toColorInput(snapshotSelection.borderColor);
    propBorderColorHex.value = toColorInput(snapshotSelection.borderColor).toUpperCase();
    propRadius.value = snapshotSelection.borderRadius ?? 0;
    propBorderWidth.value = snapshotSelection.borderWidth ?? 0;
    propFontSize.value = snapshotSelection.fontSize ?? "";
    propType.disabled = true;
    propX.disabled = true;
    propY.disabled = true;
    propWidth.disabled = true;
    propHeight.disabled = true;
    updateColorSwatches();
    return;
  }

  if (!node) {
    frameFields.hidden = false;
    frameWidthInput.disabled = false;
    frameHeightInput.disabled = false;
    frameWidthInput.value = state.frame.width;
    frameHeightInput.value = state.frame.height;
    inspectorHint.hidden = false;
    inspectorHint.textContent =
      "No element is selected. You are editing the frame size for the design canvas.";
    return;
  }

  if (multiSelect) {
    frameFields.hidden = true;
    frameWidthInput.disabled = true;
    frameHeightInput.disabled = true;
    inspectorHint.hidden = false;
    inspectorHint.textContent =
      `${state.selectedIds.length} elements selected. Use align, duplicate, delete, drag, or arrow keys to edit them together.`;
    return;
  }

  frameFields.hidden = true;
  frameWidthInput.disabled = true;
  frameHeightInput.disabled = true;
  inspectorHint.hidden = true;
  propType.value = node.type;
  propText.value = node.text;
  propPlaceholder.value = node.placeholder;
  propPlaceholder.disabled = node.type !== "input";
  propX.value = node.x;
  propY.value = node.y;
  propWidth.value = node.width;
  propHeight.value = node.height;
  propBackground.value = toColorInput(node.background);
  propBackgroundHex.value = toColorInput(node.background).toUpperCase();
  propColor.value = toColorInput(node.color);
  propColorHex.value = toColorInput(node.color).toUpperCase();
  propBorderColor.value = toColorInput(node.borderColor);
  propBorderColorHex.value = toColorInput(node.borderColor).toUpperCase();
  propRadius.value = node.borderRadius;
  propBorderWidth.value = node.borderWidth;
  propFontSize.value = node.fontSize;
  updateColorSwatches();
}

function generateCode() {
  return generateCodeFromModel(state.nodes, state.frame);
}

function generateCodeFromModel(nodes, frame) {
  const html = [
    '<div class="canvas-root">',
    ...nodes.map((node) => {
      const className = `node ${node.id}`;

      if (node.type === "input") {
        return `  <input class="${className}" data-node-id="${node.id}" data-node-type="${node.type}" type="text" placeholder="${escapeAttribute(
          node.placeholder
        )}" value="${escapeAttribute(node.text)}" />`;
      }

      return `  <${node.tag} class="${className}" data-node-id="${node.id}" data-node-type="${node.type}">${escapeHtml(
        node.text
      )}</${node.tag}>`;
    }),
    "</div>",
  ].join("\n");

  const cssLines = [
    "body {",
    "  margin: 0;",
    "  min-height: 100vh;",
    "  display: grid;",
    "  place-items: start center;",
    "  background: #f3f4f6;",
    "  padding: 24px;",
    "  box-sizing: border-box;",
    "  font-family: Inter, 'Segoe UI', sans-serif;",
    "}",
    "",
    ".canvas-root {",
    "  position: relative;",
    `  width: ${frame.width}px;`,
    `  height: ${frame.height}px;`,
    "  margin: 0 auto;",
    "  background: #ffffff;",
    "  box-shadow: 0 0 0 1px #d1d5db, 0 12px 28px rgba(15, 23, 42, 0.08);",
    "}",
    "",
    ".node {",
    "  position: absolute;",
    "  box-sizing: border-box;",
    "  display: flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  font-family: Inter, 'Segoe UI', sans-serif;",
    "  white-space: pre-wrap;",
    "  overflow: hidden;",
    "}",
    "",
    ".node[data-node-type='text'] {",
    "  justify-content: flex-start;",
    "  align-items: flex-start;",
    "  padding: 0;",
    "  margin: 0;",
    "}",
    "",
    ".node[data-node-type='input'] {",
    "  justify-content: flex-start;",
    "  padding: 0 14px;",
    "  outline: none;",
    "}",
    "",
    ".node[data-node-type='button'] {",
    "  appearance: none;",
    "  -webkit-appearance: none;",
    "}",
    "",
    ".node[data-node-type='input']::placeholder {",
    "  color: #9ca3af;",
    "}",
    "",
    ".node[data-node-type='input']:focus {",
    "  outline: none;",
    "}",
    "",
  ];

  nodes.forEach((node) => {
    cssLines.push(`.${node.id} {`);
    cssLines.push(`  left: ${node.x}px;`);
    cssLines.push(`  top: ${node.y}px;`);
    cssLines.push(`  width: ${node.width}px;`);
    cssLines.push(`  height: ${node.height}px;`);
    cssLines.push(`  background: ${node.background};`);
    cssLines.push(`  color: ${node.color};`);
    cssLines.push(`  border: ${node.borderWidth}px solid ${node.borderColor};`);
    cssLines.push(`  border-radius: ${node.borderRadius}px;`);
    cssLines.push(`  font-size: ${node.fontSize}px;`);
    cssLines.push("}");
    cssLines.push("");
  });

  return { html, css: cssLines.join("\n") };
}

function generatePreviewDocument() {
  if (state.canvasMode === "snapshot") {
    return buildSnapshotDocument(
      getFileContent(state.entryPaths.html),
      getFileContent(state.entryPaths.css),
      getFileContent(state.entryPaths.js),
      { includeEditorBridge: true }
    );
  }

  const generated = generateCode();
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>HTML Builder Preview</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: start center;
        background: #f3f4f6;
        padding: 24px;
        box-sizing: border-box;
        font-family: Inter, 'Segoe UI', sans-serif;
      }

${getFileContent(state.entryPaths.css) || generated.css}
    </style>
  </head>
  <body>
${getFileContent(state.entryPaths.html) || generated.html}
    <script>
${getFileContent(state.entryPaths.js) || state.script}
    </script>
  </body>
</html>`;
}

function openPreviewTab() {
  const doc = generatePreviewDocument();
  const previewWindow = window.open("", "_blank", "noopener,noreferrer");
  if (!previewWindow) {
    updateStatus("Preview blocked by browser", true);
    return;
  }

  previewWindow.document.open();
  previewWindow.document.write(doc);
  previewWindow.document.close();
  updateStatus("Preview opened");
}

async function exportProject() {
  if (state.canvasMode === "snapshot") {
    const bundledSnapshot = await bundleSnapshotAssets(
      getFileContent(state.entryPaths.html),
      getFileContent(state.entryPaths.css)
    );
    const standaloneHtml = buildSnapshotDocument(
      bundledSnapshot.html,
      bundledSnapshot.css,
      getFileContent(state.entryPaths.js),
      { includeEditorBridge: false, includeBaseHref: false }
    );
    const zipFiles = [
      { path: "standalone-page.html", content: standaloneHtml },
      ...bundledSnapshot.assets,
      ...state.projectFiles.map((file) => ({ path: `source/${file.path}`, content: file.content })),
    ];
    await downloadZip("html-builder-export.zip", zipFiles);
    updateStatus("Zip exported");
    return;
  }

  await downloadZip(
    "html-builder-project.zip",
    state.projectFiles.map((file) => ({ path: file.path, content: file.content }))
  );
  updateStatus("Zip exported");
}

function downloadFile(filename, contents, type) {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

async function downloadZip(filename, files) {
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

function queueCodeSync(source) {
  updateStatus(`Syncing ${source.toUpperCase()}...`);
  clearTimeout(codeSyncTimer);
  codeSyncTimer = setTimeout(() => {
    try {
      if (state.canvasMode === "snapshot") {
        state.script = getFileContent(state.entryPaths.js);
        renderStage();
        renderInspector();
        updateStatus("Synced");
        return;
      }

      const parsed = parseCode(
        getFileContent(state.entryPaths.html),
        getFileContent(state.entryPaths.css)
      );
      state.frame = parsed.frame;
      state.nodes = parsed.nodes;
      state.script = getFileContent(state.entryPaths.js);
      state.selectedIds = state.selectedIds.filter((id) => state.nodes.some((node) => node.id === id));
      if (!state.selectedIds.length) {
        state.primarySelectedId = null;
      } else if (!state.selectedIds.includes(state.primarySelectedId)) {
        state.primarySelectedId = state.selectedIds.at(-1) ?? null;
      }
      renderStage();
      renderInspector();
      updateStatus("Synced");
    } catch (error) {
      state.lastParseError = error.message;
      updateStatus(error.message, true);
    }
  }, 350);
}

function parseCode(html, css) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const root = doc.querySelector(".canvas-root");
  const cssMap = parseCssBlocks(css);
  const frameStyles = root
    ? cssMap["canvas-root"] ?? {}
    : extractInlineStyleMap(doc.body?.getAttribute("style") || "");
  const nodes = [];
  const elementsToImport = root
    ? [...root.children]
    : getImportableElements(doc.body);

  elementsToImport.forEach((element, index) => {
    const tag = element.tagName.toLowerCase();
    const type = inferType(tag, element);
    const id = root
      ? element.getAttribute("data-node-id") || findNodeIdFromClass(element.className)
      : element.id || `node-import-${index + 1}`;
    const styles = getElementStyleMap(element, cssMap);
    const fallbackY = 32 + index * 72;

    nodes.push({
      id,
      type,
      tag,
      text: tag === "input" ? element.getAttribute("value") || "" : element.textContent.trim(),
      placeholder: element.getAttribute("placeholder") || "",
      x: parsePixel(styles.left, 32),
      y: parsePixel(styles.top, fallbackY),
      width: parsePixel(styles.width, type === "text" ? 280 : 180),
      height: parsePixel(styles.height, type === "text" ? 40 : 48),
      background: styles.background || (type === "text" ? "transparent" : "#ffffff"),
      color: styles.color || "#111827",
      borderColor: parseBorderColor(styles.border) || styles["border-color"] || "transparent",
      borderWidth: parseBorderWidth(styles.border) || parsePixel(styles["border-width"], 0),
      borderRadius: parsePixel(styles["border-radius"], 0),
      fontSize: parsePixel(styles["font-size"], type === "text" ? 24 : 13),
    });
  });

  if (!nodes.length) {
    throw new Error("No editable elements found in pasted HTML.");
  }

  return {
    frame: {
      width: parsePixel(frameStyles.width, 1920),
      height: parsePixel(frameStyles.height, 1080),
    },
    nodes,
  };
}

async function onImportFiles(event) {
  const files = [...(event.target.files ?? [])];
  if (!files.length) return;
  await importFileList(files);
  importInput.value = "";
  importFolderInput.value = "";
}

async function importFileList(files) {
  const acceptedFiles = files.filter((file) => /\.(html?|css|js)$/i.test(file.name));
  if (!acceptedFiles.length) {
    updateStatus("No HTML, CSS, or JS files found", true);
    return;
  }

  const contents = await Promise.all(acceptedFiles.map(async (file) => ({
    path: file.webkitRelativePath || file.name,
    name: (file.webkitRelativePath || file.name).toLowerCase(),
    text: await file.text(),
  })));

  const htmlFile = pickPrimaryHtmlFile(contents);
  const cssFiles = contents.filter((file) => file.name.endsWith(".css"));
  const jsFiles = contents.filter((file) => file.name.endsWith(".js"));

  let importedHtml = htmlFile?.text ?? getFileContent(state.entryPaths.html);
  let importedCss = cssFiles.map((file) => file.text).join("\n\n");
  let importedJs = jsFiles.map((file) => file.text).join("\n\n");
  let htmlAssetRefs = { cssPaths: [], jsPaths: [] };

  if (htmlFile) {
    const extracted = extractAssetsFromHtml(htmlFile.text);
    importedHtml = extracted.html;
    importedCss = [extracted.css, importedCss].filter(Boolean).join("\n\n");
    importedJs = [extracted.js, importedJs].filter(Boolean).join("\n\n");
    htmlAssetRefs = {
      cssPaths: extracted.cssPaths.map((path) => resolveImportPath(htmlFile.path, path)),
      jsPaths: extracted.jsPaths.map((path) => resolveImportPath(htmlFile.path, path)),
    };
  }

  const projectFiles = contents.map((file) => ({
    path: file.path,
    content: file.text,
    type: inferFileType(file.path),
  }));

  if (htmlFile && extractedNeedsVirtualFiles(projectFiles, importedCss, importedJs)) {
    projectFiles.push(
      { path: "styles.css", content: importedCss, type: "css" },
      { path: "script.js", content: importedJs, type: "js" }
    );
    const htmlIndex = projectFiles.findIndex((file) => file.path.toLowerCase() === htmlFile.path.toLowerCase());
    if (htmlIndex >= 0) {
      projectFiles[htmlIndex] = {
        ...projectFiles[htmlIndex],
        content: importedHtml,
      };
    }
  }

  if (!projectFiles.length && importedHtml) {
    projectFiles.push(
      { path: "index.html", content: importedHtml, type: "html" },
      { path: "styles.css", content: importedCss, type: "css" },
      { path: "script.js", content: importedJs, type: "js" }
    );
  }

  try {
    let nextProjectFiles = normalizeProjectFiles(projectFiles);
    let nextEntryPaths;
    let nextFrame;
    let nextNodes;
    let nextScript = "";

    if (htmlFile) {
      nextEntryPaths = {
        html: "snapshot/index.html",
        css: "snapshot/styles.css",
        js: "snapshot/script.js",
      };
      nextFrame = { width: 1440, height: 2200 };
      nextNodes = [];
      nextScript = importedJs;
      nextProjectFiles = normalizeProjectFiles([
        {
          path: nextEntryPaths.html,
          content: htmlFile.text,
          type: "html",
        },
        { path: nextEntryPaths.css, content: importedCss, type: "css" },
        { path: nextEntryPaths.js, content: importedJs, type: "js" },
      ]);
    } else {
      nextEntryPaths = pickEntryPaths(nextProjectFiles, htmlFile?.path, htmlAssetRefs);
      const parsed = parseCode(
        getProjectFileContent(nextProjectFiles, nextEntryPaths.html),
        getProjectFileContent(nextProjectFiles, nextEntryPaths.css)
      );
      nextFrame = parsed.frame;
      nextNodes = parsed.nodes;
      nextScript = getProjectFileContent(nextProjectFiles, nextEntryPaths.js);
    }

    state.frame = nextFrame;
    state.nodes = nextNodes;
    state.projectFiles = nextProjectFiles;
    state.entryPaths = nextEntryPaths;
    state.script = nextScript;
    state.importBaseUrl = "";
    state.snapshotSelection = null;
    state.activeFilePath = state.entryPaths.html;
    state.workspaceMode = "visual";
    state.canvasMode = htmlFile ? "snapshot" : "designer";
    state.hasStarted = true;
    setSelection([]);
    syncFromState();
    updateStatus(`Imported ${acceptedFiles.length} file${acceptedFiles.length === 1 ? "" : "s"}`);
  } catch (error) {
    updateStatus(error.message, true);
  }
}

async function onImportUrl(initialUrl = "") {
  const requestedUrl = initialUrl || window.prompt("Import webpage URL", "https://example.com");
  const url = requestedUrl?.trim();
  if (!url) return;

  updateStatus("Fetching URL...");

  try {
    const response = await fetch("/import-url", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url }),
    });

    if (response.status === 404 || response.status === 501) {
      throw new Error("URL import needs the custom local server. Run `python3 app_server.py` and reopen the app.");
    }

    if (!response.ok) {
      throw new Error(`URL import failed (${response.status})`);
    }

    const payload = await response.json();
    importSnapshotPayload({ ...payload, url: payload.url || url });
    landingUrlInput.value = "";
    updateStatus("URL imported");
  } catch (error) {
    const message = error.message || "URL import failed";
    updateStatus(message, true);
    if (!state.hasStarted) {
      window.alert(message);
    }
  }
}

function importSnapshotPayload(payload) {
  const nextEntryPaths = {
    html: "snapshot/index.html",
    css: "snapshot/styles.css",
    js: "snapshot/script.js",
  };

  state.frame = { width: 1440, height: 2200 };
  state.nodes = [];
  state.entryPaths = nextEntryPaths;
  state.script = payload.js || "";
  state.importBaseUrl = payload.url || "";
  state.snapshotSelection = null;
  state.projectFiles = normalizeProjectFiles([
    {
      path: nextEntryPaths.html,
      content: payload.html || "",
      type: "html",
    },
    {
      path: nextEntryPaths.css,
      content: payload.css || "",
      type: "css",
    },
    {
      path: nextEntryPaths.js,
      content: payload.js || "",
      type: "js",
    },
  ]);
  state.activeFilePath = nextEntryPaths.html;
  state.workspaceMode = "visual";
  state.canvasMode = "snapshot";
  state.hasStarted = true;
  setSelection([]);
  syncFromState();
}

function extractAssetsFromHtml(htmlText) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlText, "text/html");
  sanitizeImportedDocument(doc);
  const styleContent = [...doc.querySelectorAll("style")]
    .map((node) => node.textContent.trim())
    .filter(Boolean)
    .join("\n\n");
  const scriptContent = [...doc.querySelectorAll("script:not([src])")]
    .map((node) => node.textContent.trim())
    .filter(Boolean)
    .join("\n\n");
  const cssPaths = [...doc.querySelectorAll('link[rel="stylesheet"][href]')]
    .map((node) => node.getAttribute("href")?.trim())
    .filter(Boolean);
  const jsPaths = [...doc.querySelectorAll("script[src]")]
    .map((node) => node.getAttribute("src")?.trim())
    .filter(Boolean);

  doc.querySelectorAll("style, script").forEach((node) => node.remove());
  doc.querySelectorAll('link[rel="stylesheet"]').forEach((node) => node.remove());

  const contentRoot = findImportedContentRoot(doc);
  const html = doc.querySelector(".canvas-root")
    ? doc.querySelector(".canvas-root").outerHTML
    : (contentRoot?.innerHTML.trim() || doc.body?.innerHTML.trim() || "");

  return {
    html,
    css: styleContent,
    js: scriptContent,
    cssPaths,
    jsPaths,
  };
}

async function buildStaticEditableImport(htmlText, cssText, sourcePath) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlText, "text/html");
  sanitizeImportedDocument(doc);
  const contentRoot = findImportedContentRoot(doc);
  const bodyMarkup = contentRoot?.innerHTML.trim() || doc.body?.innerHTML.trim() || "";
  const frame = await measureImportedLayout(bodyMarkup, cssText, sourcePath);
  return frame;
}

async function measureImportedLayout(bodyMarkup, cssText, sourcePath) {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("sandbox", "allow-same-origin");
  iframe.style.position = "fixed";
  iframe.style.left = "-10000px";
  iframe.style.top = "0";
  iframe.style.width = "1440px";
  iframe.style.height = "2400px";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
      }
${cssText}
    </style>
  </head>
  <body>
    <div id="import-root">${bodyMarkup}</div>
  </body>
</html>`;

  const result = await new Promise((resolve, reject) => {
    iframe.onload = async () => {
      try {
        await delay(120);
        const doc = iframe.contentDocument;
        const root = doc.getElementById("import-root");
        if (!root) {
          reject(new Error(`Could not build editable layout from ${basename(sourcePath)}`));
          return;
        }

        const contentRoot = findPrimaryRenderedContentRoot(root) || root;
        const rootRect = contentRoot.getBoundingClientRect();
        const frame = {
          width: Math.max(960, Math.ceil(contentRoot.scrollWidth || rootRect.width || 960)),
          height: Math.max(800, Math.ceil(contentRoot.scrollHeight || rootRect.height || 800)),
        };
        const nodes = [];
        collectRenderedBlocks(root, rootRect, nodes, 0);
        const refinedNodes = refineImportedNodes(nodes, frame);

        if (!refinedNodes.length) {
          reject(new Error(`No editable layout blocks found in ${basename(sourcePath)}`));
          return;
        }

        resolve({
          frame,
          nodes: refinedNodes.slice(0, 160),
        });
      } catch (error) {
        reject(error);
      }
    };

    iframe.srcdoc = html;
    document.body.append(iframe);
  });

  iframe.remove();
  return result;
}

function collectRenderedBlocks(element, rootRect, nodes, depth) {
  if (!element || depth > 12) return;
  const children = [...element.children].filter((child) => isRenderableImportElement(child));

  children.forEach((child) => {
    if (nodes.length >= 160) return;
    const rect = child.getBoundingClientRect();
    const style = child.ownerDocument.defaultView.getComputedStyle(child);
    const tag = child.tagName.toLowerCase();
    const text = normalizedInnerText(child);
    const meaningfulChildren = [...child.children].filter((node) => isRenderableImportElement(node));
    const semantic = ["h1", "h2", "h3", "h4", "h5", "h6", "p", "button", "input", "textarea", "img", "a", "label"].includes(tag);
    const sizeable = rect.width >= 40 && rect.height >= 18;
    const importantSize = rect.width >= 160 || rect.height >= 48 || ["button", "input", "textarea", "img"].includes(tag);
    const directText = getDirectText(child);
    const groupLike = ["section", "article", "div", "li"].includes(tag);
    const canCaptureGroup = groupLike
      && sizeable
      && meaningfulChildren.length <= 6
      && (directText.length > 0 || (text.length > 0 && text.length <= 220));

    if ((semantic || canCaptureGroup) && sizeable && importantSize && !isImportNoise(child)) {
      nodes.push(nodeFromRenderedElement(child, rect, rootRect, style, text));
      return;
    }

    collectRenderedBlocks(child, rootRect, nodes, depth + 1);
  });
}

function isRenderableImportElement(element) {
  if (!element || element.nodeType !== Node.ELEMENT_NODE) return false;
  if (isHiddenImportElement(element) || isImportNoise(element)) return false;
  const rect = element.getBoundingClientRect();
  const style = element.ownerDocument.defaultView.getComputedStyle(element);
  return rect.width > 0
    && rect.height > 0
    && style.display !== "none"
    && style.visibility !== "hidden"
    && style.opacity !== "0";
}

function nodeFromRenderedElement(element, rect, rootRect, style, text) {
  const tag = element.tagName.toLowerCase();
  const type = inferRenderedNodeType(tag, element, style);
  return {
    id: createId(),
    type,
    tag: type === "button" ? "button" : type === "input" ? "input" : type === "text" ? "p" : "div",
    text: type === "input" ? element.getAttribute("value") || "" : text,
    placeholder: element.getAttribute("placeholder") || "",
    x: Math.max(0, Math.round(rect.left - rootRect.left)),
    y: Math.max(0, Math.round(rect.top - rootRect.top)),
    width: Math.max(40, Math.round(rect.width)),
    height: Math.max(18, Math.round(rect.height)),
    background: isTransparent(style.backgroundColor) ? "transparent" : style.backgroundColor,
    color: style.color || "#111827",
    borderColor: isTransparent(style.borderTopColor) ? "transparent" : style.borderTopColor,
    borderWidth: Number.parseFloat(style.borderTopWidth) || 0,
    borderRadius: Number.parseFloat(style.borderTopLeftRadius) || 0,
    fontSize: Number.parseFloat(style.fontSize) || (type === "text" ? 18 : 13),
  };
}

function inferRenderedNodeType(tag, element, style) {
  if (tag === "input" || tag === "textarea") return "input";
  if (tag === "button") return "button";
  if (/^h[1-6]$/.test(tag) || tag === "p" || tag === "label") return "text";
  if (tag === "a") {
    return (style.backgroundColor && !isTransparent(style.backgroundColor)) || Number.parseFloat(style.borderTopWidth) > 0
      ? "button"
      : "text";
  }
  if (["section", "article", "div", "li"].includes(tag) && getDirectText(element)) return "box";
  return "box";
}

function normalizedInnerText(element) {
  const text = (element.innerText || element.textContent || "").replace(/\s+/g, " ").trim();
  return text.slice(0, 240);
}

function isTransparent(value) {
  if (!value) return true;
  const normalized = value.toLowerCase();
  return normalized === "transparent" || normalized === "rgba(0, 0, 0, 0)";
}

function delay(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function findPrimaryRenderedContentRoot(root) {
  const candidates = [root, ...root.querySelectorAll("main, section, article, div")];
  let best = null;
  let bestScore = -Infinity;

  candidates.forEach((element) => {
    if (!isRenderableImportElement(element)) return;
    const rect = element.getBoundingClientRect();
    const textLength = normalizedInnerText(element).length;
    const childCount = element.querySelectorAll("h1, h2, h3, p, button, a, img, li, article, section, div").length;
    const area = rect.width * rect.height;
    const leftPenalty = rect.left < 220 ? 240 : 0;
    const narrowPenalty = rect.width < 420 ? 300 : 0;
    const score = area + childCount * 120 + textLength * 4 - leftPenalty - narrowPenalty;

    if (score > bestScore) {
      bestScore = score;
      best = element;
    }
  });

  return best;
}

function refineImportedNodes(nodes, frame) {
  if (!nodes.length) return [];

  const buckets = new Map();
  const bucketSize = 180;
  nodes.forEach((node) => {
    const centerX = node.x + node.width / 2;
    const bucket = Math.floor(centerX / bucketSize);
    const area = node.width * node.height;
    buckets.set(bucket, (buckets.get(bucket) || 0) + area);
  });

  const rankedBuckets = [...buckets.entries()].sort((a, b) => b[1] - a[1]);
  const bestBucket = rankedBuckets[0]?.[0] ?? 0;
  const dominantCenter = bestBucket * bucketSize + bucketSize / 2;

  let filtered = nodes.filter((node) => {
    const centerX = node.x + node.width / 2;
    const nearDominant = Math.abs(centerX - dominantCenter) <= 260;
    const wideEnough = node.width >= 220;
    const spansCore = node.x <= dominantCenter && node.x + node.width >= dominantCenter;
    return nearDominant || wideEnough || spansCore;
  });

  if (!filtered.length) {
    filtered = nodes;
  }

  const minX = Math.min(...filtered.map((node) => node.x));
  const minY = Math.min(...filtered.map((node) => node.y));

  return filtered.map((node) => ({
    ...node,
    x: Math.max(0, node.x - minX),
    y: Math.max(0, node.y - minY),
  })).filter((node) => node.x < frame.width && node.y < frame.height);
}

function pickPrimaryHtmlFile(files) {
  const htmlFiles = files.filter((file) => file.name.endsWith(".html") || file.name.endsWith(".htm"));
  if (!htmlFiles.length) return null;

  const ranked = [...htmlFiles].sort((a, b) => scoreHtmlCandidate(b) - scoreHtmlCandidate(a));
  return ranked[0];
}

function scoreHtmlCandidate(file) {
  let score = 0;
  const path = file.path.toLowerCase();
  const name = basename(path).toLowerCase();
  const depth = path.split("/").length - 1;

  score -= depth * 20;

  if (depth === 0) score += 120;
  if (name === "index.html" || name === "index.htm") score += 20;
  if (path.includes("_files/")) score -= 120;
  if (name === "ns.html") score -= 150;
  if (name.includes("paperpal library")) score += 40;
  if (file.text.includes("__NEXT_DATA__")) score += 30;
  if (file.text.includes("saved from url")) score += 25;
  if (file.text.includes("<main")) score += 20;
  if (file.text.includes("No supported media found")) score -= 200;
  if (file.text.includes("Show hidden media")) score -= 200;

  return score;
}

function sanitizeImportedDocument(doc) {
  normalizeImportedMedia(doc);
  const selectors = [
    "grammarly-desktop-integration",
    "#twoseven-scripts",
    "#twoseven-ext-tab-media-iframe",
    "next-route-announcer",
    'link[href^="chrome-extension://"]',
    'script[src^="chrome-extension://"]',
    'iframe[src^="chrome-extension://"]',
    '[data-info="Scripts added by TwoSeven extension"]',
    '[id^="DndLiveRegion-"]',
    '[id^="DndDescribedBy-"]',
  ];

  doc.querySelectorAll(selectors.join(",")).forEach((node) => node.remove());
}

function normalizeImportedMedia(doc) {
  const sourceCandidates = [
    "src",
    "data-src",
    "data-lazy-src",
    "data-original",
    "data-url",
    "data-image",
    "data-fallback-src",
  ];
  const srcsetCandidates = [
    "srcset",
    "data-srcset",
    "data-lazy-srcset",
    "data-original-srcset",
  ];

  doc.querySelectorAll("img, source, video, audio, iframe").forEach((element) => {
    if (!element.getAttribute("src")) {
      const nextSrc = sourceCandidates
        .map((name) => element.getAttribute(name)?.trim())
        .find(Boolean);
      if (nextSrc) {
        element.setAttribute("src", nextSrc);
      }
    }

    if (!element.getAttribute("srcset")) {
      const nextSrcset = srcsetCandidates
        .map((name) => element.getAttribute(name)?.trim())
        .find(Boolean);
      if (nextSrcset) {
        element.setAttribute("srcset", nextSrcset);
      }
    }
  });

  doc.querySelectorAll("[data-bg], [data-background], [data-background-image]").forEach((element) => {
    const background = element.getAttribute("data-background-image")
      || element.getAttribute("data-background")
      || element.getAttribute("data-bg");
    if (!background) return;
    if (element.style.backgroundImage) return;
    element.style.backgroundImage = background.includes("url(") ? background : `url("${background}")`;
  });
}

function findImportedContentRoot(doc) {
  return doc.querySelector("main")
    || doc.querySelector("#__next")
    || doc.body;
}

function createGeneratedProjectFiles(htmlPath, cssPath, jsPath, scriptContent) {
  const generated = generateInitialGeneratedCode();
  return [
    { path: htmlPath, content: generated.htmlDocument, type: "html" },
    { path: cssPath, content: generated.css, type: "css" },
    { path: jsPath, content: scriptContent, type: "js" },
  ];
}

function generateInitialGeneratedCode() {
  const generated = generateCodeFromModel(initialNodes, { width: 1920, height: 1080 });

  return {
    htmlDocument: wrapHtmlDocument(generated.html, "styles.css", "script.js"),
    css: generated.css,
  };
}

function wrapHtmlDocument(bodyMarkup, cssPath, jsPath) {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Exported HTML Builder Project</title>
    <link rel="stylesheet" href="./${cssPath}" />
  </head>
  <body>
${bodyMarkup}
    <script src="./${jsPath}"></script>
  </body>
</html>`;
}

function syncProjectFilesFromState() {
  if (state.canvasMode === "snapshot") {
    return;
  }
  const generated = generateCode();
  upsertProjectFile(state.entryPaths.html, wrapHtmlDocument(generated.html, state.entryPaths.css, state.entryPaths.js), "html");
  upsertProjectFile(state.entryPaths.css, generated.css, "css");
  upsertProjectFile(state.entryPaths.js, state.script, "js");
}

function upsertProjectFile(path, content, type) {
  const existing = state.projectFiles.find((file) => file.path === path);
  if (existing) {
    existing.content = content;
    existing.type = type;
  } else {
    state.projectFiles.push({ path, content, type });
  }
  state.projectFiles = normalizeProjectFiles(state.projectFiles);
}

function normalizeProjectFiles(files) {
  return [...files]
    .filter((file) => file.path)
    .map((file) => ({ ...file, type: file.type || inferFileType(file.path) }))
    .sort((a, b) => a.path.localeCompare(b.path));
}

function renderProjectFiles() {
  renderFileTree();
  renderActiveFileEditor();
}

function renderFileTree() {
  const items = buildTreeItems(state.projectFiles.map((file) => file.path));
  fileTree.replaceChildren(...items.map((item) => {
    const button = document.createElement("button");
    button.className = `file-tree-item${item.kind === "folder" ? " is-folder" : ""}${state.activeFilePath === item.path ? " is-active" : ""}`;
    button.style.paddingLeft = `${12 + item.depth * 16}px`;
    button.type = "button";
    button.disabled = item.kind === "folder";
    button.innerHTML = `<span class="file-tree-item-main"><span class="material-symbols-outlined">${item.kind === "folder" ? "folder" : iconForFileType(inferFileType(item.path))}</span><span class="file-tree-item-label">${item.label}</span></span>`;
    if (item.kind === "file") {
      button.addEventListener("click", () => openFile(item.path));
      const actions = document.createElement("span");
      actions.className = "file-tree-actions";
      actions.innerHTML = `
        <button class="file-action" type="button" title="Rename file" aria-label="Rename file">
          <span class="material-symbols-outlined">edit</span>
        </button>
        <button class="file-action" type="button" title="Delete file" aria-label="Delete file">
          <span class="material-symbols-outlined">delete</span>
        </button>
      `;

      const [renameButton, deleteButton] = actions.querySelectorAll("button");
      renameButton.addEventListener("click", (event) => {
        event.stopPropagation();
        onRenameFile(item.path);
      });
      deleteButton.addEventListener("click", (event) => {
        event.stopPropagation();
        onDeleteFile(item.path);
      });

      button.append(actions);
    }
    return button;
  }));
  projectSummary.textContent = `${state.projectFiles.length} files`;
}

function renderActiveFileEditor() {
  const file = state.projectFiles.find((item) => item.path === state.activeFilePath) ?? state.projectFiles[0];
  if (!file) return;
  if (state.activeFilePath !== file.path) {
    state.activeFilePath = file.path;
  }
  activeFilePathLabel.textContent = file.path;
  activeFileTypeLabel.textContent = file.type.toUpperCase();
  if (document.activeElement !== fileEditor) {
    fileEditor.value = file.content;
  }

  if (state.canvasMode === "snapshot" && file.path === state.entryPaths.html && state.snapshotSelection?.path) {
    highlightSnapshotSelectionInCode(false);
  }
}

function openFile(path) {
  state.activeFilePath = path;
  renderProjectFiles();
}

function onFileEditorInput() {
  const file = state.projectFiles.find((item) => item.path === state.activeFilePath);
  if (!file) return;
  file.content = fileEditor.value;
  if (state.canvasMode === "snapshot") {
    if (file.path === state.entryPaths.js) {
      state.script = file.content;
    }
    queueCodeSync(file.type);
    return;
  }
  if (file.path === state.entryPaths.js) {
    state.script = file.content;
    updateStatus("JS updated");
    return;
  }
  if (file.path === state.entryPaths.html) {
    queueCodeSync("html");
    return;
  }
  if (file.path === state.entryPaths.css) {
    queueCodeSync("css");
    return;
  }
  updateStatus(`${basename(file.path)} updated`);
}

function getFileContent(path) {
  return getProjectFileContent(state.projectFiles, path);
}

function getProjectFileContent(files, path) {
  return files.find((file) => file.path === path)?.content || "";
}

function pickEntryPaths(files, preferredHtmlPath = null, assetRefs = { cssPaths: [], jsPaths: [] }) {
  const html = preferredHtmlPath && files.some((file) => file.path === preferredHtmlPath)
    ? preferredHtmlPath
    : files.find((file) => file.type === "html")?.path || "index.html";
  const css = assetRefs.cssPaths.find((path) => files.some((file) => file.path === path))
    || files.find((file) => file.type === "css")?.path
    || "styles.css";
  const js = assetRefs.jsPaths.find((path) => files.some((file) => file.path === path))
    || files.find((file) => file.type === "js")?.path
    || "script.js";
  return { html, css, js };
}

function inferFileType(path) {
  if (/\.html?$/i.test(path)) return "html";
  if (/\.css$/i.test(path)) return "css";
  if (/\.js$/i.test(path)) return "js";
  return "text";
}

function iconForFileType(type) {
  if (type === "html") return "html";
  if (type === "css") return "css";
  if (type === "js") return "javascript";
  return "description";
}

function basename(path) {
  return path.split("/").at(-1) || path;
}

function dirname(path) {
  const parts = path.split("/");
  parts.pop();
  return parts.join("/");
}

function resolveImportPath(baseFilePath, relativePath) {
  if (!relativePath) return relativePath;
  if (/^(https?:)?\/\//i.test(relativePath) || relativePath.startsWith("/")) {
    return relativePath.replace(/^\/+/, "");
  }

  const baseDir = dirname(baseFilePath);
  const segments = [...(baseDir ? baseDir.split("/") : []), ...relativePath.split("/")];
  const resolved = [];

  segments.forEach((segment) => {
    if (!segment || segment === ".") return;
    if (segment === "..") {
      resolved.pop();
      return;
    }
    resolved.push(segment);
  });

  return resolved.join("/");
}

function uniquePaths(paths) {
  return [...new Set(paths.filter(Boolean))];
}

function buildTreeItems(paths) {
  const folders = new Set();
  paths.forEach((path) => {
    const parts = path.split("/");
    for (let index = 1; index < parts.length; index += 1) {
      folders.add(parts.slice(0, index).join("/"));
    }
  });

  const items = [];
  [...folders].sort().forEach((folder) => {
    items.push({
      kind: "folder",
      path: folder,
      label: basename(folder),
      depth: folder.split("/").length - 1,
    });
  });
  [...paths].sort().forEach((path) => {
    items.push({
      kind: "file",
      path,
      label: basename(path),
      depth: path.split("/").length - 1,
    });
  });
  return items.sort((a, b) => a.path.localeCompare(b.path));
}

function extractedNeedsVirtualFiles(projectFiles, importedCss, importedJs) {
  return !projectFiles.some((file) => file.type === "css") && !projectFiles.some((file) => file.type === "js")
    && Boolean(importedCss || importedJs);
}

function getMimeType(type) {
  if (type === "html") return "text/html";
  if (type === "css") return "text/css";
  if (type === "js") return "text/javascript";
  return "text/plain";
}

function onCreateFile() {
  const requestedPath = window.prompt("New file path", "components/new-file.css");
  if (!requestedPath) return;

  const path = requestedPath.trim().replace(/^\/+/, "");
  if (!path) return;

  if (state.projectFiles.some((file) => file.path === path)) {
    updateStatus("File already exists", true);
    return;
  }

  const type = inferFileType(path);
  const content = defaultContentForType(type, path);
  state.projectFiles.push({ path, type, content });
  state.projectFiles = normalizeProjectFiles(state.projectFiles);
  state.activeFilePath = path;
  renderProjectFiles();
  updateStatus(`Created ${basename(path)}`);
}

function onRenameFile(path) {
  const file = state.projectFiles.find((item) => item.path === path);
  if (!file) return;

  const nextPathRaw = window.prompt("Rename file", path);
  if (!nextPathRaw) return;
  const nextPath = nextPathRaw.trim().replace(/^\/+/, "");
  if (!nextPath || nextPath === path) return;

  if (state.projectFiles.some((item) => item.path === nextPath)) {
    updateStatus("File already exists", true);
    return;
  }

  file.path = nextPath;
  file.type = inferFileType(nextPath);

  if (state.activeFilePath === path) {
    state.activeFilePath = nextPath;
  }
  if (state.entryPaths.html === path) state.entryPaths.html = nextPath;
  if (state.entryPaths.css === path) state.entryPaths.css = nextPath;
  if (state.entryPaths.js === path) state.entryPaths.js = nextPath;

  state.projectFiles = normalizeProjectFiles(state.projectFiles);
  renderProjectFiles();
  updateStatus(`Renamed to ${basename(nextPath)}`);
}

function onDeleteFile(path) {
  const file = state.projectFiles.find((item) => item.path === path);
  if (!file) return;

  const isProtectedEntry = Object.values(state.entryPaths).includes(path);
  if (isProtectedEntry) {
    updateStatus("Cannot delete active entry file", true);
    return;
  }

  state.projectFiles = state.projectFiles.filter((item) => item.path !== path);
  if (state.activeFilePath === path) {
    state.activeFilePath = state.projectFiles[0]?.path || "";
  }
  renderProjectFiles();
  updateStatus(`Deleted ${basename(path)}`);
}

function buildSnapshotDocument(html, css, js, options = {}) {
  const { includeEditorBridge = false, includeBaseHref = Boolean(state.importBaseUrl) } = options;
  const parser = new DOMParser();
  const doc = parser.parseFromString(html || "<!DOCTYPE html><html><head></head><body></body></html>", "text/html");

  sanitizeImportedDocument(doc);
  doc.querySelectorAll('link[rel="stylesheet"]').forEach((node) => node.remove());
  doc.querySelectorAll("script").forEach((node) => node.remove());

  const head = doc.head || doc.documentElement.insertBefore(doc.createElement("head"), doc.body || null);
  const body = doc.body || doc.documentElement.appendChild(doc.createElement("body"));

  if (includeBaseHref && state.importBaseUrl) {
    const base = doc.createElement("base");
    base.setAttribute("href", state.importBaseUrl);
    base.setAttribute("target", "_blank");
    head.prepend(base);
  }

  const styleNode = doc.createElement("style");
  styleNode.textContent = includeEditorBridge
    ? `${css || ""}

[data-html-builder-selected="true"] {
  outline: 2px solid #2563eb !important;
  outline-offset: 1px !important;
}
`
    : (css || "");
  head.append(styleNode);

  if (includeEditorBridge) {
    const bridgeScript = doc.createElement("script");
    bridgeScript.textContent = `
    (() => {
      const selectedPath = ${JSON.stringify(state.snapshotSelection?.path ?? null)};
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

      const postSelection = (element) => {
        const style = window.getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        document.querySelectorAll('[data-html-builder-selected="true"]').forEach((node) => {
          node.removeAttribute("data-html-builder-selected");
        });
        element.setAttribute("data-html-builder-selected", "true");
        window.parent.postMessage({
          type: "snapshot-select",
          path: pathFor(element),
          tag: element.tagName.toLowerCase(),
          text: element.tagName.toLowerCase() === "input" || element.tagName.toLowerCase() === "textarea"
            ? (element.value || element.getAttribute("value") || "")
            : (element.innerText || element.textContent || "").trim(),
          placeholder: element.getAttribute("placeholder") || "",
          x: Math.round(rect.left + window.scrollX),
          y: Math.round(rect.top + window.scrollY),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          background: style.backgroundColor,
          color: style.color,
          borderColor: style.borderTopColor,
          borderWidth: Number.parseFloat(style.borderTopWidth) || 0,
          borderRadius: Number.parseFloat(style.borderTopLeftRadius) || 0,
          fontSize: Number.parseFloat(style.fontSize) || 0
        }, "*");
      };

      const initialSelection = getElementByPath(selectedPath);
      if (initialSelection) {
        document.querySelectorAll('[data-html-builder-selected="true"]').forEach((node) => {
          node.removeAttribute("data-html-builder-selected");
        });
        initialSelection.setAttribute("data-html-builder-selected", "true");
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
    body.append(bridgeScript);
  }

  if (js?.trim()) {
    const scriptNode = doc.createElement("script");
    scriptNode.textContent = js;
    body.append(scriptNode);
  }

  return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
}

function getSnapshotElementByPath(doc, path) {
  if (!Array.isArray(path)) return null;
  let current = doc.body;
  for (const index of path) {
    current = current?.children?.[index] ?? null;
    if (!current) return null;
  }
  return current;
}

function getSnapshotSelectionFromDoc(doc, path) {
  const element = getSnapshotElementByPath(doc, path);
  if (!element) return null;
  const style = extractInlineStyleMap(element.getAttribute("style") || "");
  const tag = element.tagName.toLowerCase();
  const text = ["input", "textarea"].includes(tag)
    ? element.getAttribute("value") || ""
    : (element.textContent || "").trim();
  return {
    path,
    tag,
    text,
    placeholder: element.getAttribute("placeholder") || "",
    x: null,
    y: null,
    width: null,
    height: null,
    background: style.background || style["background-color"] || "#ffffff",
    color: style.color || "#111827",
    borderColor: style["border-color"] || "#000000",
    borderWidth: parsePixel(style["border-width"], 0),
    borderRadius: parsePixel(style["border-radius"], 0),
    fontSize: parsePixel(style["font-size"], 16),
  };
}

function onFileEditorSelectionChange() {
  if (state.canvasMode !== "snapshot" || state.activeFilePath !== state.entryPaths.html) {
    return;
  }

  const cursor = fileEditor.selectionStart ?? 0;
  const path = findSnapshotPathAtCursor(fileEditor.value, cursor);
  if (!path) return;

  const parser = new DOMParser();
  const doc = parser.parseFromString(fileEditor.value, "text/html");
  const selection = getSnapshotSelectionFromDoc(doc, path);
  if (!selection) return;

  if (JSON.stringify(state.snapshotSelection?.path) === JSON.stringify(path)) {
    return;
  }

  state.snapshotSelection = selection;
  renderStage();
  renderInspector();
  selectionLabel.textContent = `Selected • <${selection.tag}>`;
}

function highlightSnapshotSelectionInCode(focusEditor = false) {
  if (state.canvasMode !== "snapshot" || state.activeFilePath !== state.entryPaths.html || !state.snapshotSelection?.path) {
    return;
  }

  const range = findSnapshotRangeByPath(fileEditor.value, state.snapshotSelection.path);
  if (!range) return;

  if (focusEditor) {
    fileEditor.focus({ preventScroll: false });
  }
  fileEditor.setSelectionRange(range.start, range.end);
}

function findSnapshotRangeByPath(html, targetPath) {
  return parseHtmlElementRanges(html).find((range) => pathsEqual(range.path, targetPath)) || null;
}

function findSnapshotPathAtCursor(html, cursor) {
  const ranges = parseHtmlElementRanges(html);
  const containing = ranges
    .filter((range) => range.start <= cursor && cursor <= range.end)
    .sort((a, b) => (a.end - a.start) - (b.end - b.start));
  return containing[0]?.path || null;
}

function parseHtmlElementRanges(html) {
  const ranges = [];
  const tokenRegex = /<\/?([a-zA-Z][\w:-]*)\b[^>]*>/g;
  const voidTags = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
  const stack = [];
  let inBody = false;
  let match;

  while ((match = tokenRegex.exec(html))) {
    const token = match[0];
    const tag = match[1].toLowerCase();
    const isClosing = token.startsWith("</");
    const isSelfClosing = token.endsWith("/>") || voidTags.has(tag);

    if (!inBody) {
      if (!isClosing && tag === "body") {
        inBody = true;
        stack.push({ tag: "body", path: [], start: match.index, childCount: 0 });
      }
      continue;
    }

    if (isClosing && tag === "body") {
      inBody = false;
      stack.length = 0;
      continue;
    }

    if (isClosing) {
      for (let index = stack.length - 1; index >= 0; index -= 1) {
        if (stack[index].tag === tag) {
          const entry = stack.splice(index, 1)[0];
          if (entry.tag !== "body") {
            ranges.push({ path: entry.path, start: entry.start, end: tokenRegex.lastIndex, tag: entry.tag });
          }
          break;
        }
      }
      continue;
    }

    const parent = stack.at(-1);
    if (!parent) continue;
    const path = [...parent.path, parent.childCount];
    parent.childCount += 1;

    if (isSelfClosing) {
      ranges.push({ path, start: match.index, end: tokenRegex.lastIndex, tag });
      continue;
    }

    stack.push({ tag, path, start: match.index, childCount: 0 });
  }

  return ranges;
}

function pathsEqual(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function setSnapshotInlineStyle(element, property, value) {
  element.style.setProperty(property, value);
}

function inferSnapshotSelectionType(selection) {
  if (!selection) return "box";
  if (selection.tag === "button") return "button";
  if (selection.tag === "input" || selection.tag === "textarea") return "input";
  if (["p", "span", "label", "a", "h1", "h2", "h3", "h4", "h5", "h6"].includes(selection.tag)) {
    return "text";
  }
  return "box";
}

function defaultContentForType(type, path) {
  if (type === "html") {
    return wrapHtmlDocument("  <div></div>", "styles.css", "script.js");
  }
  if (type === "css") {
    return `/* ${basename(path)} */\n`;
  }
  if (type === "js") {
    return `// ${basename(path)}\n`;
  }
  return "";
}

function setWorkspaceMode(mode) {
  state.workspaceMode = mode;
  renderWorkspaceMode();
}

function renderWorkspaceMode() {
  appShell.classList.toggle("is-code-first", state.workspaceMode === "code");
  visualModeBtn.classList.toggle("is-active", state.workspaceMode === "visual");
  codeModeBtn.classList.toggle("is-active", state.workspaceMode === "code");
}

function onStageDragEnter(event) {
  event.preventDefault();
  stage.classList.add("is-drop-target");
}

function onStageDragOver(event) {
  event.preventDefault();
  stage.classList.add("is-drop-target");
}

function onStageDragLeave(event) {
  if (event.target === stage) {
    stage.classList.remove("is-drop-target");
  }
}

async function onStageDrop(event) {
  event.preventDefault();
  stage.classList.remove("is-drop-target");

  const items = [...(event.dataTransfer?.items ?? [])];
  let files = [];

  if (items.some((item) => typeof item.webkitGetAsEntry === "function")) {
    files = await readDroppedItems(items);
  } else {
    files = [...(event.dataTransfer?.files ?? [])];
  }

  await importFileList(files);
}

async function readDroppedItems(items) {
  const files = [];

  for (const item of items) {
    const entry = item.webkitGetAsEntry?.();
    if (!entry) continue;
    const entryFiles = await readEntry(entry);
    files.push(...entryFiles);
  }

  return files;
}

async function readEntry(entry) {
  if (entry.isFile) {
    return [await fileFromEntry(entry)];
  }

  if (entry.isDirectory) {
    const reader = entry.createReader();
    const entries = await new Promise((resolve, reject) => {
      const allEntries = [];
      function readBatch() {
        reader.readEntries((batch) => {
          if (!batch.length) {
            resolve(allEntries);
            return;
          }
          allEntries.push(...batch);
          readBatch();
        }, reject);
      }
      readBatch();
    });

    const nested = await Promise.all(entries.map((child) => readEntry(child)));
    return nested.flat();
  }

  return [];
}

function fileFromEntry(entry) {
  return new Promise((resolve, reject) => {
    entry.file(resolve, reject);
  });
}

function parseCssBlocks(css) {
  const blocks = {};
  const regex = /([.#]?[a-zA-Z0-9_-]+)\s*\{([^}]+)\}/g;
  let match;

  while ((match = regex.exec(css))) {
    const selector = match[1];

    const body = match[2];
    const declarations = extractInlineStyleMap(body);

    blocks[selector] = declarations;
  }

  return blocks;
}

function inferType(tag, element) {
  if (tag === "input") return "input";
  if (tag === "button") return "button";
  if (tag === "p" || tag === "span" || tag === "h1" || tag === "h2" || tag === "h3") return "text";
  return "box";
}

function findNodeIdFromClass(className) {
  return className.split(/\s+/).find((token) => token.startsWith("node-")) || null;
}

function getImportableElements(body) {
  if (!body) return [];
  const root = findImportedContentRoot(body.ownerDocument);
  const collected = [];
  collectImportableElements(root || body, collected, 0);
  return collected.slice(0, 120);
}

function getElementStyleMap(element, cssMap) {
  const merged = {};
  const selectors = [];
  const dataNodeId = element.getAttribute("data-node-id");

  if (dataNodeId) {
    selectors.push(dataNodeId, `.${dataNodeId}`);
  }

  if (element.id) {
    selectors.push(`#${element.id}`, element.id);
  }

  element.classList.forEach((className) => {
    selectors.push(`.${className}`, className);
  });

  selectors.forEach((selector) => {
    Object.assign(merged, cssMap[selector] ?? {});
  });

  Object.assign(merged, extractInlineStyleMap(element.getAttribute("style") || ""));
  return merged;
}

function isHiddenImportElement(element) {
  const style = (element.getAttribute("style") || "").toLowerCase();
  const className = element.className?.toString().toLowerCase() || "";
  const ariaHidden = element.getAttribute("aria-hidden") === "true";
  return ariaHidden
    || style.includes("display:none")
    || style.includes("visibility:hidden")
    || className.includes("hidden")
    || className.includes("sr-only")
    || className.includes("visually-hidden");
}

function isImportNoise(element) {
  const text = element.textContent.trim().replace(/\s+/g, " ");
  if (!text && element.tagName.toLowerCase() !== "img") return false;

  const noisePatterns = [
    "show hidden media",
    "no supported media found",
    "to pick up a draggable item",
    "while dragging, use the arrow keys",
    "press space again to drop",
    "/library",
  ];

  return noisePatterns.some((pattern) => text.toLowerCase().includes(pattern));
}

function collectImportableElements(element, collected, depth) {
  if (!element || depth > 14) return;
  if (element.nodeType !== Node.ELEMENT_NODE) return;
  if (element.closest(".canvas-root")) return;
  if (element.closest("script, style, noscript, template")) return;
  if (isHiddenImportElement(element) || isImportNoise(element)) return;

  const tag = element.tagName.toLowerCase();
  const semanticTag = ["h1", "h2", "h3", "h4", "h5", "h6", "p", "button", "input", "textarea", "img", "a", "label"].includes(tag);
  const directText = getDirectText(element);
  const descendantCandidates = [...element.children].filter((child) => isCandidateLike(child));

  if (semanticTag) {
    collected.push(element);
    return;
  }

  if (["section", "article", "li", "div"].includes(tag)) {
    const textLength = element.textContent.trim().replace(/\s+/g, " ").length;
    const canTreatAsBlock = (
      (directText.length > 0 && directText.length <= 240)
      || (descendantCandidates.length >= 2 && descendantCandidates.length <= 8 && textLength <= 400)
    );

    if (canTreatAsBlock) {
      collected.push(element);
      return;
    }
  }

  [...element.children].forEach((child) => {
    collectImportableElements(child, collected, depth + 1);
  });
}

function isCandidateLike(element) {
  if (!element || element.nodeType !== Node.ELEMENT_NODE) return false;
  if (isHiddenImportElement(element) || isImportNoise(element)) return false;
  const tag = element.tagName.toLowerCase();
  return ["h1", "h2", "h3", "h4", "h5", "h6", "p", "button", "input", "textarea", "img", "a", "label", "section", "article", "li", "div"].includes(tag);
}

function getDirectText(element) {
  return [...element.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent.trim())
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractInlineStyleMap(styleText) {
  const declarations = {};

  styleText
    .split(";")
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line) => {
      const [property, ...rest] = line.split(":");
      if (!property || !rest.length) return;
      declarations[property.trim()] = rest.join(":").trim();
    });

  return declarations;
}

function parsePixel(value, fallback) {
  if (!value) return fallback;
  const result = Number.parseFloat(value);
  return Number.isFinite(result) ? result : fallback;
}

function parseBorderWidth(border) {
  if (!border) return 0;
  const match = border.match(/(\d+(?:\.\d+)?)px/);
  return match ? Number.parseFloat(match[1]) : 0;
}

function parseBorderColor(border) {
  if (!border) return null;
  const parts = border.trim().split(/\s+/);
  return parts.at(-1) || null;
}

function onInspectorInput(event) {
  const node = getSelectedNode();
  const target = event.currentTarget;

  if (state.canvasMode === "snapshot") {
    if (!state.snapshotSelection && (target === frameWidthInput || target === frameHeightInput)) {
      if (target === frameWidthInput) {
        state.frame.width = Math.max(320, Number(frameWidthInput.value) || 320);
      } else {
        state.frame.height = Math.max(320, Number(frameHeightInput.value) || 320);
      }
      syncFromState();
      return;
    }

    if (!state.snapshotSelection) return;

    applySnapshotInspectorChange(target);
    return;
  }

  if (!node && (target === frameWidthInput || target === frameHeightInput)) {
    if (target === frameWidthInput) {
      state.frame.width = Math.max(320, Number(frameWidthInput.value) || 320);
    } else {
      state.frame.height = Math.max(320, Number(frameHeightInput.value) || 320);
    }
    syncFromState();
    return;
  }

  if (!node || state.selectedIds.length > 1) return;

  if (target === propType) {
    const nextType = propType.value;
    const config = elementTypes[nextType];
    node.type = nextType;
    node.tag = config.tag;
    if (nextType === "button") {
      node.background = "#ffffff";
      node.color = "#111827";
      node.borderColor = "#d1d5db";
      node.borderWidth = 1;
      node.borderRadius = 8;
    }
    if (nextType === "box") {
      node.background = "#ffffff";
      node.borderColor = "#d1d5db";
      node.borderWidth = 1;
      node.borderRadius = 12;
    }
    if (nextType === "text") {
      node.background = "transparent";
      node.borderColor = "transparent";
      node.borderWidth = 0;
      node.borderRadius = 0;
    }
    if (nextType === "input" && !node.placeholder) {
      node.placeholder = config.placeholder;
      node.text = "";
    }
  } else if (target === propText) {
    node.text = propText.value;
  } else if (target === propPlaceholder) {
    node.placeholder = propPlaceholder.value;
  } else if (target === propX) {
    node.x = Number(propX.value) || 0;
  } else if (target === propY) {
    node.y = Number(propY.value) || 0;
  } else if (target === propWidth) {
    node.width = Math.max(20, Number(propWidth.value) || 20);
  } else if (target === propHeight) {
    node.height = Math.max(20, Number(propHeight.value) || 20);
  } else if (target === propBackground || target === propBackgroundHex) {
    const nextColor = getInspectorColorValue(propBackground, propBackgroundHex, node.background);
    node.background = nextColor;
  } else if (target === propColor || target === propColorHex) {
    const nextColor = getInspectorColorValue(propColor, propColorHex, node.color);
    node.color = nextColor;
  } else if (target === propBorderColor || target === propBorderColorHex) {
    const nextColor = getInspectorColorValue(propBorderColor, propBorderColorHex, node.borderColor);
    node.borderColor = nextColor;
  } else if (target === propRadius) {
    node.borderRadius = Math.max(0, Number(propRadius.value) || 0);
  } else if (target === propBorderWidth) {
    node.borderWidth = Math.max(0, Number(propBorderWidth.value) || 0);
  } else if (target === propFontSize) {
    node.fontSize = Math.max(8, Number(propFontSize.value) || 8);
  }

  syncFromState();
}

function applySnapshotInspectorChange(target) {
  const html = getFileContent(state.entryPaths.html);
  if (!html) return;

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const element = getSnapshotElementByPath(doc, state.snapshotSelection.path);
  if (!element) {
    updateStatus("Selected imported element no longer exists", true);
    state.snapshotSelection = null;
    renderInspector();
    return;
  }

  if (target === propText) {
    if (["input", "textarea"].includes(element.tagName.toLowerCase())) {
      element.setAttribute("value", propText.value);
    } else {
      element.textContent = propText.value;
    }
  } else if (target === propPlaceholder) {
    element.setAttribute("placeholder", propPlaceholder.value);
  } else if (target === propBackground || target === propBackgroundHex) {
    setSnapshotInlineStyle(element, "background", getInspectorColorValue(propBackground, propBackgroundHex, state.snapshotSelection.background));
  } else if (target === propColor || target === propColorHex) {
    setSnapshotInlineStyle(element, "color", getInspectorColorValue(propColor, propColorHex, state.snapshotSelection.color));
  } else if (target === propBorderColor || target === propBorderColorHex) {
    setSnapshotInlineStyle(element, "border-color", getInspectorColorValue(propBorderColor, propBorderColorHex, state.snapshotSelection.borderColor));
  } else if (target === propRadius) {
    setSnapshotInlineStyle(element, "border-radius", `${Math.max(0, Number(propRadius.value) || 0)}px`);
  } else if (target === propBorderWidth) {
    const width = Math.max(0, Number(propBorderWidth.value) || 0);
    setSnapshotInlineStyle(element, "border-width", `${width}px`);
    if (!element.style.borderStyle) {
      setSnapshotInlineStyle(element, "border-style", width > 0 ? "solid" : "none");
    }
  } else if (target === propFontSize) {
    setSnapshotInlineStyle(element, "font-size", `${Math.max(8, Number(propFontSize.value) || 8)}px`);
  } else {
    return;
  }

  const nextHtml = `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
  upsertProjectFile(state.entryPaths.html, nextHtml, "html");
  state.activeFilePath = state.entryPaths.html;
  const nextSelection = getSnapshotSelectionFromDoc(doc, state.snapshotSelection.path);
  if (nextSelection) {
    state.snapshotSelection = nextSelection;
  }
  renderProjectFiles();
  queueCodeSync("html");
}

function onStageMouseDown(event) {
  if (state.canvasMode === "snapshot") {
    return;
  }
  const resizeHandle = event.target.closest("[data-resize-id]");
  const rootRect = stage.querySelector(".canvas-root")?.getBoundingClientRect();

  if (resizeHandle) {
    const node = state.nodes.find((item) => item.id === resizeHandle.dataset.resizeId);
    if (!node) return;
    setSelection([node.id], node.id);
    resizeState = {
      nodeId: node.id,
      startX: event.clientX,
      startY: event.clientY,
      width: node.width,
      height: node.height,
    };
    renderStage();
    renderInspector();
    return;
  }

  const canvasNode = event.target.closest("[data-node-id]");

  if (!canvasNode) {
    if (!rootRect) return;
    const stageX = event.clientX - rootRect.left;
    const stageY = event.clientY - rootRect.top;
    marqueeState = {
      startX: stageX,
      startY: stageY,
      currentX: stageX,
      currentY: stageY,
      baseSelection: event.shiftKey ? [...state.selectedIds] : [],
      additive: event.shiftKey,
    };
    if (!event.shiftKey) {
      setSelection([]);
      renderStage();
      renderInspector();
    }
    return;
  }

  const node = state.nodes.find((item) => item.id === canvasNode.dataset.nodeId);
  if (!node) return;
  const shiftToggle = event.shiftKey;
  if (shiftToggle) {
    if (isSelected(node.id)) {
      setSelection(state.selectedIds.filter((id) => id !== node.id));
    } else {
      setSelection([...state.selectedIds, node.id], node.id);
    }
  } else if (!isSelected(node.id) || state.selectedIds.length > 1) {
    setSelection([node.id], node.id);
  }

  const selectedNodes = getSelectedNodes();
  dragState = {
    startX: event.clientX,
    startY: event.clientY,
    nodes: selectedNodes.map((item) => ({ id: item.id, x: item.x, y: item.y })),
  };

  renderStage();
  renderInspector();
}

function onPointerMove(event) {
  if (dragState) {
    const dx = event.clientX - dragState.startX;
    const dy = event.clientY - dragState.startY;
    dragState.nodes.forEach((startNode) => {
      const node = state.nodes.find((item) => item.id === startNode.id);
      if (!node) return;
      node.x = clamp(startNode.x + dx, 0, state.frame.width - node.width);
      node.y = clamp(startNode.y + dy, 0, state.frame.height - node.height);
    });
    renderStage();
    renderInspector();
    syncCodeEditors();
  }

  if (resizeState) {
    const node = state.nodes.find((item) => item.id === resizeState.nodeId);
    if (!node) return;

    node.width = clamp(resizeState.width + (event.clientX - resizeState.startX), 20, state.frame.width - node.x);
    node.height = clamp(resizeState.height + (event.clientY - resizeState.startY), 20, state.frame.height - node.y);
    renderStage();
    renderInspector();
    syncCodeEditors();
  }

  if (marqueeState) {
    const root = stage.querySelector(".canvas-root");
    if (!root) return;
    const rect = root.getBoundingClientRect();
    marqueeState.currentX = clamp(event.clientX - rect.left, 0, state.frame.width);
    marqueeState.currentY = clamp(event.clientY - rect.top, 0, state.frame.height);
    const ids = getIntersectingNodeIds(marqueeState);
    const nextIds = marqueeState.additive
      ? [...new Set([...marqueeState.baseSelection, ...ids])]
      : ids;
    setSelection(nextIds);
    renderStage();
    renderMarquee();
    renderInspector();
  }
}

function stopInteractions() {
  if (!dragState && !resizeState && !marqueeState) return;
  dragState = null;
  resizeState = null;
  marqueeState = null;
  renderStage();
  renderInspector();
  updateStatus("Synced");
}

function renderMarquee() {
  if (!marqueeState) return;
  const root = stage.querySelector(".canvas-root");
  if (!root) return;

  const left = Math.min(marqueeState.startX, marqueeState.currentX);
  const top = Math.min(marqueeState.startY, marqueeState.currentY);
  const width = Math.abs(marqueeState.currentX - marqueeState.startX);
  const height = Math.abs(marqueeState.currentY - marqueeState.startY);

  const box = document.createElement("div");
  box.className = "selection-marquee";
  box.style.left = `${left}px`;
  box.style.top = `${top}px`;
  box.style.width = `${width}px`;
  box.style.height = `${height}px`;
  root.append(box);
}

function getIntersectingNodeIds(selection) {
  const left = Math.min(selection.startX, selection.currentX);
  const right = Math.max(selection.startX, selection.currentX);
  const top = Math.min(selection.startY, selection.currentY);
  const bottom = Math.max(selection.startY, selection.currentY);

  return state.nodes
    .filter((node) => (
      node.x < right
      && node.x + node.width > left
      && node.y < bottom
      && node.y + node.height > top
    ))
    .map((node) => node.id);
}

function onWindowKeyDown(event) {
  if (isEditableTarget(event.target)) {
    return;
  }

  if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
    event.preventDefault();
    openPreviewTab();
    return;
  }

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "e") {
    event.preventDefault();
    exportProject();
    return;
  }

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "d") {
    event.preventDefault();
    duplicateBtn.click();
    return;
  }

  if (event.key === "Delete" || event.key === "Backspace") {
    if (!state.selectedIds.length) return;
    event.preventDefault();
    deleteBtn.click();
    return;
  }

  const key = event.key.toLowerCase();
  if (key === "r") {
    event.preventDefault();
    addNode("box");
    return;
  }
  if (key === "t") {
    event.preventDefault();
    addNode("text");
    return;
  }
  if (key === "b") {
    event.preventDefault();
    addNode("button");
    return;
  }
  if (key === "i") {
    event.preventDefault();
    addNode("input");
    return;
  }

  if (!state.selectedIds.length) {
    return;
  }

  const step = event.shiftKey ? 10 : 1;
  const nodes = getSelectedNodes();
  if (!nodes.length) return;

  if (event.key === "ArrowLeft") {
    event.preventDefault();
    nodes.forEach((node) => {
      node.x = Math.max(0, node.x - step);
    });
    syncFromState();
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    nodes.forEach((node) => {
      node.x = Math.min(state.frame.width - node.width, node.x + step);
    });
    syncFromState();
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    nodes.forEach((node) => {
      node.y = Math.max(0, node.y - step);
    });
    syncFromState();
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    nodes.forEach((node) => {
      node.y = Math.min(state.frame.height - node.height, node.y + step);
    });
    syncFromState();
  }
}

function onWindowMessage(event) {
  if (event.source !== stage.querySelector(".snapshot-iframe")?.contentWindow) {
    return;
  }

  const message = event.data;
  if (!message || message.type !== "snapshot-select") {
    return;
  }

  state.snapshotSelection = {
    path: message.path,
    tag: message.tag,
    text: message.text,
    placeholder: message.placeholder,
    x: message.x,
    y: message.y,
    width: message.width,
    height: message.height,
    background: message.background,
    color: message.color,
    borderColor: message.borderColor,
    borderWidth: message.borderWidth,
    borderRadius: message.borderRadius,
    fontSize: message.fontSize,
  };
  highlightSnapshotSelectionInCode(true);
  renderInspector();
  selectionLabel.textContent = `Selected • <${message.tag}>`;
}

function isEditableTarget(target) {
  return target instanceof HTMLElement
    && (target.tagName === "INPUT"
      || target.tagName === "TEXTAREA"
      || target.tagName === "SELECT"
      || target.isContentEditable);
}

function alignSelected(mode) {
  const nodes = getSelectedNodes();
  if (!nodes.length) return;

  nodes.forEach((node) => {
    if (mode === "left") {
      node.x = 0;
    } else if (mode === "center") {
      node.x = Math.round((state.frame.width - node.width) / 2);
    } else if (mode === "right") {
      node.x = Math.max(0, state.frame.width - node.width);
    } else if (mode === "top") {
      node.y = 0;
    } else if (mode === "middle") {
      node.y = Math.round((state.frame.height - node.height) / 2);
    } else if (mode === "bottom") {
      node.y = Math.max(0, state.frame.height - node.height);
    }
  });

  syncFromState();
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

function updateStatus(message, isError = false) {
  syncBadge.textContent = message;
  syncBadge.classList.toggle("is-error", isError);
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeAttribute(value) {
  return escapeHtml(value).replaceAll('"', "&quot;");
}

function toColorInput(value) {
  if (!value || value === "transparent") {
    return "#000000";
  }

  if (value.startsWith("#") && (value.length === 7 || value.length === 4)) {
    return expandHex(value);
  }

  const context = document.createElement("canvas").getContext("2d");
  context.fillStyle = value;
  const normalized = context.fillStyle;
  if (normalized.startsWith("#")) {
    return expandHex(normalized);
  }

  const rgb = normalized.match(/\d+/g);
  if (!rgb || rgb.length < 3) {
    return "#000000";
  }

  return `#${rgb
    .slice(0, 3)
    .map((part) => Number(part).toString(16).padStart(2, "0"))
    .join("")}`;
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

function normalizeHexColor(value) {
  const trimmed = value.trim();
  const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
  if (!/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(withHash)) {
    return null;
  }
  return expandHex(withHash).toLowerCase();
}

function updateColorSwatches() {
  Object.values(colorControlMap).forEach(({ input, swatch }) => {
    swatch.style.background = input.value || "#ffffff";
  });
}

function openColorPicker(key, anchor) {
  if (anchor.disabled) return;
  const control = colorControlMap[key];
  if (!control) return;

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
  colorPopover.hidden = true;
  colorPickerState = null;
  saturationDragState = null;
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
  saturationDragState = true;
  colorSaturation.setPointerCapture(event.pointerId);
  updateColorSaturationFromEvent(event);
  colorSaturation.addEventListener("pointermove", updateColorSaturationFromEvent);
  colorSaturation.addEventListener("pointerup", stopColorSaturationDrag, { once: true });
}

function updateColorSaturationFromEvent(event) {
  if (!colorPickerState) return;
  const rect = colorSaturation.getBoundingClientRect();
  const saturation = clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100);
  const brightness = clamp(100 - ((event.clientY - rect.top) / rect.height) * 100, 0, 100);
  colorPickerState.saturation = saturation;
  colorPickerState.brightness = brightness;
  renderColorPicker();
  applyActiveColorPickerValue();
}

function stopColorSaturationDrag() {
  saturationDragState = null;
  colorSaturation.removeEventListener("pointermove", updateColorSaturationFromEvent);
}

function onColorPickerControlInput(event) {
  if (!colorPickerState) return;
  const target = event.currentTarget;
  if (target === colorHue) {
    colorPickerState.hue = Number(colorHue.value) || 0;
  } else if (target === colorAlpha) {
    colorPickerState.alpha = Number(colorAlpha.value) || 100;
  } else if (target === colorHueInput) {
    colorPickerState.hue = clamp(Number(colorHueInput.value) || 0, 0, 360);
  } else if (target === colorSaturationInput) {
    colorPickerState.saturation = clamp(Number(colorSaturationInput.value) || 0, 0, 100);
  } else if (target === colorBrightnessInput) {
    colorPickerState.brightness = clamp(Number(colorBrightnessInput.value) || 0, 0, 100);
  } else if (target === colorAlphaInput) {
    colorPickerState.alpha = clamp(Number(colorAlphaInput.value) || 0, 0, 100);
  }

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

  const s = max === 0 ? 0 : (delta / max) * 100;
  const v = max * 100;
  return { h, s, v };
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

function expandHex(hex) {
  if (hex.length === 7) return hex;
  return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
}

function createZipArchive(files) {
  const encoder = new TextEncoder();
  const normalizedFiles = files.map((file) => {
    const path = file.path.replace(/^\/+/, "");
    const data = file.content instanceof Uint8Array
      ? file.content
      : encoder.encode(file.content);
    const nameBytes = encoder.encode(path);
    const crc = crc32(data);
    return { path, data, nameBytes, crc };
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
  endView.setUint16(4, 0, true);
  endView.setUint16(6, 0, true);
  endView.setUint16(8, normalizedFiles.length, true);
  endView.setUint16(10, normalizedFiles.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, offset, true);
  endView.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, endRecord], { type: "application/zip" });
}

function crc32(bytes) {
  let crc = -1;
  for (const byte of bytes) {
    crc = (crc >>> 8) ^ CRC32_TABLE[(crc ^ byte) & 0xff];
  }
  return (crc ^ -1) >>> 0;
}

async function bundleSnapshotAssets(html, css) {
  if (!state.importBaseUrl) {
    return { html, css, assets: [] };
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(html || "<!DOCTYPE html><html><head></head><body></body></html>", "text/html");
  const assetMap = new Map();
  const assets = [];

  const rewriteUrl = async (rawUrl) => {
    const rewritten = await fetchAndStoreAsset(rawUrl, assetMap, assets);
    return rewritten || rawUrl;
  };

  const attrSelectors = [
    ["img[src]", "src"],
    ["source[src]", "src"],
    ["video[src]", "src"],
    ["audio[src]", "src"],
    ["link[rel*='icon'][href]", "href"],
    ["image[href]", "href"],
  ];

  for (const [selector, attribute] of attrSelectors) {
    const elements = [...doc.querySelectorAll(selector)];
    for (const element of elements) {
      const value = element.getAttribute(attribute);
      if (!value) continue;
      const nextValue = await rewriteUrl(value);
      if (nextValue) {
        element.setAttribute(attribute, nextValue);
      }
    }
  }

  const srcsetElements = [...doc.querySelectorAll("[srcset]")];
  for (const element of srcsetElements) {
    const nextSrcset = await rewriteSrcsetAttribute(element.getAttribute("srcset"), rewriteUrl);
    if (nextSrcset) {
      element.setAttribute("srcset", nextSrcset);
    }
  }

  const styledElements = [...doc.querySelectorAll("[style]")];
  for (const element of styledElements) {
    const styleText = element.getAttribute("style");
    if (!styleText) continue;
    element.setAttribute("style", await rewriteCssAssetUrls(styleText, rewriteUrl));
  }

  const rewrittenCss = await rewriteCssAssetUrls(css || "", rewriteUrl);
  return {
    html: `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`,
    css: rewrittenCss,
    assets,
  };
}

async function rewriteSrcsetAttribute(value, resolver) {
  if (!value) return value;
  const parts = value.split(",").map((part) => part.trim()).filter(Boolean);
  const rewritten = [];
  for (const part of parts) {
    const [url, descriptor] = part.split(/\s+/, 2);
    const nextUrl = await resolver(url);
    rewritten.push(descriptor ? `${nextUrl} ${descriptor}` : nextUrl);
  }
  return rewritten.join(", ");
}

async function rewriteCssAssetUrls(cssText, resolver) {
  const matches = [...cssText.matchAll(/url\(([^)]+)\)/g)];
  if (!matches.length) return cssText;

  let result = cssText;
  for (const match of matches.reverse()) {
    const rawValue = match[1].trim().replace(/^['"]|['"]$/g, "");
    const rewritten = await resolver(rawValue);
    result = `${result.slice(0, match.index)}url("${rewritten}")${result.slice(match.index + match[0].length)}`;
  }
  return result;
}

async function fetchAndStoreAsset(rawUrl, assetMap, assets) {
  const resolvedUrl = resolveSnapshotAssetUrl(rawUrl);
  if (!resolvedUrl) {
    return null;
  }
  if (assetMap.has(resolvedUrl)) {
    return assetMap.get(resolvedUrl).path;
  }

  const response = await fetch(`/fetch-asset?url=${encodeURIComponent(resolvedUrl)}`);
  if (!response.ok) {
    return rawUrl;
  }

  const contentType = response.headers.get("Content-Type") || "application/octet-stream";
  const bytes = new Uint8Array(await response.arrayBuffer());
  const assetPath = makeBundledAssetPath(resolvedUrl, contentType, assets.length);
  const record = { path: assetPath, content: bytes };
  assetMap.set(resolvedUrl, record);
  assets.push(record);
  return assetPath;
}

function resolveSnapshotAssetUrl(rawUrl) {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith("data:") || trimmed.startsWith("blob:") || trimmed.startsWith("#")) {
    return null;
  }
  if (/^(javascript:|mailto:|tel:)/i.test(trimmed)) {
    return null;
  }

  try {
    return new URL(trimmed, state.importBaseUrl).toString();
  } catch {
    return null;
  }
}

function makeBundledAssetPath(resolvedUrl, contentType, index) {
  const url = new URL(resolvedUrl);
  const rawName = basename(url.pathname) || `asset-${index + 1}`;
  const sanitizedName = sanitizeAssetName(rawName);
  const hasExtension = /\.[a-z0-9]{2,8}$/i.test(sanitizedName);
  const extension = hasExtension ? "" : extensionFromContentType(contentType);
  return `assets/${String(index + 1).padStart(3, "0")}-${sanitizedName}${extension}`;
}

function sanitizeAssetName(value) {
  return value.replace(/[^a-zA-Z0-9._-]+/g, "-") || "asset";
}

function extensionFromContentType(contentType) {
  const normalized = contentType.split(";")[0].trim().toLowerCase();
  if (normalized === "image/jpeg") return ".jpg";
  if (normalized === "image/png") return ".png";
  if (normalized === "image/webp") return ".webp";
  if (normalized === "image/gif") return ".gif";
  if (normalized === "image/svg+xml") return ".svg";
  if (normalized === "image/avif") return ".avif";
  if (normalized === "font/woff2") return ".woff2";
  if (normalized === "font/woff") return ".woff";
  if (normalized === "text/css") return ".css";
  if (normalized === "application/javascript" || normalized === "text/javascript") return ".js";
  return "";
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

syncFromState();
