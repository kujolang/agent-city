# Agent City · See what your agents actually did

[Watch the film](https://kujo-agent-city-a544cbf.devio-digital.workers.dev/) · [Transcript](transcript.txt) · [Selected mission data](proof.json)

A coder builds a release notes tool. A separate agent reviews the code, then the checker and Workcell host verify it. The player lets viewers compare the original input, review and output.

## What appears on screen

The city footage comes from the [recorded mission](../../evidence/reviewed-release-tool/README.md) on October 8, 2026. Excerpts from the original game-only MP4 are shown in their original colors. They follow the coder and checker. The review scene uses the saved static assessment and an animated dossier. The city reflects observed activity and can show a visit after the underlying work completes. The exported file and the execution record establish the outcome.

## Verify

Run `node replay.mjs` here with Node and Kujo 1.11.0 installed. It reads the saved mission and review, copies the agent-written Kujo tool and input into a temporary directory, and runs the documented interpreter command. It checks the 97-byte file against the recorded release notes and checks printed output separately. The temporary files are removed automatically. This replays the tool without launching a model or recreating the original mission.

Run `node check.mjs` with FFmpeg and ffprobe to verify the replay, video streams, captions and transcript. Only use `node replay.mjs --record` to deliberately refresh the selected evidence.

## Production

The design pairs pixel transitions and the [Agent City hero](https://kujolang.ai/images/agent-city-live-run-9fe5e26eea52.webp) with the [GalleyPack Bloodshot casefile](https://github.com/kujolang/galleypack/tree/main/media/galleypack). Departure Mono and the full Kujo mark follow the website. Ten ElevenLabs Siren v4 cues sit over an original Sound instrumental.

Run `npm ci` in this folder and `bash render.sh preview` for stills. Restore the private takes directory for a full render. For paid speech regeneration copy script.json to voice.json and run `node narrate.mjs --allow-tts`. Finish with `bash render.sh` and `node check.mjs`. Authenticated publication uses `bash share/deploy.sh`.
