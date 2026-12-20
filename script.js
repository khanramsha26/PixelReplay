
"use strict";

// ==========================================
// 1. SELECT HTML ELEMENTS
// ==========================================

const pixelGrid = document.getElementById("pixelGrid");
const colorPalette = document.getElementById("colorPalette");
const customColor = document.getElementById("customColor");
const eraserBtn = document.getElementById("eraserBtn");
const statusMessage = document.getElementById("statusMessage");

const undoBtn = document.getElementById("undoBtn");
const redoBtn = document.getElementById("redoBtn");
const clearBtn = document.getElementById("clearBtn");

const replayBtn = document.getElementById("replayBtn");
const replaySpeed = document.getElementById("replaySpeed");

// ==========================================
// 2. APPLICATION STATE
// ==========================================

let selectedColor = "#000000";
let isDrawing = false;
let isEraser = false;
let currentStroke = null;
let activePointerId = null;

let isReplaying = false;
let replayTimer = null;
let replayIndex = 0;
let replayToken = 0;

const undoStack = [];
let redoStack = [];
const actionLog = [];

const STORAGE_KEY = "pixelReplayData";

// ==========================================
// 3. CREATE 16 × 16 GRID
// ==========================================

function createGrid() {
    pixelGrid.innerHTML = "";

    for (let i = 0; i < 256; i++) {
        const pixel = document.createElement("div");

        pixel.classList.add("pixel");
        pixel.dataset.index = i;

        pixelGrid.appendChild(pixel);
    }
}

createGrid();

// ==========================================
// 4. COLOR UTILITIES
// ==========================================

function getPixelColor(pixel) {
    return pixel.style.backgroundColor || "#ffffff";
}

function normalizeColor(color) {
    const temp = document.createElement("div");
    temp.style.backgroundColor = color;
    return temp.style.backgroundColor;
}

// ==========================================
// 5. SAVE APPLICATION STATE
// ==========================================

function saveState() {
    if (isDrawing) return;

    const pixels = Array.from(
        pixelGrid.querySelectorAll(".pixel")
    ).map(pixel => getPixelColor(pixel));

    const state = {
        version: 1,
        pixels,
        undoStack,
        redoStack,
        actionLog
    };

    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(state)
        );
    } catch (error) {
        console.error("Unable to save PixelReplay:", error);
        statusMessage.textContent = "Unable to save artwork.";
    }
}

// ==========================================
// 6. LOAD APPLICATION STATE
// ==========================================

function loadState() {
    const savedData = localStorage.getItem(STORAGE_KEY);

    if (!savedData) return;

    try {
        const state = JSON.parse(savedData);

        if (
            !state ||
            state.version !== 1 ||
            !Array.isArray(state.pixels) ||
            state.pixels.length !== 256 ||
            !Array.isArray(state.undoStack) ||
            !Array.isArray(state.redoStack) ||
            !Array.isArray(state.actionLog)
        ) {
            throw new Error("Invalid saved application data");
        }

        const validColor = color => {
            if (typeof color !== "string") return false;

            const temp = document.createElement("div");
            temp.style.backgroundColor = "";

            temp.style.backgroundColor = color;

            return temp.style.backgroundColor !== "";
        };

        const validAction = action => {
            return (
                action &&
                action.type === "stroke" &&
                Array.isArray(action.changes) &&
                action.changes.every(change =>
                    change &&
                    Number.isInteger(change.index) &&
                    change.index >= 0 &&
                    change.index < 256 &&
                    validColor(change.oldColor) &&
                    validColor(change.newColor)
                )
            );
        };

        if (
            !state.pixels.every(validColor) ||
            !state.undoStack.every(validAction) ||
            !state.redoStack.every(validAction) ||
            !state.actionLog.every(validAction)
        ) {
            throw new Error("Saved drawing data is invalid");
        }

        const pixels = pixelGrid.querySelectorAll(".pixel");

        pixels.forEach((pixel, index) => {
            pixel.style.backgroundColor = state.pixels[index];
        });

        undoStack.push(...state.undoStack);
        redoStack = state.redoStack;
        actionLog.push(...state.actionLog);

        updateHistoryButtons();

        statusMessage.textContent =
            "Your previous artwork was restored!";

    } catch (error) {
        console.error("Could not restore PixelReplay:", error);

        localStorage.removeItem(STORAGE_KEY);

        statusMessage.textContent =
            "Saved data was invalid. Starting fresh.";
    }
}

// ==========================================
// 7. COLOR PALETTE
// ==========================================

colorPalette.addEventListener("click", function (event) {
    if (isReplaying) return;

    const colorButton = event.target.closest(".color-btn");

    if (!colorButton) return;

    selectedColor = colorButton.dataset.color;
    isEraser = false;

    eraserBtn.classList.remove("active");

    document.querySelectorAll(".color-btn").forEach(button => {
        button.classList.remove("active");
    });

    colorButton.classList.add("active");

    statusMessage.textContent =
        `Selected color: ${selectedColor}`;
});

