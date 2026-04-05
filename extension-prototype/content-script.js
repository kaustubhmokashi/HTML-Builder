chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "capture-page") {
    return false;
  }

  try {
    const payload = capturePageSnapshot();
    sendResponse({ ok: true, payload });
  } catch (error) {
    sendResponse({ ok: false, error: error.message || "Capture failed." });
  }

  return true;
});

function capturePageSnapshot() {
  const clone = document.documentElement.cloneNode(true);
  clone.querySelectorAll("script").forEach((node) => node.remove());

  const inlineStyles = [...document.querySelectorAll("style")]
    .map((node) => node.textContent || "")
    .filter(Boolean)
    .join("\n\n");

  const linkedStyles = [...document.querySelectorAll('link[rel="stylesheet"][href]')]
    .map((node) => node.outerHTML)
    .join("\n");

  const body = clone.querySelector("body");
  const html = `<!DOCTYPE html>\n<html${serializeAttributes(document.documentElement)}>\n<head>\n<meta charset="UTF-8">\n${linkedStyles}\n<style>\n${inlineStyles}\n</style>\n</head>\n<body${body ? serializeAttributes(document.body) : ""}>\n${body ? body.innerHTML : ""}\n</body>\n</html>`;

  return {
    url: window.location.href,
    title: document.title,
    html,
    css: "",
    js: "",
  };
}

function serializeAttributes(element) {
  if (!element) return "";
  return [...element.attributes]
    .map((attr) => ` ${attr.name}="${escapeAttribute(attr.value)}"`)
    .join("");
}

function escapeAttribute(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;");
}
