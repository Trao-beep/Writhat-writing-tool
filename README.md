# Writhat — Research Writing Tool

A browser-based academic writing platform with rich-text editing, LaTeX equations, citation management, AI writing analysis, and PDF summarization.

---

## Features

- **Rich text editor** — bold, italic, underline, highlight, font controls, lists, block quotes
- **LaTeX equation editor** — inline and display equations with a symbol palette (MathJax rendered)
- **Citation manager** — search papers by title/author or DOI via CrossRef, format in APA / MLA / Chicago / IEEE
- **AI writing assistant** — analyzes for passive voice, clarity, academic tone, wordiness, weak language (powered by Claude)
- **PDF summarizer** — drag-and-drop PDF upload, AI-generated summary, insert as citation
- **Document storage** — documents save locally in the browser (localStorage), persist across sessions
- **Document directory** — list, open, and delete saved documents
- **Export** — plain text, HTML, PDF (print), LaTeX, BibTeX

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Vanilla JS (ES modules), HTML, CSS |
| Storage | localStorage (no account needed) |
| Backend | Firebase Cloud Functions (Node.js) |
| AI | Anthropic Claude API (`claude-haiku-4-5`) |
| Equations | MathJax |
| PDF parsing | PDF.js |
| Citations | CrossRef API (no key required) |

---

## Prerequisites

- [Node.js 18+](https://nodejs.org/)
- [Java 21+](https://www.oracle.com/java/technologies/downloads/#java21) (required for Firebase emulators)
- [Firebase CLI](https://firebase.google.com/docs/cli): `npm install -g firebase-tools`
- An [Anthropic API key](https://console.anthropic.com/) for AI features

---

## Setup

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/writhatz.git
cd writhatz
```

### 2. Install function dependencies

```bash
cd functions
npm install
cd ..
```

### 3. Configure your Anthropic API key

```bash
cp functions/.env.example functions/.env
```

Edit `functions/.env` and add your key:

```
ANTHROPIC_API_KEY=your-key-here
```

### 4. Log in to Firebase and start the emulators

```bash
firebase login
firebase emulators:start
```

Open **http://localhost:5000** in your browser — no account or sign-in required.

| Service | URL |
|---|---|
| App | http://localhost:5000 |
| Emulator UI | http://localhost:4000 |
| Functions | http://localhost:5001 |

---

## Project Structure

```
writhatz/
├── index.html                       # Home / dashboard
├── editor.html                      # Main writing interface
├── directory.html                   # Document list
├── auth.html                        # Auth page (reference)
├── style.css                        # Global styles
├── js/
│   ├── firebase-init.js             # Firebase setup + localStorage document manager
│   ├── editor.js                    # Core editor logic
│   ├── ai-writing-assistant.js      # Claude writing analysis
│   ├── citation-manager.js          # CrossRef search + citation formatting
│   ├── pdf-summarizer.js            # PDF extraction + AI summary
│   └── export-manager.js            # Export to text/HTML/PDF/LaTeX/BibTeX
├── functions/
│   ├── index.js                     # Cloud Function: analyzeWriting
│   ├── package.json
│   └── .env.example                 # API key template
├── firebase.json                    # Emulator + hosting config
└── .firebaserc                      # Firebase project alias
```

---

## Notes

- Documents are saved to **localStorage** — they persist in your browser across sessions but are not synced to the cloud. Each user's browser has its own separate storage.
- AI features (writing assistant and PDF summarizer) require the Firebase emulator running locally with a valid Anthropic API key.
- The `functions/.env` file is gitignored and must be created manually from `.env.example`.