// ==========================================
// 8. CUSTOM COLOR PICKER
// ==========================================

customColor.addEventListener("input", function () {
    if (isReplaying) return;

    selectedColor = customColor.value;
    isEraser = false;

    eraserBtn.classList.remove("active");

    document.querySelectorAll(".color-btn").forEach(button => {
        button.classList.remove("active");
    });

    statusMessage.textContent =
        `Custom color: ${selectedColor}`;
});

// ==========================================
// 9. ERASER
// ==========================================

eraserBtn.addEventListener("click", function () {
    if (isReplaying) return;

    isEraser = true;

    eraserBtn.classList.add("active");

    document.querySelectorAll(".color-btn").forEach(button => {
        button.classList.remove("active");
    });

    statusMessage.textContent = "Eraser selected";
});

// ==========================================
// 10. PAINT A PIXEL
// ==========================================

function paintPixel(pixel) {
    if (!pixel || !pixel.classList.contains("pixel")) return;
    if (!currentStroke) return;

    const index = Number(pixel.dataset.index);

    // Avoid duplicate recording within one stroke
    if (currentStroke.changedIndices.has(index)) return;

    const oldColor = getPixelColor(pixel);
    const newColor = isEraser ? "#ffffff" : selectedColor;

    if (
        normalizeColor(oldColor) ===
        normalizeColor(newColor)
    ) {
        return;
    }

    currentStroke.changedIndices.add(index);

    currentStroke.changes.push({
        index,
        oldColor,
        newColor
    });

    pixel.style.backgroundColor = newColor;
}

// ==========================================
// 11. UPDATE HISTORY BUTTONS
// ==========================================

function updateHistoryButtons() {
    undoBtn.disabled =
        isReplaying || undoStack.length === 0;

    redoBtn.disabled =
        isReplaying || redoStack.length === 0;
}

// ==========================================
// 12. RECORD DRAWING ACTION
// ==========================================

function recordAction(action) {
    const savedAction = {
        type: "stroke",
        changes: action.changes.map(change => ({
            index: change.index,
            oldColor: change.oldColor,
            newColor: change.newColor
        }))
    };

    undoStack.push(savedAction);

    // Separate chronological replay history
    actionLog.push({
        type: savedAction.type,
        changes: savedAction.changes.map(change => ({
            ...change
        }))
    });

    // New drawing clears the redo branch
    redoStack = [];

    updateHistoryButtons();
    saveState();
}

// ==========================================
// 13. UNDO
// ==========================================

function undo() {
    if (isReplaying || isDrawing || undoStack.length === 0) {
        return;
    }

    const action = undoStack.pop();

    action.changes.forEach(change => {
        const pixel = pixelGrid.querySelector(
            `[data-index="${change.index}"]`
        );

        if (pixel) {
            pixel.style.backgroundColor = change.oldColor;
        }
    });

    redoStack.push(action);

    updateHistoryButtons();
    saveState();

    statusMessage.textContent = "Undo successful";
}

// ==========================================
// 14. REDO
// ==========================================

function redo() {
    if (isReplaying || isDrawing || redoStack.length === 0) {
        return;
    }

    const action = redoStack.pop();

    action.changes.forEach(change => {
        const pixel = pixelGrid.querySelector(
            `[data-index="${change.index}"]`
        );

        if (pixel) {
            pixel.style.backgroundColor = change.newColor;
        }
    });

    undoStack.push(action);

    updateHistoryButtons();
    saveState();

    statusMessage.textContent = "Redo successful";
}

// ==========================================
// 15. UNDO / REDO EVENTS
// ==========================================

undoBtn.addEventListener("click", undo);
redoBtn.addEventListener("click", redo);

document.addEventListener("keydown", function (event) {
    const tag = event.target.tagName;

    if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        event.target.isContentEditable
    ) {
        return;
    }

    if (event.ctrlKey && event.key.toLowerCase() === "z") {
        event.preventDefault();
        undo();
    }

    if (event.ctrlKey && event.key.toLowerCase() === "y") {
        event.preventDefault();
        redo();
    }
});

// ==========================================
// 16. POINTER DOWN - START STROKE
// ==========================================

pixelGrid.addEventListener("pointerdown", function (event) {
    if (isReplaying || isDrawing) return;

    const pixel = event.target.closest(".pixel");

    if (!pixel) return;

    event.preventDefault();

    isDrawing = true;
    activePointerId = event.pointerId;

    currentStroke = {
        changes: [],
        changedIndices: new Set()
    };

    pixelGrid.setPointerCapture(event.pointerId);

    paintPixel(pixel);
});

// ==========================================
// 17. POINTER MOVE - CONTINUE STROKE
// ==========================================

