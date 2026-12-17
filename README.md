# YouTube Insights

Paste a YouTube link and read what matters in about a minute: the main point, a summary, the key moments, and what viewers say in the comments.

You can also download the result as PDF or Markdown, ask questions about the video, and reopen past videos from the main page.

It runs on your own Windows PC and uses your own Claude account.

## Setup

You only do this once.

**1. Install the three tools it needs.** Open PowerShell and run these one at a time:

```powershell
winget install -e --id OpenJS.NodeJS.LTS
```

```powershell
winget install -e --id astral-sh.uv
```

```powershell
winget install -e --id Anthropic.ClaudeCode
```

Already have one? Skip it. Node.js must be version 24 or newer. You don't need to install Python.

**2. Sign in to Claude.** Close PowerShell, open it again, and run:

```powershell
claude
```

Follow the steps to sign in, then close the window. You need a Claude account that includes Claude Code.

**3. Get the app.** On this page, click **Code**, then **Download ZIP**. Right-click the downloaded file and choose **Extract All**.

**4. Start it.** Open the extracted folder and double-click `start.bat`. The first start takes a few minutes because it downloads what it needs. Your browser then opens the app.

If Windows shows a warning about `start.bat`, click **More info**, then **Run anyway**.

## Using it

- Double-click `start.bat` each time, and keep its window open while you use the app. Close the window to stop.
- If the browser doesn't open by itself, go to http://127.0.0.1:3210.
- Each video and each chat question counts toward your Claude plan.
- Videos without captions take longer. The first one also downloads a speech model of about 500 MB.

## Your data

- Saved videos stay on your PC, in `.youtube-insights\videos.db` inside your user folder. Nobody else who uses the app can see them.
- The transcript, the comments and your questions are sent to Claude through your account.

## If something goes wrong

| What you see | What to do |
|---|---|
| `npm`, `uv` or `claude` is not recognized, or "Is it installed?" | Repeat step 1, then restart your PC. |
| Claude could not answer, or the analysis fails every time | Run `claude` in PowerShell and check that you're signed in and have usage left. |
| The page says it can't be reached | Check that the `start.bat` window is still open, then refresh. |
| The PDF needs Microsoft Edge | Install Microsoft Edge. |

For anything else, look at the `start.bat` window: it shows the details of the error.

## Updating

Download the new version into a new folder and start it from there. Your saved videos are kept.
