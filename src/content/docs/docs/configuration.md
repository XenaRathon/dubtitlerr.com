---
title: Configuration
description: Where DubTitlerr's settings live, and where every variable is documented.
---

Every setting the pipeline reads is listed in the web UI under **Settings**, in nine categories: General, Library, Transcription, Glossary, Repair, Connections, Output, Schedule and Connect. The first wave of settings is editable in place. A change that needs a restart offers **Restart Now** (a soft stop that finishes the episode in flight) or **Restart Later**.

Under **Connections** you register named LLM endpoints (llama.cpp, Ollama or any OpenAI-compatible API) with write-only keys, test them, and assign them per pipeline stage.

Since 0.4.1, `PUBLISH_GATE` sets what happens when a finished subtitle fails the publish gate's checks before delivery. `report` (the default) logs and records the findings and delivers anyway, `enforce` refuses to deliver a failing subtitle, and `off` skips the check. Each numeric limit has its own `PUBLISH_GATE_*` variable, except the latest allowed first cue (290 seconds), which is fixed. Set the gate and its thresholds in the container environment; the Settings page lists them read-only. The thresholds are values from the SaxxyToo fork, not yet tuned on our library, so run `report` first. The [Reference](https://github.com/XenaRathon/DubTitlerr/wiki/Reference#publish-gate) lists the thresholds and their defaults.

Since 0.5.0, `ASR_BACKEND=gemini` is a third, opt-in choice, and it is never the default. **It sends your episode audio to Google**, at about $0.07 per 22-minute episode at the paid-tier list price. You give it a key in `GEMINI_API_KEY` (or name another variable with `ASR_API_KEY_ENV`) and a short speech clip in `ASR_PROVIDER_TEST_CLIP`. `ASR_MONTHLY_LIMIT_USD` (default $5.00, `0` turns it off) refuses a request that would take the month over it. A failed hosted call writes no subtitle, and `ASR_FALLBACK_TO_LOCAL=1` (off by default) transcribes with local faster-whisper instead. The wiki's [Use Gemini as the speech model](https://github.com/XenaRathon/DubTitlerr/wiki/How-To-Guides#use-gemini-as-the-speech-model) walks through it.

Since 0.4.3, two optional switches cover unusual setups, and both are off by default. `ASR_BACKEND=audiocpp` switches transcription to the experimental audio.cpp backend (Cohere Transcribe 2). You supply the `audiocpp_cli` binary and a GGUF model, and without the switch transcription stays on faster-whisper `large-v3-turbo`. `FFMPEG_SSH=1` runs `ffmpeg` on the machine that holds your files, for a library on a slow sshfs mount. It is not part of the Docker image's tested setup. The README's [ASR backend](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.8/README.md#asr-backend) and [Remote ffmpeg over SSH](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.8/README.md#remote-ffmpeg-over-ssh) sections list the related variables.

Since 0.5.3, you can switch two stages off. Both are on by default, and both are admin-only toggles in Settings that apply from the next show or merge pass. With `VERIFY` off, the per-show glossary check is skipped and unchecked names stay pending for a later run; arc tagging has its own switch. With `REPAIR` off, episodes are held before repair, signs and mux, so nothing is delivered for them until you turn it back on. The log counts the held episodes.

When the fansub font is reused (`DUB_FANSUB_FONT`), `DUB_FANSUB_LOOK` (on by default) also carries over the fansub's bold, italic and scaled font size. `DUB_FANSUB_LOOK=0` keeps the default `Dubtitles` look and still picks the fansub font. The Settings page lists it read-only, so set it in the `environment:` block of `compose.yaml`. You can set `VERIFY` and `REPAIR` there too, but a value saved in Settings wins over the line in the file. Since 0.5.7, the supplied `compose.yaml` has a commented line for each of the three. A line in `.env` alone does not reach the container.

Since 0.5.3, `OUTPUT_ROOT` can be a separate folder tree or disk, not only another branch of the same pooled filesystem as your media. Built subtitles and the pipeline's JSON files go to the matching folder under it. The video, the `.dubtitles.done` stamp, the `.dubtitles.fail` marker, mux backups and the delivered subtitle in sidecar mode stay beside the video. If you already use a separate tree, read [the upgrade steps](https://dubtitlerr.com/docs/whats-new/#before-you-upgrade) first.

Since 0.5.4, the supplied `compose.yaml` sets `stop_grace_period: 15m`, so a stop or restart lets the episode in flight finish. Without it Docker allows 10 seconds, and an episode cut off that way can be left with a `.dubtitles.fail` marker that skips it permanently. If you downloaded `compose.yaml` before 0.5.4, or run your own compose file, add the line under the `dubtitlerr` service. Pulling a new image does not change your compose file.

Since 0.5.5, the review server's `REQUESTS_DIR` and `SCHEDULE_FILE` default to `$CONFIG_DIR/requests` and `$CONFIG_DIR/schedule.json`, the same places the pipeline uses, and an empty value counts as unset. If your `CONFIG_DIR` is `/config`, nothing changes. Otherwise, files already under `/config` are not moved: check the schedule on the Runs page and save it again.

Since 0.5.5, a per-show glossary can carry an optional `exact_only` list: names that are never a fuzzy or phonetic correction target. The new names in the shipped glossaries are exact-match only, and a glossary already in your config volume does not pick them up by itself.

Since 0.5.6, the Glossary page can [flag a wrong shared-glossary entry](https://github.com/XenaRathon/DubTitlerr/wiki/How-To-Guides#flag-a-wrong-shared-glossary-entry). Flags are kept in `GLOSSARY_DIR/.flagged/`, so keep that folder when you move or back up your glossaries. `CONTRIBUTE_URL` is the address of a submission intake. It is empty by default, so nothing is offered or sent, and no public intake is running yet.

Since 0.5.7, the glossary miner keeps what it read from each episode in `GLOSSARY_DIR/.mined/`, so a run request for one episode or season reads only videos that are new or changed. After the update, each show is still read in full once. You can delete that folder, and the next mine reads the videos again.

Since 0.5.8, the pipeline and the review page skip recycle folders, extras folders and hidden folders, except a hidden folder with a `{tvdb-N}` tag, which is a show. A show you request is still processed, but the review page does not list one in a hidden folder without the tag. The [folder rules in the reference](https://github.com/XenaRathon/DubTitlerr/wiki/Reference#paths-and-roots) have the details.

The full reference, with every environment variable and its default, lives in the wiki for now:

- [Reference](https://github.com/XenaRathon/DubTitlerr/wiki/Reference): every variable, glossary field, sidecar, stage outcome and route.
- [How-to guides](https://github.com/XenaRathon/DubTitlerr/wiki/How-To-Guides): one recipe per problem.
- [Why it works this way](https://github.com/XenaRathon/DubTitlerr/wiki/Why-It-Works-This-Way): the reasoning behind the guards, queues and defaults.
