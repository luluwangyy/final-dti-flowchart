# Flow

Flow helps people understand creative JavaScript by placing the source code, live output, and a clickable structural flowchart in one workspace.

[Open the live demo](https://luluwangyy.github.io/final-dti-flowchart/)

## What you can do

- See when each part of a sketch runs: once, on every frame, or when something happens.
- Select a flowchart step to read what it does and highlight its code. Click a line of code to find its step.
- Drag a slider to change one value in a step. The code marks the value and the preview responds.
- Paste your own JavaScript, HTML, and CSS and get a flowchart without AI.
- Improve that flowchart with AI, using the demo password or your own OpenAI API key.
- Switch between dark and light mode. Flow starts in dark mode and remembers your choice.

## Use your own code

1. Choose **Your own code** in the menu at the top.
2. Paste your code into the JavaScript, HTML, and CSS tabs.
3. Select **Run**, or press Ctrl or Command + Enter.
4. To get clearer steps, select **Improve with AI**. This sends your code to OpenAI. The button only appears when an AI server is set up, so the live demo does not show it.

## Run locally

### Requirements

- Node.js 20 or newer
- npm
- An OpenAI API key if you want to improve flowcharts with AI

### Install the server

```bash
cd server
npm install
```

Create `server/.env`:

```dotenv
OPENAI_API_KEY=your_openai_api_key
DEMO_PASSWORD=choose_a_demo_password
CLIENT_ORIGIN=http://localhost:3000
HOST=127.0.0.1
PORT=5050
DEMO_TRIAL_LIMIT=5
```

Start the API:

```bash
node index.js
```

### Install the client

In a second terminal:

```bash
cd client
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

## Configuration

| Variable | Location | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | Server | OpenAI credential used for demo requests |
| `DEMO_PASSWORD` | Server | Password that unlocks limited demo requests |
| `DEMO_TRIAL_LIMIT` | Server | Daily demo-request allowance per client address |
| `CLIENT_ORIGIN` | Server | Comma-separated origins allowed by CORS |
| `HOST` | Server | Address used by the Express server |
| `PORT` | Server | API port; defaults to `5050` |
| `REACT_APP_API_URL` | Client build | Public URL of the deployed Flow API |

## Deployment

The GitHub Pages workflow publishes the React client from the `codex/live-demo-release` branch. The included examples are fully functional in this static deployment.

Custom AI generation requires the Express server to be deployed separately over HTTPS. Add its public URL as a GitHub Actions repository variable named `REACT_APP_API_URL`, set `CLIENT_ORIGIN` on the server to `https://luluwangyy.github.io`, and redeploy the Pages workflow. Until then, the published site hides **Improve with AI**.

Never place `OPENAI_API_KEY` or `DEMO_PASSWORD` in the client, this repository, or a GitHub Actions variable exposed to the browser. Store both as secrets on the backend host.

## Project structure

```text
final-dti-flowchart/
├── client/             React interface, CodeMirror editor, previews, and flowcharts
├── server/             Express API and OpenAI integration
├── .github/workflows/  GitHub Pages deployment
└── README.md
```

## Technology

- React 18
- CodeMirror 5
- Mermaid 11 (reads the flowcharts that the AI service returns)
- Express 4
- OpenAI Node SDK

## Security notes

- Flowcharts for the examples and for pasted code are made in the browser and do not transmit code. Only **Improve with AI** does.
- Personal API keys are kept in browser memory for the current page session and are sent only to the configured Flow API.
- Demo credentials and the creator's OpenAI key remain on the server.
- `server/.env` and build artifacts are excluded from Git.