pixelGrid.addEventListener("pointermove", function (event) {
    if (!isDrawing || event.pointerId !== activePointerId) {
        return;
    }

    const pixel = document.elementFromPoint(
        event.clientX,
        event.clientY
    );

    if (!pixel || !pixelGrid.contains(pixel)) return;

    paintPixel(pixel.closest(".pixel"));
});

// ==========================================
// 18. POINTER UP - FINISH STROKE
// ==========================================

function stopDrawing(event) {
    if (!isDrawing) return;

    if (
        event &&
        activePointerId !== null &&
        event.pointerId !== activePointerId
    ) {
        return;
    }

    isDrawing = false;

    if (currentStroke && currentStroke.changes.length > 0) {
        recordAction(currentStroke);
    }

    currentStroke = null;
    activePointerId = null;
}

pixelGrid.addEventListener("pointerup", stopDrawing);
pixelGrid.addEventListener("pointercancel", stopDrawing);
pixelGrid.addEventListener("lostpointercapture", stopDrawing);

// ==========================================
// 19. CANCEL REPLAY
// ==========================================

function cancelReplay() {
    replayToken++;

    if (replayTimer !== null) {
        clearTimeout(replayTimer);
        replayTimer = null;
    }

    isReplaying = false;

    replayBtn.textContent = "Replay";

    pixelGrid.classList.remove("replaying");

    updateHistoryButtons();
}

// ==========================================
// 20. APPLY REPLAY STROKE
// ==========================================

function applyReplayStroke(action) {
    action.changes.forEach(change => {
        const pixel = pixelGrid.querySelector(
            `[data-index="${change.index}"]`
        );

        if (pixel) {
            pixel.style.backgroundColor = change.newColor;
        }
    });
}

// ==========================================
// 21. FINISH REPLAY
// ==========================================

function finishReplay() {
    if (replayTimer !== null) {
        clearTimeout(replayTimer);
        replayTimer = null;
    }

    isReplaying = false;

    replayBtn.textContent = "Replay";

    pixelGrid.classList.remove("replaying");

    updateHistoryButtons();

    statusMessage.textContent =
        "Time-lapse replay completed!";
}

// ==========================================
// 22. PLAY NEXT STROKE
// ==========================================

function playNextStroke(token) {
    if (!isReplaying || token !== replayToken) return;

    if (replayIndex >= actionLog.length) {
        finishReplay();
        return;
    }

    const action = actionLog[replayIndex];

    applyReplayStroke(action);

    replayIndex++;

    statusMessage.textContent =
        `Replaying stroke ${replayIndex} of ${actionLog.length}`;

    scheduleNextStroke(token);
}

// ==========================================
// 23. REPLAY SPEED
// ==========================================

function scheduleNextStroke(token) {
    if (!isReplaying || token !== replayToken) return;

    const speed = Number(replaySpeed.value);
    const delay = 600 / speed;

    replayTimer = setTimeout(function () {
        replayTimer = null;
        playNextStroke(token);
    }, delay);
}

// ==========================================
// 24. START / STOP REPLAY
// ==========================================

function startReplay() {
    if (isReplaying) {
        cancelReplay();

        statusMessage.textContent = "Replay stopped";
        return;
    }

    if (isDrawing) {
        statusMessage.textContent =
            "Finish drawing before replaying";
        return;
    }

    if (actionLog.length === 0) {
        statusMessage.textContent =
            "Draw something before replaying!";
        return;
    }

    isReplaying = true;
    replayIndex = 0;

    const token = ++replayToken;

    // Start from a blank grid
    pixelGrid.querySelectorAll(".pixel").forEach(pixel => {
        pixel.style.backgroundColor = "#ffffff";
    });

    replayBtn.textContent = "Stop Replay";

    pixelGrid.classList.add("replaying");

    updateHistoryButtons();

    statusMessage.textContent = "Starting time-lapse...";

    playNextStroke(token);
}

replayBtn.addEventListener("click", startReplay);

// ==========================================
// 25. CHANGE REPLAY SPEED DURING PLAYBACK
// ==========================================

replaySpeed.addEventListener("change", function () {
    if (!isReplaying) return;

    if (replayTimer !== null) {
        clearTimeout(replayTimer);
        replayTimer = null;
    }

    scheduleNextStroke(replayToken);
});

// ==========================================
// 26. CLEAR BOARD
// ==========================================

clearBtn.addEventListener("click", function () {

    if (isReplaying) {
        cancelReplay();
    }

    if (isDrawing) {
        stopDrawing();
    }

    pixelGrid.querySelectorAll(".pixel").forEach(pixel => {
        pixel.style.backgroundColor = "#ffffff";
    });

    undoStack.length = 0;
    redoStack = [];
    actionLog.length = 0;

    updateHistoryButtons();

    saveState();

    statusMessage.textContent = "Board cleared!";
});

// ==========================================
// 27. INITIALIZE APPLICATION
// ==========================================

loadState();

updateHistoryButtons();

console.log("PixelReplay initialized successfully!");
