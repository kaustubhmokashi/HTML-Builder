# Chrome Extension Prototype

This folder contains an isolated prototype for a Chrome extension capture flow.

It is intentionally kept separate from the main HTML Builder implementation so the live app behavior is not affected while we iterate on the extension architecture.

Current contents:

- `manifest.json`
- `popup.html`
- `popup.js`
- `background.js`
- `content-script.js`
- `prototype_server.py`
- `viewer.html`
- `viewer.css`
- `viewer.js`

This prototype is separate from the main HTML Builder app/server.

## Run the prototype

From this folder:

```bash
cd "/Users/kaustubh.mokashi/Documents/HTML Builder/extension-prototype"
python3 prototype_server.py
```

Then load the extension in Chrome:

1. Open `chrome://extensions`
2. Enable `Developer mode`
3. Click `Load unpacked`
4. Select the `extension-prototype` folder

## Prototype flow

1. Open any webpage in Chrome, including a logged-in page
2. Click the extension icon
3. Click `Capture Prototype`
4. The extension captures the current page and posts it to the local prototype server
5. A new tab opens at `http://127.0.0.1:8010/viewer.html`
6. That tab shows the captured page in a separate prototype editor/viewer
