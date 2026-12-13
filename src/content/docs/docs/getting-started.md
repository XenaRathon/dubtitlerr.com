---
title: Getting started
description: Install DubTitlerr with Docker Compose, create the admin account, and point it at a repair model.
---

DubTitlerr runs as one long-lived container that watches your anime library. For every show with an English dub it transcribes the dub, fixes names from a per-show glossary, repairs weak lines where the show's own English subtitles give it something to anchor on, merges the signs and songs, and muxes the result into the file as a default **Dubtitles** track.

:::caution[Beta]
DubTitlerr is in beta. Version stamps may be invalidated without notice, so pin your image tag (for example `ghcr.io/xenarathon/dubtitlerr:v0.3.0`) instead of `:latest`.
:::

## Requirements

- An NVIDIA GPU with CUDA for transcription. 6 GB is enough for either Whisper model at the default `int8`.
- Docker with the NVIDIA container runtime. Install [nvidia-container-toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/) on the host, or transcription falls back to CPU.
- An OpenAI-compatible endpoint for repair: llama.cpp serving `qwen3-4b-instruct` is the default, or use a hosted API with a key. A hosted API receives the lines it repairs.
- Everything else (ffmpeg, Python packages) is baked into the image.

## Quickstart

```sh
curl -LO https://raw.githubusercontent.com/XenaRathon/DubTitlerr/main/compose.yaml
curl -L -o .env https://raw.githubusercontent.com/XenaRathon/DubTitlerr/main/.env.example
# edit .env: MEDIA_ROOT, ANIME_ROOT, and pin DUBTITLERR_TAG=v0.3.0
docker compose up -d
```

Then open `http://<host>:8842/review/setup` to create the admin account.

Repair also needs a model endpoint, either one you run or a hosted API. The full setup, from model server to your first muxed show, is in the wiki's [Your first show](https://github.com/XenaRathon/DubTitlerr/wiki/Your-First-Show).

Image tags to pin are listed under [Releases](https://github.com/XenaRathon/DubTitlerr/releases).

DubTitlerr is for media you own, for personal viewing. It does not fetch, host or distribute video, audio or subtitles.
