# HTML Builder

A lightweight visual HTML/CSS editor with three panes:

- Left: live HTML and CSS tabs
- Center: visual canvas
- Right: property inspector

## What it does

- Add boxes, text, buttons, and inputs
- Drag and resize elements on the canvas
- Change element type and styling from the right-hand inspector
- See generated HTML and CSS live on the left
- Edit the HTML and CSS directly and push those changes back into the visual editor

## Run it

This project has no build step.

Run the custom local server:

```bash
python3 app_server.py
```

Then open `http://127.0.0.1:8000/`.

Use `python3 -m http.server` only if you do not need URL import. The `Import URL` flow depends on the `/import-url` endpoint provided by `app_server.py`.

## Sync model

The visual/code sync is designed around the generated structure:

- HTML uses a `.canvas-root` wrapper
- Editable elements carry `data-node-id`
- CSS uses per-element classes like `.node-abc123`

That means you can safely edit text, position, size, colors, borders, and element tags while keeping the editor synchronized.
