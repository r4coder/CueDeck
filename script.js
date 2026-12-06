// HTML holds the controls. These references let us update them from JavaScript.
const scriptForm = document.querySelector("#script-form");
const scriptInput = document.querySelector("#script-input");
const editorCount = document.querySelector("#editor-count");
const mode = document.querySelector("#mode");
const modeHelp = document.querySelector("#mode-help");
const speed = document.querySelector("#speed");
const size = document.querySelector("#size");
const deck = document.querySelector("#deck");
const reader = document.querySelector("#reader");
const scriptLines = document.querySelector("#script-lines");
const statusText = document.querySelector("#status");
const playButton = document.querySelector("#play");
const focusButton = document.querySelector("#focus-mode");
const previousButton = document.querySelector("#previous");
const nextButton = document.querySelector("#next");
const restartButton = document.querySelector("#restart");
const progress = document.querySelector("#progress");
const progressText = document.querySelector("#progress-text");
const lineText = document.querySelector("#line-text");
const lastSpokenText = document.querySelector("#last-spoken");
const returnButton = document.querySelector("#return-word");
const outline = document.querySelector("#outline");
const agendaList = document.querySelector("#agenda-list");
const panelsOutsideDeck = document.querySelectorAll(".page-header, .intro, .settings");

const example = [
    "# Welcome",
    "Good morning everyone. Let’s start with a quick update on the campus showcase.",
    "",
    "# Progress update",
    "- The team has finished the first design.",
    "- This week we’ll test it with three volunteers.",
    "",
    "# Next steps",
    "1. Share your feedback before Thursday.",
    "2. Bring one suggestion to our next meeting."
].join("\n");

const storageKey = "cuedeck-meetings";
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let text = example;
let position = 0; // Number of words passed. It is also the index of the next word.
let lastSpoken = -1;
let words = [];
let lines = [];
let activeLine = null;
let latestWord = null;
let nextWord = null;
let activeSection = null;
let playing = false;
let timer;
let microphone = null;

if (!SpeechRecognition) {
    mode.querySelector('[value="voice"]').disabled = true;
    mode.value = "auto";
}

restoreScript();
scriptInput.value = text;
updateEditorCount();
drawScript();
updateMode();

// Keep the meeting structure and break long points into short reading lines.
function drawScript() {
    words = [];
    lines = [];
    activeLine = null;
    latestWord = null;
    nextWord = null;
    activeSection = null;
    scriptLines.replaceChildren();
    agendaList.replaceChildren();
    let sectionButton = null;

    for (const paragraph of text.split("\n")) {
        const trimmed = paragraph.trim();
        const heading = trimmed.match(/^#{1,6}\s+(.+)$/);
        const point = trimmed.match(/^([-*•]|\d+[.)])\s+(.+)$/);
        const content = heading ? heading[1] : point ? point[2] : trimmed;
        const tokens = content.match(/\S+/g) || [];
        if (!tokens.some(normalize)) continue;

        if (heading) sectionButton = addAgendaLink(content, words.length);

        let line;
        let lineLength = 0;
        let firstLine = true;
        for (const token of tokens) {
            const key = normalize(token);
            if (!key) {
                if (line) line.element.append(token, " ");
                continue;
            }
            if (lineLength === 0) {
                const element = document.createElement(heading && firstLine ? "h3" : "p");
                element.className = "script-line";
                if (heading) element.classList.add("script-heading");
                if (point) {
                    element.classList.add("script-point");
                    if (firstLine) {
                        const marker = document.createElement("span");
                        marker.className = "point-marker";
                        marker.textContent = /^\d/.test(point[1]) ? point[1] : "•";
                        marker.setAttribute("aria-hidden", "true");
                        element.append(marker);
                    }
                }
                line = { element: element, start: words.length, section: sectionButton };
                lines.push(line);
                scriptLines.append(element);
                firstLine = false;
            }

            const span = document.createElement("span");
            span.className = "word";
            span.dataset.index = words.length;
            span.textContent = token;
            line.element.append(span, " ");
            words.push({ element: span, line: line, key: key });

            lineLength++;
            if (!heading && (lineLength === 9 || /[.!?]["”']?$/.test(token))) {
                lineLength = 0;
            }
        }
    }

    outline.hidden = agendaList.children.length === 0;
    position = Math.min(position, words.length);
    if (lastSpoken >= words.length) lastSpoken = -1;
    updateReader();
}

function addAgendaLink(title, index) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = title;
    button.addEventListener("click", function () { moveTo(index); });
    item.append(button);
    agendaList.append(item);
    return button;
}

function normalize(word) {
    // Punctuation and uppercase letters should not affect a match.
    return word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

function updateReader() {
    if (activeLine) activeLine.classList.remove("is-current");
    if (latestWord) latestWord.classList.remove("is-latest");
    if (nextWord) nextWord.classList.remove("is-next");
    if (activeSection) activeSection.removeAttribute("aria-current");

    const next = words[position];
    const previous = words[position - 1];
    const spoken = words[lastSpoken];
    const current = next || previous;
    activeLine = current ? current.line.element : null;
    activeSection = current ? current.line.section : null;
    latestWord = spoken ? spoken.element : null;
    nextWord = next ? next.element : null;
    if (activeLine) activeLine.classList.add("is-current");
    if (activeSection) activeSection.setAttribute("aria-current", "location");
    if (latestWord) latestWord.classList.add("is-latest");
    if (nextWord) nextWord.classList.add("is-next");

    if (latestWord) {
        lastSpokenText.textContent = latestWord.textContent;
    } else {
        lastSpokenText.textContent = SpeechRecognition ? "Waiting for voice tracking" : "Voice tracking unavailable";
    }
    returnButton.disabled = !latestWord;
    progress.max = words.length || 1;
    progress.value = position;
    progressText.textContent = position + " / " + words.length + " words";
    const lineNumber = current ? lines.indexOf(current.line) + 1 : 0;
    lineText.textContent = "Line " + lineNumber + " of " + lines.length;
    playButton.disabled = words.length === 0;
    previousButton.disabled = lineNumber <= 1;
    nextButton.disabled = lineNumber >= lines.length;
    restartButton.disabled = position === 0;
    centerWord(current);
}

function centerWord(word) {
    const padding = Math.max(12, Math.round(reader.clientHeight * .44));
    scriptLines.style.paddingBlock = padding + "px";
    if (!word) return;

    const readerBox = reader.getBoundingClientRect();
    const wordBox = word.element.getBoundingClientRect();
    reader.scrollTop += wordBox.top + wordBox.height / 2 - readerBox.top - reader.clientHeight / 2;
}

function moveTo(index, message = "Paused at your selected word") {
    stopPlayback(message);
    position = index;
    updateReader();
    saveScript();
}

function saveScript() {
    try {
        localStorage.setItem(storageKey, JSON.stringify({
            text: text, position: position, lastSpoken: lastSpoken
        }));
    } catch {
        // Reading still works if browser storage is unavailable.
    }
}

function restoreScript() {
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey));
        if (saved && typeof saved.text === "string" && saved.text.trim()) {
            text = saved.text.slice(0, 20000);
            if (Number.isInteger(saved.position) && saved.position >= 0) {
                position = saved.position;
            }
            if (Number.isInteger(saved.lastSpoken) && saved.lastSpoken >= 0) {
                lastSpoken = saved.lastSpoken;
            }
        }
    } catch {
        // Use the example if no saved script can be read.
    }
}

