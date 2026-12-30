# Everything Accounted For

A browser mystery that plays out on an office computer, with your own phone as part of the story.

- `public/` the game (built by `python3 build.py path/to/game`)
- `src/worker.js` the server: character replies, voices, speech to text, and the link between computer and phone
- `wrangler.jsonc` settings, including the daily limits

## Put it online
1. In Cloudflare: Workers & Pages, Create application, GitHub, pick this repository, Save and Deploy.
2. In the new Worker's Settings, add the secrets `ANTHROPIC_API_KEY` (character replies) and, if wanted, `ELEVENLABS_API_KEY` (live speech in the same voices as the recordings). Without the first, characters use scripted lines. Without the second, live speech uses Cloudflare's voices.

## Limits
`ASKS_PER_DAY`, `VOICES_PER_DAY` and the per-person versions in `wrangler.jsonc`. When a limit is reached the game carries on with scripted lines and the browser's own voice.
