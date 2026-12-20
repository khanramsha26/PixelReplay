# 🎨 PixelReplay — 16×16 Pixel Art Studio

**PixelReplay** is a browser-based pixel art editor built using Vanilla JavaScript, HTML, and CSS. It allows users to create pixel artwork using a 16×16 grid, draw with multiple colors, undo and redo their actions, and watch their artwork being recreated through an animated time-lapse replay.

## 🚀 Live Demo

[Open PixelReplay](https://khanramsha26.github.io/PixelReplay/)

## ✨ Features

- **16×16 Pixel Grid:** Create pixel artwork using a 256-cell drawing grid.
- **Click & Drag Painting:** Draw continuously by holding and dragging the pointer.
- **Color Palette:** Choose from predefined colors.
- **Custom Color Picker:** Select your own colors.
- **Eraser Tool:** Remove colors from individual pixels.
- **Undo & Redo:** Reverse or restore drawing actions.
- **Keyboard Shortcuts:**
  - `Ctrl + Z` — Undo
  - `Ctrl + Y` — Redo
- **Branching History:** Creating a new stroke after Undo clears the redo branch.
- **Time-Lapse Replay:** Watch your artwork being recreated stroke by stroke.
- **Replay Speed:** Choose between 1×, 2×, and 4× playback speeds.
- **Replay Protection:** Editing is disabled during playback.
- **Clear Board:** Reset the drawing grid and history.
- **Local Storage:** Automatically save and restore artwork and editing history after refreshing the browser.

## 🛠️ Technologies Used

- HTML5
- CSS3
- JavaScript (Vanilla JS)
- DOM Manipulation
- Event Delegation
- Pointer Events
- JavaScript Arrays and Objects
- Local Storage API
- CSS Grid

## 🧠 Key Concepts Implemented

### 1. DOM Grid
The 16×16 drawing area is generated dynamically using JavaScript and CSS Grid.

### 2. Event Delegation
Instead of attaching event listeners to all 256 pixels, events are handled through the parent grid element.

### 3. Undo/Redo History
The application maintains separate undo and redo stacks. A new drawing action after Undo clears the redo history.

### 4. Pointer Events
Pointer events support click-and-drag painting and handle pointer release outside the grid.

### 5. Time-Lapse Replay
A separate action log stores drawing strokes and allows the artwork to be replayed sequentially at different speeds.

### 6. Local Storage
The current artwork, undo history, redo history, and action log are persisted using the browser's Local Storage API.

## 📂 Project Structure

```text
PixelReplay/
│
├── index.html
├── style.css
├── script.js
├── README.md
│
└── screenshots/
    ├── main-ui.png
    ├── pixel-art.png
    └── replay.png
```

## ▶️ How to Run Locally

1. Clone the repository:

```bash
git clone https://github.com/khanramsha26/PixelReplay.git
```

2. Open the project folder:

```bash
cd PixelReplay
```

3. Open `index.html` in your browser or use the VS Code Live Server extension.

## 📸 Screenshots

Add your project screenshots below:

### Main Interface
![PixelReplay Main UI](screenshots/main-ui.png)

### Pixel Artwork
![PixelReplay Artwork](screenshots/pixel-art.png)

### Time-Lapse Replay
![PixelReplay Replay](screenshots/replay.png)

## 📝 Task Questions & Answers

### Q1. When dragging across five cells, what exact data is pushed to the undo stack? If the pointer moves over the same cell twice during a drag, how do you avoid overwriting its original color?

**Answer:**

Each completed drawing stroke is stored as one history object in the undo stack.

The stroke contains a `changes` array. Each change stores:

- `index`: Position of the pixel in the grid.
- `oldColor`: Original color before painting.
- `newColor`: Color applied by the current stroke.

Example:

```javascript
{
    type: "stroke",
    changes: [
        {
            index: 10,
            oldColor: "#ffffff",
            newColor: "#ff0000"
        },
        {
            index: 11,
            oldColor: "#ffffff",
            newColor: "#ff0000"
        }
    ]
}
```

A `Set` named `changedIndices` tracks the cells already visited during the current stroke. If the pointer enters the same cell again, that cell is skipped. This prevents duplicate entries and preserves its original color.

### Q2. Does Replay read from the undoStack or a separate log? What happens if the speed changes or Clear Board is pressed during replay?

**Answer:**

Replay uses a separate `actionLog` rather than reading directly from the undo stack.

This keeps playback independent of the Undo/Redo operations and allows