---
title: Getting started
description: Install DubTitlerr with Docker Compose, create the admin account, and point it at a repair model.
---

DubTitlerr runs as one long-lived container that watches your anime library. For every show with an English dub it transcribes the dub, fixes names from a per-show glossary, repairs weak lines where the show's own English subtitles give it something to anchor on, merges the signs and songs, and saves the result beside the video as a subtitle file. Your video is not rewritten unless you set `OUTPUT_MODE=mux`, which embeds the result as a default **Dubtitles** track.

## Host requirements

- An NVIDIA GPU with CUDA for transcription. 6 GB is enough for either Whisper model at the default `int8`.
- Docker with the NVIDIA container runtime. Install [nvidia-container-toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/) on the host, or transcription falls back to CPU.
- An OpenAI-compatible endpoint for repair: llama.cpp serving `qwen3-4b-instruct` is the default, or use a hosted API with a key. A hosted API receives the lines it repairs.
- Everything else (ffmpeg, Python packages) is baked into the image.

:::caution[Upgrading from 0.3.0 with a muxed library]
0.4.0 saves subtitles beside the video by default instead of muxing them in. **If your library relies on muxed subtitles, set `OUTPUT_MODE=mux` before you upgrade.** A muxed library also re-muxes every video once, keeps a hidden backup of each original for 14 days (about twice the disk for those files), and no longer keeps Dutch tracks by default. That re-mux strips Dutch from every muxed video, so set `KEEP_LANGS` first if you want those tracks. The exact steps are in [Upgrading from 0.3.0](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.8/README.md#upgrading-from-030); see also [what's new](https://dubtitlerr.com/docs/whats-new/).
:::

:::caution[Beta]
DubTitlerr is in beta. Version stamps may be invalidated without notice, so pin your image tag (for example `ghcr.io/xenarathon/dubtitlerr:v0.5.8`) instead of `:latest`.
:::

## Quickstart

```sh
curl -LO https://raw.githubusercontent.com/XenaRathon/DubTitlerr/main/compose.yaml
curl -L -o .env https://raw.githubusercontent.com/XenaRathon/DubTitlerr/main/.env.example
# edit .env: MEDIA_ROOT, ANIME_ROOT, and pin DUBTITLERR_TAG=v0.5.8
docker compose up -d
```

Then open `http://<host>:8842/review/setup` to create the admin account. Finished subtitles appear beside each video as `<video name>.eng.dubtitles.ass` (or `.srt` when there are no signs); your video files are not rewritten unless you set `OUTPUT_MODE=mux`.

`:latest` follows the project's releases, which land about nightly, so a restart can pull a newer version. To stay on one version, set `DUBTITLERR_TAG=v0.5.8` in `.env` (the variable `compose.yaml` reads; it defaults to `latest`).

Repair also needs a model endpoint, either one you run or a hosted API. The full setup, from model server to your first subtitled show, is in the wiki's [Your first show](https://github.com/XenaRathon/DubTitlerr/wiki/Your-First-Show).

Image tags to pin are listed under [Releases](https://github.com/XenaRathon/DubTitlerr/releases).

## Key environment variables

| Variable       | Default       | What it does                                                                                               |
| -------------- | ------------- | ---------------------------------------------------------------------------------------------------------- |
| `OUTPUT_MODE`  | `sidecar`     | Saves the subtitle beside the video as `.eng.dubtitles.ass`; set `mux` to embed it in the file instead.    |
| `PUBLISH_GATE` | `report`      | Logs coverage and name checks before delivery; `enforce` blocks a failing delivery, `off` skips the check. |
| `KEEP_LANGS`   | `eng,en,und,` | Tracks kept when `OUTPUT_MODE=mux` remuxes a file.                                                         |

Every setting the pipeline reads is listed under **Settings** in the web UI; the full reference lives in the wiki.

## Explore the docs

- [Configuration](https://dubtitlerr.com/docs/configuration/): where settings live, the publish gate, and the opt-in switches.
- [What's new](https://dubtitlerr.com/docs/whats-new/): 0.5.8, 0.5.7, 0.5.6, 0.5.5, 0.5.4, 0.5.3, 0.5.2, 0.5.1, 0.5.0, 0.4.8, 0.4.7, 0.4.6, 0.4.5, 0.4.4, 0.4.3, 0.4.2, 0.4.1 and the 0.4.0 upgrade notes.
- [Links](https://dubtitlerr.com/docs/links/): source, releases, container image and wiki.

## Reporting a problem

Open an issue and pick a form: [bug report or feature request](https://github.com/XenaRathon/DubTitlerr/issues/new/choose). Usage questions belong here on the docs site.

DubTitlerr is for media you own, for personal viewing.