function updateEditorCount() {
    editorCount.textContent = scriptInput.value.length.toLocaleString() + " characters";
}

function loadScript(value) {
    stopPlayback("Meeting notes ready");
    text = value.trim();
    position = 0;
    lastSpoken = -1;
    scriptInput.value = text;
    updateEditorCount();
    drawScript();
    saveScript();
}

function updateMode() {
    speed.disabled = mode.value === "voice";
    if (mode.value === "voice") {
        modeHelp.textContent = "Uses your microphone. Your browser may process speech online.";
    } else if (!SpeechRecognition) {
        modeHelp.textContent = "Voice recognition is unavailable here. Auto scroll is ready.";
    } else {
        modeHelp.textContent = "Follows the speed below. No microphone needed.";
    }
    updatePlayButton();
}

function updatePlayButton() {
    const startLabel = mode.value === "voice" ? "Start listening" : "Play";
    playButton.textContent = playing ? "Pause" : startLabel;
    deck.classList.toggle("is-playing", playing);
}

function stopPlayback(message) {
    playing = false;
    clearTimeout(timer);
    if (microphone) {
        const oldMicrophone = microphone;
        microphone = null;
        oldMicrophone.abort();
    }
    updatePlayButton();
    statusText.textContent = message;
    saveScript();
}

function startPlayback() {
    if (words.length === 0) return;
    if (position === words.length) {
        position = 0;
        lastSpoken = -1;
        updateReader();
    }
    playing = true;
    updatePlayButton();

    if (mode.value === "voice") {
        listen();
    } else {
        statusText.textContent = "Auto scrolling";
        queueNextWord();
    }
}

function queueNextWord() {
    timer = setTimeout(function () {
        position++;
        updateReader();
        if (position === words.length) {
            stopPlayback("Reached the end of the notes");
        } else {
            queueNextWord();
        }
    }, 60000 / Number(speed.value));
}

// Try the next word first. If recognition missed a word, allow a short jump
// only when two nearby script words match in a row.
function matchTranscript(transcript, start) {
    const heard = transcript.split(/\s+/).map(normalize).filter(Boolean);
    let cursor = start;
    for (let i = 0; i < heard.length && cursor < words.length; i++) {
        while (cursor < words.length && !words[cursor].key) cursor++;
        if (cursor === words.length) break;

        if (heard[i] === words[cursor].key) {
            cursor++;
            continue;
        }

        for (let nearby = cursor + 1; nearby <= cursor + 3 && nearby + 1 < words.length; nearby++) {
            if (heard[i] === words[nearby].key && heard[i + 1] === words[nearby + 1].key) {
                cursor = nearby + 2;
                i++;
                break;
            }
        }
    }

    while (cursor < words.length && !words[cursor].key) cursor++;
    return cursor;
}

