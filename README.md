# AI FITYSTYLE

**Discover Your Style. Wear Your Confidence.**

This project keeps its original React/Vite frontend and TypeScript/Express API so the existing screens, Firebase integration, Gemini-powered features and virtual try-on routes are preserved. A Python Flask entry point has been added for users who want to start the site with `python app.py`.

## Run on Windows (recommended)

1. Install **Python 3.10+** and **Node.js 20+** (npm is included with Node.js).
2. Extract the ZIP and open the extracted folder in VS Code.
3. Open Terminal in that folder.
4. Run `START_WINDOWS.bat`, or run the commands below manually.

## Run manually

```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
npm install
python app.py
```

Open **http://127.0.0.1:5000**. Keep the terminal open while using the website. Press `Ctrl+C` to stop it.

`python app.py` starts the Flask gateway on port 5000 and the existing Express/Vite application privately on port 3001. This is a Python launch entry point, not a complete rewrite of the existing TypeScript AI backend. Node.js and the npm dependencies are still required for the original React and AI functionality.

## AI and Firebase configuration

1. Copy `.env.example` to `.env`.
2. Add your own Gemini API key to `GEMINI_API_KEY` (do not share or commit this key).
3. Configure the Firebase project using the existing `firebase-applet-config.json`, Firebase console settings, and `firestore.rules` as applicable.
4. `VTON_PROVIDER_URL` and `VTON_API_KEY` are optional. Real pixel-level virtual try-on requires a compatible external GPU worker; without it, only the supported evaluation/workflow features are available.

Never publish `.env`, private keys, user photos, or private user data.

## Original development commands

- `npm run dev` — starts the original Express + Vite app directly on port 3000.
- `npm run build` — builds the Vite client bundle.
- `npm run lint` — TypeScript check.

## Troubleshooting

- If `npm install` fails, check internet access and run it again in the project folder.
- If port 5000 is busy, close the other app using it or set `PORT=5001` before running `python app.py`.
- If the backend does not start, check that Node.js 20+ is installed and `npm install` completed successfully.
