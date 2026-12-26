---
title: Configuration
description: Where DubTitlerr's settings live, and where every variable is documented.
---

Every setting the pipeline reads is listed in the web UI under **Settings**, in nine categories: General, Library, Transcription, Glossary, Repair, Connections, Output, Schedule and Connect. The first wave of settings is editable in place. A change that needs a restart offers **Restart Now** (a soft stop that finishes the episode in flight) or **Restart Later**.

Under **Connections** you register named LLM endpoints (llama.cpp, Ollama or any OpenAI-compatible API) with write-only keys, test them, and assign them per pipeline stage.

Since 0.4.1, `PUBLISH_GATE` sets what happens when a finished subtitle fails the publish gate's checks before delivery. `report` (the default) logs and records the findings and delivers anyway, `enforce` refuses to deliver a failing subtitle, and `off` skips the check. Each numeric limit has its own `PUBLISH_GATE_*` variable, except the latest allowed first cue (290 seconds), which is fixed. Set the gate and its thresholds in the container environment; the Settings page lists them read-only. The thresholds are values from the SaxxyToo fork, not yet tuned on our library, so run `report` first. The [Reference](https://github.com/XenaRathon/DubTitlerr/wiki/Reference#publish-gate) lists the thresholds and their defaults.

Since 0.5.0, `ASR_BACKEND=gemini` is a third, opt-in choice, and it is never the default. **It sends your episode audio to Google**, at about $0.07 per 22-minute episode at the paid-tier list price. You give it a key in `GEMINI_API_KEY` (or name another variable with `ASR_API_KEY_ENV`) and a short speech clip in `ASR_PROVIDER_TEST_CLIP`. `ASR_MONTHLY_LIMIT_USD` (default $5.00, `0` turns it off) refuses a request that would take the month over it. A failed hosted call writes no subtitle, and `ASR_FALLBACK_TO_LOCAL=1` (off by default) transcribes with local faster-whisper instead. The wiki's [Use Gemini as the speech model](https://github.com/XenaRathon/DubTitlerr/wiki/How-To-Guides#use-gemini-as-the-speech-model) walks through it.

Since 0.4.3, two optional switches cover unusual setups, and both are off by default. `ASR_BACKEND=audiocpp` switches transcription to the experimental audio.cpp backend (Cohere Transcribe 2). You supply the `audiocpp_cli` binary and a GGUF model, and without the switch transcription stays on faster-whisper `large-v3-turbo`. `FFMPEG_SSH=1` runs `ffmpeg` on the machine that holds your files, for a library on a slow sshfs mount. It is not part of the Docker image's tested setup. The README's [ASR backend](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.1/README.md#asr-backend) and [Remote ffmpeg over SSH](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.1/README.md#remote-ffmpeg-over-ssh) sections list the related variables.

The full reference, with every environment variable and its default, lives in the wiki for now:

- [Reference](https://github.com/XenaRathon/DubTitlerr/wiki/Reference): every variable, glossary field, sidecar, stage outcome and route.
- [How-to guides](https://github.com/XenaRathon/DubTitlerr/wiki/How-To-Guides): one recipe per problem.
- [Why it works this way](https://github.com/XenaRathon/DubTitlerr/wiki/Why-It-Works-This-Way): the reasoning behind the guards, queues and defaults.
