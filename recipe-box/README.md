# The Recipe Box

A recipe display app with a real backend:
- **Express** server (Node.js)
- **Groq** AI Chef — the API key lives only in the server's `.env`, never in the browser
- A small **JSON-file database** (`data/db.json`, via `lowdb`) that stores recipes only when the user clicks **Save**
- A search bar with **live suggestions** — matching existing recipes as you type, plus an "Ask the AI Chef" option when nothing matches

## Project structure
```
recipe-box/
  server.js          → Express server, Groq proxy, database routes
  package.json
  .env.example        → copy to .env and add your key
  data/
    db.json           → the database file (created automatically)
  public/
    index.html         → the whole frontend (HTML+CSS+JS)
```

## Setup

1. **Install Node.js** (v18 or newer — this uses the built-in `fetch`) if you don't already have it: https://nodejs.org

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Add your Groq API key**
   - Get a free key at https://console.groq.com/keys
   - Copy `.env.example` to `.env`
   - Paste your key in: `GROQ_API_KEY=gsk_...`

4. **Start the server**
   ```bash
   npm start
   ```

5. **Open the app**
   Go to http://localhost:3000 in your browser.

## How it works

- **Search bar**: type a few letters of a recipe name (e.g. "poha") to jump straight to it. Type something not in the box (e.g. "chicken biryani") and pick **"Ask the AI Chef for..."** from the dropdown, or just press Enter.
- **AI Chef**: the frontend calls `POST /api/ask` on your own server. The server (not the browser) calls Groq using the key from `.env`, and sends back a structured recipe. Nothing is saved yet at this point — it's shown as a preview with a green "AI-generated — not saved yet" tag.
- **Saving**: the preview has **Save to my recipes** and **Discard** buttons. Only clicking Save writes the recipe into `data/db.json` via `POST /api/recipes`. From then on, it shows up in its category tab with an **AI** badge and a small delete (✕) button.
- **Database**: `data/db.json` is a real file on disk that persists across restarts. Open it in VS Code any time to see exactly what's stored.

## For your presentation

Good things to point out to evaluators:
- The Groq key never reaches the browser — check the Network tab in dev tools, only `/api/ask` is called, never `groq.com` directly.
- Show `data/db.json` empty, save a recipe from the AI Chef, then show the file again with the new entry.
- Delete a saved recipe and show it disappear from both the UI and the file.