function listen() {
    const session = new SpeechRecognition();
    microphone = session;
    session.lang = "en-IN";
    session.continuous = true;
    session.interimResults = true;
    const startPosition = position;
    const startBookmark = lastSpoken;
    let confirmedPosition = startPosition;
    let confirmedResults = 0;
    let heardSpeech = false;

    session.onstart = function () {
        if (microphone === session) statusText.textContent = "Listening…";
    };

    session.onresult = function (event) {
        if (microphone !== session) return;
        heardSpeech = true;
        let previewPosition = confirmedPosition;

        // Interim results may change. Match them again from the last final result.
        for (let i = confirmedResults; i < event.results.length; i++) {
            const result = event.results[i];
            previewPosition = matchTranscript(result[0].transcript, previewPosition);
            if (result.isFinal) {
                confirmedPosition = previewPosition;
                confirmedResults = i + 1;
            }
        }
        const updatedBookmark = previewPosition > startPosition ? previewPosition - 1 : startBookmark;
        if (position !== previewPosition || lastSpoken !== updatedBookmark) {
            position = previewPosition;
            lastSpoken = updatedBookmark;
            updateReader();
        }
        if (confirmedPosition === words.length) stopPlayback("Reached the end of the notes");
    };

    session.onerror = function (event) {
        if (microphone !== session) return;
        if (event.error === "no-speech") {
            stopPlayback("No speech heard. Start listening to try again.");
        } else {
            stopPlayback("Voice tracking unavailable. Check microphone access or choose Auto scroll.");
        }
    };

    session.onend = function () {
        if (microphone !== session) return;
        microphone = null;
        if (heardSpeech && playing) {
            statusText.textContent = "Reconnecting microphone…";
            timer = setTimeout(listen, 200);
        } else {
            stopPlayback("Listening ended. Start again to continue.");
        }
    };

    try {
        statusText.textContent = "Waiting for microphone…";
        session.start();
    } catch {
        stopPlayback("Could not start the microphone. Try Auto scroll.");
    }
}

function togglePlayback() {
    if (playing) {
        stopPlayback("Paused");
    } else {
        startPlayback();
    }
}

function moveLine(amount) {
    const currentWord = words[position] || words[words.length - 1];
    if (!currentWord) return;
    const lineIndex = lines.indexOf(currentWord.line) + amount;
    if (lines[lineIndex]) moveTo(lines[lineIndex].start);
}

function setFocusMode(on) {
    document.body.classList.toggle("focused", on);
    for (const panel of panelsOutsideDeck) panel.inert = on;
    focusButton.setAttribute("aria-pressed", String(on));
    focusButton.textContent = on ? "Exit focus mode" : "⛶ Focus mode";
    updateReader();
}

scriptInput.addEventListener("input", updateEditorCount);
scriptForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!normalize(scriptInput.value)) {
        statusText.textContent = "Enter meeting notes first.";
        scriptInput.focus();
        return;
    }
    loadScript(scriptInput.value);
});

document.querySelector("#example").addEventListener("click", function () {
    loadScript(example);
});

mode.addEventListener("change", function () {
    stopPlayback("Mode changed");
    updateMode();
});

speed.addEventListener("input", function () {
    document.querySelector("#speed-value").textContent = speed.value + " wpm";
    if (playing && mode.value === "auto") {
        clearTimeout(timer);
        queueNextWord();
    }
});

size.addEventListener("input", function () {
    deck.style.setProperty("--reading-size", size.value + "px");
    document.querySelector("#size-value").textContent = size.value + " px";
    updateReader();
});

playButton.addEventListener("click", togglePlayback);
previousButton.addEventListener("click", function () { moveLine(-1); });
nextButton.addEventListener("click", function () { moveLine(1); });
restartButton.addEventListener("click", function () {
    lastSpoken = -1;
    moveTo(0, "Ready at the start");
});
returnButton.addEventListener("click", function () {
    if (lastSpoken < 0) return;
    moveTo(lastSpoken + 1, "Paused at your bookmark");
    centerWord(words[lastSpoken]);
});
focusButton.addEventListener("click", function () {
    setFocusMode(!document.body.classList.contains("focused"));
});

scriptLines.addEventListener("click", function (event) {
    const word = event.target.closest(".word");
    if (word) moveTo(Number(word.dataset.index));
});

window.addEventListener("resize", updateReader);
window.addEventListener("pagehide", saveScript);
document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && document.body.classList.contains("focused")) {
        setFocusMode(false);
        focusButton.focus();
    }

    if (event.code === "Space" && !event.repeat &&
        !event.target.closest("textarea, input, select, button, a")) {
        event.preventDefault();
        togglePlayback();
    }
});
