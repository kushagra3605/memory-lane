# Memory Lane — Digital Memory Timeline

A responsive, two-page digital scrapbook built with **HTML, CSS and vanilla JavaScript**. Add personal memories, attach photographs, browse them by year, filter by category, search, edit and delete.

## Features

- Warm vintage / scrapbook-inspired visual design
- Responsive home page and memories page
- Mixed timeline grouped by year
- Polaroid-style photo cards
- Add, edit and delete memories
- Photo upload with client-side resizing and preview
- Memory detail popup
- Search by title, description or category
- Category filters and sort options
- Browser LocalStorage persistence
- Scroll reveal and page transition animations
- No backend, database, framework or API required

## Run locally

1. Extract the ZIP.
2. Open the `memory-lane` folder in VS Code.
3. Run `index.html` with the Live Server extension, or open it in a modern browser.
4. Select **My memories** and add your first memory.

The Google Fonts and sample homepage photographs need an internet connection. The memory manager itself works locally.

## Storage notes

Memories are saved in the browser's LocalStorage on the device and browser where they were created. They are not synced to other devices and are not uploaded to a server. Clearing browser site data can remove them.

Uploaded images are resized to a maximum dimension of 1100px and saved as JPEG data URLs. Browser LocalStorage has limited capacity, so use a modest number of compressed images. If storage fills up, the app will show a message instead of silently discarding the previous data.

## Project structure

```text
memory-lane/
├── index.html
├── memories.html
├── css/
│   ├── style.css
│   ├── home.css
│   └── memories.css
├── js/
│   ├── common.js
│   └── memories.js
├── assets/
│   └── images/
└── README.md
```

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript
- LocalStorage
- FileReader API
- Canvas API
- Intersection Observer API
- HTML Dialog element

## Customization

- Edit colors in the `:root` section of `css/style.css`.
- Replace sample images in `index.html` with your own image URLs or local assets.
- Add or change categories in `memories.html` and the category filter buttons.
