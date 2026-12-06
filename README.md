# CueDeck

**A voice-following teleprompter for meetings and presentations.**

You pause for a question during a meeting. When it’s your turn to speak again, CueDeck shows the last word it matched in gold and underlines the next word. If you’ve scrolled away, click **Return to word** to bring your bookmark back into view.

Built with HTML, CSS, and vanilla JavaScript. Open it directly in your browser. No installation or build step is required.

## Quick start

1. Download and extract the project ZIP, or download the source files from this repository.
2. Keep `index.html`, `style.css`, and `script.js` in the same folder, then open `index.html` in your browser.
3. Paste your meeting notes and select **Load notes**, or select **Use example** to try the demo below.

## Try the bookmark in 30 seconds

1. Select **Use example**, choose **Follow my voice**, then select **Start listening** and allow microphone access.
2. Read “Welcome. Good morning everyone.” The reader highlights **everyone** in gold once it matches the phrase, and underlines **Let’s**.
3. Select **Pause**, then click **Next steps** in the agenda. The last-word bookmark still shows **everyone**.
4. Select **Return to word**, start listening again, and pick up at **Let’s**.

## Format your meeting notes

Use `#` headings to build a clickable agenda. Add bullets or numbered points to keep your talking points easy to scan.

```text
# Welcome
Good morning everyone. Let's start with a quick update.

# Progress update
- The first design is ready.
- This week we'll test it with three volunteers.

# Next steps
1. Share your feedback before Thursday.
2. Bring one suggestion to our next meeting.
```

## Reading controls

| Control | What it does |
| --- | --- |
| Follow my voice | Advances as your words match the script. |
| Auto scroll | Advances at the speed you set in words per minute. |
| Click a word or use Previous line / Next line | Change where reading resumes. |
| Space | Play or pause when focus is on the reader. |
| Focus mode / Esc | Expand the reader or return to the editor. |
| Restart | Clear the bookmark and return to the start of the notes. |

CueDeck saves the loaded notes, current position, and last-word bookmark in your browser so you can resume after a refresh.

## How it works

JavaScript turns each word into a separate element so it can highlight one word at a time. The browser’s speech recognition feature provides partial and final transcripts. CueDeck compares those transcripts with the next few words in the notes, ignoring case and punctuation. It keeps two separate positions so browsing the agenda or using Auto scroll preserves the last word matched by voice.

## Troubleshooting

- **Follow my voice is unavailable.** Use **Auto scroll** if your browser doesn’t support speech recognition or you prefer to keep the microphone off.
- **The highlight gets stuck.** Click the word where you want to resume, then select **Start listening** again. Recognition can lag or miss words.
- **The microphone doesn’t start.** Check your browser’s microphone permission. Your browser may process speech online.

## Project files

| File | Role |
| --- | --- |
| `index.html` | Notes editor, agenda, reader, and playback controls |
| `style.css` | Responsive layout, focus mode, and word highlights |
| `script.js` | Notes formatting, speech matching, playback, and browser storage |
