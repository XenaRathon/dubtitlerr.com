---
title: Configuration
description: Where DubTitlerr's settings live, and where every variable is documented.
---

Every setting the pipeline reads is listed in the web UI under **Settings**, in nine categories: General, Library, Transcription, Glossary, Repair, Connections, Output, Schedule and Connect. The first wave of settings is editable in place. A change that needs a restart offers **Restart Now** (a soft stop that finishes the episode in flight) or **Restart Later**.

Under **Connections** you register named LLM endpoints (llama.cpp, Ollama or any OpenAI-compatible API) with write-only keys, test them, and assign them per pipeline stage.

The full reference, with every environment variable and its default, lives in the wiki for now:

- [Reference](https://github.com/XenaRathon/DubTitlerr/wiki/Reference): every variable, glossary field, sidecar, stage outcome and route.
- [How-to guides](https://github.com/XenaRathon/DubTitlerr/wiki/How-To-Guides): one recipe per problem.
- [Why it works this way](https://github.com/XenaRathon/DubTitlerr/wiki/Why-It-Works-This-Way): the reasoning behind the guards, queues and defaults.
