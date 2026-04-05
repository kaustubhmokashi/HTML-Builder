# HTML Builder Figma Plugin Prototype

This is a separate Figma plugin prototype for taking a standalone HTML export from HTML Builder and converting it into editable Figma layers.

## What it does

- Accepts pasted standalone HTML
- Accepts uploaded `.html` / `.htm` files
- Lets the user choose the target frame width for responsive imports
- Renders the HTML inside the plugin UI
- Measures visible blocks from the rendered layout
- Creates a Figma frame with approximated text, images, buttons, inputs, and block shapes

## Current limitations

- Best for standalone HTML exports, not arbitrary live websites
- Relative local assets may not resolve unless a usable base URL is provided
- Complex CSS effects, advanced layout systems, and scripts are intentionally simplified
- The importer favors a good editable design approximation over perfect DOM fidelity

## How to try it

1. Open Figma desktop or web.
2. Go to `Plugins` -> `Development` -> `Import plugin from manifest...`
3. Select:
   - `/Users/kaustubh.mokashi/Documents/HTML Builder/figma-plugin-prototype/manifest.json`
4. Run the plugin.
5. Paste the exported standalone HTML from HTML Builder, or upload the standalone file.
6. Set the target frame width you want to import, such as desktop, tablet, or mobile.
7. Click `Import Into Figma`.

## Suggested next steps

- Better image handling for zipped exports and local assets
- Improved grouping and auto layout reconstruction
- Richer text style mapping
- Layer list preview before import
