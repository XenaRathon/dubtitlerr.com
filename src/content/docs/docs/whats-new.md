---
title: What's new
description: DubTitlerr 0.5.8 leaves recycle and hidden folders alone. 0.5.7 reads fewer videos when you request one episode or season, and says when a change was saved but the review page could not refresh. 0.5.6 adds a Flag button for wrong glossary entries, checks more lines for missed names and adds terms to the shipped glossaries. 0.5.5 recovers dialogue the speech model skipped, cleans up subtitle text and keeps a review verdict in its own episode. 0.5.4 lets you review every spoken line and remove a queued request, keeps your working subtitle when a redo fails, and waits for the current episode when stopped. 0.5.3 can make a deleted subtitle again, restores removed lines, lets you switch off verify or repair, and works with a separate OUTPUT_ROOT. 0.5.2 lets your own wording pass the reading-speed check, holds old subtitles instead of delivering them as current after a video replacement, and stops the review server on docker stop. DubTitlerr 0.5.1 keeps your review decisions when an episode is rebuilt and stops the subtitle publisher skipping shows. 0.5.0 adds Gemini as an opt-in hosted speech service with a monthly spending limit, a Remove line verdict on the review page, and a publisher that reaches sidecar episodes. 0.4.8 says why a review save was refused and stops out-of-range word times from failing an episode. 0.4.7 restyles the review web UI to match this site and stops a silent chunk from failing an audio.cpp episode. 0.4.6 sends fewer lines to repair and adds two speech-model bake-off entrants. 0.4.5 added a Scryer webhook receiver beside Sonarr and Radarr and made unknown speech confidence explicit. 0.4.4 added decision-model choices and measured guidance for choosing models. 0.4.3 added two opt-in features, an experimental audio.cpp backend and remote ffmpeg over SSH. 0.4.2 added a glossary audit and stricter wiki fetches. 0.4.1 added an optional publish gate and possessive name fixes. 0.4.0 saved subtitles beside the video by default.
---

0.5.8 is a patch release on 0.5.7. Existing stamps stay valid. If a show folder's name starts with a dot and has no `{tvdb-N}` tag, [add one before you upgrade](#before-you-upgrade-to-058). 0.5.7 has no upgrade steps. Coming from 0.5.4 or earlier with a changed `CONFIG_DIR`, [check your schedule](#before-you-upgrade-to-055) after upgrading. Coming from 0.5.3 or earlier, [add a stop grace period](#before-you-upgrade-to-054) to your compose file first if it has none. 0.5.3 has its own [upgrade notes](#before-you-upgrade) for a separate `OUTPUT_ROOT`. 0.5.2 holds a subtitle beside a replaced video or with a removed stamp rather than delivering it as current. 0.5.0 adds an optional hosted speech service, and 0.4.8, 0.4.7, 0.4.6, 0.4.5, 0.4.4, 0.4.3, 0.4.2 and 0.4.1 are small releases on top of 0.4.0. None needs upgrade steps for a normal install. Episodes already rebuilt on 0.5.0 stay as they are on upgrade; the 0.5.1 section explains how to put your choices back. In 0.5.0 nothing is sent to a hosted service unless you turn Gemini on, but other things do change for everyone, listed in the 0.5.0 section below. The 0.4.0 section below still applies if you are coming from 0.3.0. This page summarizes the changelog ([0.5.8](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.8/CHANGELOG.md#058---2027-01-02), [0.5.7](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.7/CHANGELOG.md#057---2027-01-01), [0.5.6](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.6/CHANGELOG.md#056---2026-12-31), [0.5.5](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.5/CHANGELOG.md#055---2026-12-30), [0.5.4](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.4/CHANGELOG.md#054---2026-12-29), [0.5.3](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.3/CHANGELOG.md#053---2026-12-28), [0.5.2](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.2/CHANGELOG.md#052---2026-12-27), [0.5.1](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.1/CHANGELOG.md#051---2026-12-26), [0.5.0](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.0/CHANGELOG.md#050---2026-12-25), [0.4.8](https://github.com/XenaRathon/DubTitlerr/blob/v0.4.8/CHANGELOG.md#048---2026-12-24), [0.4.7](https://github.com/XenaRathon/DubTitlerr/blob/v0.4.7/CHANGELOG.md#047---2026-12-23), [0.4.6](https://github.com/XenaRathon/DubTitlerr/blob/v0.4.6/CHANGELOG.md#046---2026-12-22), [0.4.5](https://github.com/XenaRathon/DubTitlerr/blob/v0.4.5/CHANGELOG.md#045---2026-12-19), [0.4.4](https://github.com/XenaRathon/DubTitlerr/blob/v0.4.4/CHANGELOG.md#044---2026-12-18), [0.4.3](https://github.com/XenaRathon/DubTitlerr/blob/v0.4.3/CHANGELOG.md#043---2026-12-17), [0.4.2](https://github.com/XenaRathon/DubTitlerr/blob/v0.4.3/CHANGELOG.md#042---2026-12-16), [0.4.1](https://github.com/XenaRathon/DubTitlerr/blob/v0.4.3/CHANGELOG.md#041---2026-12-15), [0.4.0](https://github.com/XenaRathon/DubTitlerr/blob/v0.4.3/CHANGELOG.md#040---2026-12-15)); the changelog and the [wiki](https://github.com/XenaRathon/DubTitlerr/wiki) have the detail.

DubTitlerr uses [Pride Versioning](https://pridever.org) from now on, written PROUD.DEFAULT.SHAME. The first number goes up for a release the author is proud of, the second for a normal release with new features or breaking changes, and the third for fixes. Earlier version numbers are unchanged.

## 0.5.8

0.5.8 is a patch release on 0.5.7. `TRANSCRIBE_VERSION` (4) and `TEXT_VERSION` (12) are unchanged, so existing subtitles and stamps stay valid and need no migration. Coming from 0.5.6 or earlier, also read the [0.5.7 notes](#057) and older.

### Before you upgrade to 0.5.8

A show folder whose name starts with a dot, such as one in the `.hack` series, is now skipped unless it has its `{tvdb-N}` tag. Add the tag, then rename what is named after the folder to match: its glossary and decisions files, its line in `anime_order.txt`, and its folder under `OUTPUT_ROOT` if you set one.

### Recycle and hidden folders are left alone

- Transcription, mining, repair, mux and the merge pass skip `#recycle`, `@eaDir`, `$RECYCLE.BIN`, `lost+found`, extras folders and hidden folders without the tag. A show you request is still processed.
- The review page no longer lists episodes in a skipped folder, and applying your review choices across the library passes over them. The review work stored there stays on disk.

### If you publish subtitles

These matter only if you run the publisher; a normal install does not.

- A hidden folder without the tag is never published.
- A show with `#` or `?` in its name now keeps its checked-lines record ([#520](https://github.com/XenaRathon/DubTitlerr/issues/520)).
- The one-time backfill only covers shows with nothing published, and a real run needs `SHOWS` to name the show.

The release also adds a maintainer tool that builds a glossary from a show's wiki.

Full details are in the [changelog](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.8/CHANGELOG.md#058---2027-01-02).

## 0.5.7

0.5.7 is a patch release on 0.5.6. `TRANSCRIBE_VERSION` (4) and `TEXT_VERSION` (12) are unchanged, so existing subtitles and stamps stay valid and nothing needs migrating. Coming from 0.5.5 or earlier, also read the [0.5.6 notes](#056) and older.

### Quicker requests for one episode or season

A run request for one episode or season no longer reads the whole show again for names. It reads only videos that are new or changed, using what was kept in `GLOSSARY_DIR/.mined/` from earlier runs. A show is still read in full once after the update, and the sweep and whole-show requests still read every unsubtitled video ([#351](https://github.com/XenaRathon/DubTitlerr/issues/351)).

### Review page

- When Apply, Save or restore succeeds but the page cannot refresh, it now reports both ([#337](https://github.com/XenaRathon/DubTitlerr/issues/337)).
- A line removed from the repair queue now stores its end time ([#425](https://github.com/XenaRathon/DubTitlerr/issues/425)).

### Stopping the container

When you stop the container, the review server has up to 10 seconds to finish a save or Apply in progress, and is killed if it is still running after 13. `docker stop` waits only 10 seconds by default, which can still cut a long write off, so keep the grace period longer. The supplied `compose.yaml` sets 15 minutes.

If the generate loop dies, the merge and review loops are now stopped and waited for before the container exits. A process that ignores the stop signal there is killed after 8 seconds, or 13 for the review server.

### Clearer settings

`compose.yaml` now has commented lines for `VERIFY`, `REPAIR` and `DUB_FANSUB_LOOK`, and the help for **Match the fansub font** says it styles the dub dialogue, not the signs. Pulling a new image does not change your compose file ([#339](https://github.com/XenaRathon/DubTitlerr/issues/339)).

### If you publish subtitles

- A removed line now counts like a checked or corrected one, so an export that still has the line does not replace a contributed file on a tie.
- `tools/derive_published_srt.py` has a `--drop-uncovered` option that rebuilds listed episodes whose `.srt` has sung lines the `.ass` leaves out ([#475](https://github.com/XenaRathon/DubTitlerr/issues/475)).

The release also changes the rules a submission intake follows. No public intake is running yet.

Full details are in the [changelog](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.7/CHANGELOG.md#057---2027-01-01).

## 0.5.6

0.5.6 is a patch release on 0.5.5. `TRANSCRIBE_VERSION` (4) and `TEXT_VERSION` (12) are unchanged, so existing subtitles and stamps stay valid and nothing needs migrating. New episodes get the repair fixes with no action from you. A finished episode keeps its subtitle until you redo it. Coming from 0.5.4 or earlier, also read the [0.5.5 notes](#055) and older.

### Flag a wrong glossary entry

The Glossary page now has a **Flag** button. A flagged entry stops being used on your install for episodes processed from then on. It stays unused after you update or replace the glossary file, and **Restore** brings it back. Flags are kept in `GLOSSARY_DIR/.flagged/`, so keep that folder when you move or back up your glossaries. Flagging sends nothing. Reporting a flag to the shared glossary needs a submission intake, and no public one is running yet. The wiki covers [flagging a shared-glossary entry](https://github.com/XenaRathon/DubTitlerr/wiki/How-To-Guides#flag-a-wrong-shared-glossary-entry) ([#231](https://github.com/XenaRathon/DubTitlerr/issues/231)).

### Better name repair

- A line is now sent to repair when its reference subtitle has a glossary name the line lacks and a word in the line is spelled like it, even if the transcription was confident. Expect about 6 more repair calls per 22-minute episode, which matters if you pay for a hosted repair API ([#459](https://github.com/XenaRathon/DubTitlerr/issues/459)).
- A repair that only corrects a glossary name is now accepted on a line that is already over the reading-speed limit, as long as it still fits the line length limits ([#452](https://github.com/XenaRathon/DubTitlerr/issues/452)).
- When a glossary is too large to list in full, the names that matter to the line are offered to the repair model first ([#451](https://github.com/XenaRathon/DubTitlerr/issues/451)).
- Repair now leaves a line alone when another glossary name fits the heard word better than the one the model chose, unless the reference has that name ([#482](https://github.com/XenaRathon/DubTitlerr/issues/482)).

### More names in the shipped glossaries

Creature, place, item and technique names from each show's wiki are added to 13 of the 15 shipped glossaries, so repair sees their spelling. They are exact-match only: a misspelling is not automatically rewritten to them. A glossary already in your config volume does not pick them up by itself.

### Other fixes

- Show folders whose names start with `#` are processed again.
- The command-line publish gate audit finds built subtitles when `OUTPUT_ROOT` is separate from your media ([#331](https://github.com/XenaRathon/DubTitlerr/issues/331)).
- A second user in the same group can lock the review decisions, and a folder that cannot be locked is reported instead of crashing the review page.
- A stale repair rejection no longer carries over with the Ollama and llama.cpp backends.
- The status page says why an episode is skipped when hosted speech keeps returning an empty transcript.
- The unused `HARDLINK_ROOTS` setting is removed. A value you already saved is ignored.

### If you publish subtitles

The exported `.srt` is now made from the delivered track's dialogue, so it carries the same repairs and review changes as the `.ass`. A cut-short or damaged track no longer replaces a complete published file: the old file is kept and the episode is reported.

Full details are in the [changelog](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.6/CHANGELOG.md#056---2026-12-31).

## 0.5.5

0.5.5 is a patch release on 0.5.4. `TRANSCRIBE_VERSION` (4) and `TEXT_VERSION` (12) are unchanged, so existing subtitles and stamps stay valid. New episodes get the fixes to speech and subtitle text with no action from you. Coming from 0.5.3 or earlier, also read the [0.5.4 notes](#054) and older.

### Before you upgrade to 0.5.5

If `CONFIG_DIR` is `/config` or unset, there is nothing to do. Otherwise, the review server now keeps its request queue and schedule file under your `CONFIG_DIR`, and files already under `/config` are not moved. After upgrading, check the schedule on the Runs page and save it again ([#400](https://github.com/XenaRathon/DubTitlerr/issues/400)).

### Recover skipped dialogue

The speech model can skip past speech, for example just after a song. Any stretch of 10 seconds or more with no words is now checked for speech, and transcribed again if any is found. Only results that pass strict checks are added. This works with local faster-whisper, not Gemini or audio.cpp. Finished episodes are not transcribed again by themselves: to recover one, [redo the episode](https://github.com/XenaRathon/DubTitlerr/wiki/How-To-Guides#redo-an-episode-from-scratch) ([#441](https://github.com/XenaRathon/DubTitlerr/issues/441)).

### Cleaner text and names

- Dialogue text is normalized before it is written, and glossary entries are checked more strictly. Existing glossaries and subtitles are not rewritten until you edit or rebuild them.
- Repair no longer adds a character name that the transcribed line gives no evidence for. A refused line is queued for review ([#174](https://github.com/XenaRathon/DubTitlerr/issues/174)).
- All 15 shipped glossaries have more character, place and term names. They are exact-match only, so a correct spelling is protected but a misspelling is not rewritten to them. A glossary already in your config volume does not pick them up by itself ([#353](https://github.com/XenaRathon/DubTitlerr/issues/353)). Some ordinary words were also removed from the shipped names.

### A verdict stays in its own episode

Applying or repairing no longer carries a verdict from one episode into another, even when the text is the same. A **Shared lines** verdict still covers every episode it lists, and a verdict saved with no episode still applies across the show. An episode that took another episode's wording drops it the next time it is rebuilt. One known exception: restoring a deleted subtitle for an episode with no repair summary can still pick up another episode's correction ([#361](https://github.com/XenaRathon/DubTitlerr/issues/361)).

### Publish older corrections

- An episode from an earlier text version is now published when a person's correction changed one of its lines and the delivered file carries it.
- A one-time backfill lists and publishes older episodes that have no completion stamp. It never runs on its own: `tools/publish_subtitles.sh --backfill` only lists what it would publish until you also set `PUBLISH_APPLY=1`.
- Every exported episode gets a `<episode>.review.json` record of which lines are checked.

### Other fixes

- A re-run that could not judge any line, for example with the repair model unreachable, keeps the repairs already shipped ([#366](https://github.com/XenaRathon/DubTitlerr/issues/366)).
- **Apply saved decisions** stops with a message, and keeps your changes saved, while repair is rebuilding that episode or when the rebuild cannot be queued ([#362](https://github.com/XenaRathon/DubTitlerr/issues/362), [#363](https://github.com/XenaRathon/DubTitlerr/issues/363)).
- A damaged review decision file is never overwritten as if it were empty, and `unresolved.py --review` saves each answer or leaves the line waiting ([#365](https://github.com/XenaRathon/DubTitlerr/issues/365)).
- Muxing an `.mp4` no longer replaces a different `.mkv` of the same name ([#373](https://github.com/XenaRathon/DubTitlerr/issues/373)).
- Deleted or rejected glossary names stay gone, and the glossary repair tools keep numbered backups ([#385](https://github.com/XenaRathon/DubTitlerr/issues/385), [#397](https://github.com/XenaRathon/DubTitlerr/issues/397)).
- `.srt` files rebuilt by the `recreate_srt` and `recover_dub_srt` tools are now delivered, and `reclaim_orphans` moves the delivered subtitle with its video ([#388](https://github.com/XenaRathon/DubTitlerr/issues/388), [#389](https://github.com/XenaRathon/DubTitlerr/issues/389)).
- The episode list is faster, an episode page loads after its queue changes, and Save works on `/shared` again ([#391](https://github.com/XenaRathon/DubTitlerr/issues/391), [#378](https://github.com/XenaRathon/DubTitlerr/issues/378), [#402](https://github.com/XenaRathon/DubTitlerr/issues/402)).
- Review shortcuts ignore keys held with Ctrl, Cmd or Alt, and a Settings save conflict no longer clears the other editor's connections or keys ([#380](https://github.com/XenaRathon/DubTitlerr/issues/380), [#382](https://github.com/XenaRathon/DubTitlerr/issues/382)).
- Hosted speech no longer counts requests that cannot have been billed, and stops re-sending an untimed episode after three tries ([#372](https://github.com/XenaRathon/DubTitlerr/issues/372)).

Full details are in the [changelog](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.5/CHANGELOG.md#055---2026-12-30).

## 0.5.4

0.5.4 is a patch release on 0.5.3. `TRANSCRIBE_VERSION` (4) and `TEXT_VERSION` (12) are unchanged, so existing subtitles and stamps stay valid. Fixes to subtitle text and timing reach new episodes and episodes you rebuild or redo. Coming from 0.5.2 or earlier, also read the [0.5.3 notes](#053) and older.

### Before you upgrade to 0.5.4

If you downloaded `compose.yaml` before 0.5.4, or run your own compose file, add `stop_grace_period: 15m` under the `dubtitlerr` service. Pulling the new image does not change your compose file.

### Check a whole episode

**Show all lines** on the review page lists every spoken line, not only the doubted ones, and you can accept, correct or remove any of them. A correction or removal made there changes that one line only. Press **Apply saved decisions** to put your changes into the subtitle. If a line you saved something for has since changed, it is listed for you to discard.

Once the queued lines are settled and your changes applied, **Declare fully reviewed** records that you have checked the episode. A later change to any line drops the declaration. The record stays on your install; nothing is published. To open an episode with nothing queued, tick **Include episodes with nothing to review** ([#270](https://github.com/XenaRathon/DubTitlerr/issues/270)).

### Take back a queued request

Administrators can remove a request on the Runs page before it starts. It stays in the table as removed for seven days ([#45](https://github.com/XenaRathon/DubTitlerr/issues/45)).

### Your working subtitle survives a failed redo

A transcription that fails, returns nothing, or finds the video replaced part-way through no longer costs you the subtitle you had ([#369](https://github.com/XenaRathon/DubTitlerr/issues/369), [#368](https://github.com/XenaRathon/DubTitlerr/issues/368)).

### Stops wait for the current episode

The supplied `compose.yaml` now allows 15 minutes for a stop or restart, so the episode in flight can finish instead of being cut off and then skipped for good ([#375](https://github.com/XenaRathon/DubTitlerr/issues/375)).

### Other fixes

- One card that cannot be retimed is shortened, and the rest of the episode's subtitle is still written ([#344](https://github.com/XenaRathon/DubTitlerr/issues/344)).
- The same line said minutes apart is no longer merged into one long card, and punctuation restoration no longer drops or doubles words around a dash.
- A known name in possessive or hyphenated form is no longer rejected as an invented name ([#228](https://github.com/XenaRathon/DubTitlerr/issues/228)).
- The subtitle publisher works in a temporary worktree and leaves your checkout and its uncommitted files alone.
- The last show in `anime_order.txt` is no longer skipped when the file has no final newline, `MERGE_ROOTS` accepts several colon-separated folders, and `PLEX_SECTION` uses `7` when unset or empty.
- The review page lists episodes when `OUTPUT_ROOT` ends in a slash, and the review server exits cleanly when stopped.
- `tools/reopen_for_signs.py` and `tools/reapply_glossary.py` now keep a hand-edited `.ass` as `.bak` instead of deleting it.
- An unreadable glossary is left untouched instead of being overwritten.
- A failed subtitle probe is retried later instead of marking the episode as having no signs.
- Glossary terms stay pending when the model server does not answer.

Full details are in the [changelog](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.4/CHANGELOG.md#054---2026-12-29).

## 0.5.3

0.5.3 is a patch release on 0.5.2. `TRANSCRIBE_VERSION` (4) and `TEXT_VERSION` (12) are unchanged, so existing subtitles and stamps stay valid. Episodes with a current `.dubtitles.done` stamp are left alone. Coming from 0.5.1 or earlier, also read the [0.5.2 notes](#052), [0.5.1 notes](#051) and [0.5.0 notes](#050).

### Before you upgrade

- **Separate `OUTPUT_ROOT`.** If it is empty, or another branch of the same pooled filesystem as your media, there is nothing to change. If it is a separate folder tree or disk, the merge pass now looks there for built subtitles. For an episode without a current stamp, a build marked as waiting for this video is delivered. A leftover without that mark is held as `awaiting regeneration`: `generate.py` rebuilds it from stored words when they are usable, and otherwise the log says `HELD`.
- **A deleted subtitle stays deleted** until you press **Make subtitle again** on the episode's review page.
- **To set `VERIFY` or `REPAIR`**, use Settings or the `environment:` block of `compose.yaml`. For `DUB_FANSUB_LOOK`, use `compose.yaml`. A line in `.env` alone does not reach the container.

### Make a deleted subtitle again

In sidecar mode, deleting a delivered subtitle while its `.dubtitles.done` stamp stays leaves the episode skipped as done. The episode's review page now says the subtitle is missing and offers **Make subtitle again**, with no transcription and no model call. It restores the stored copy. Episodes delivered before 0.5.3 have no copy, so the subtitle is rebuilt from stored data and your review decisions. If that data is missing or the result does not match the stamp, it is refused and nothing is written. Mux mode is unchanged ([#280](https://github.com/XenaRathon/DubTitlerr/issues/280)).

### Restore a removed line

The episode's review page lists its removed lines. Press **Restore line**, then **Apply saved decisions**, to write the line back and queue a rebuild. Other removals in the episode stay, and a pending restore survives a server restart or a failed Apply. Restoring adds no text verdict ([#251](https://github.com/XenaRathon/DubTitlerr/issues/251)).

### Switch off verify or repair

Two admin-only toggles in Settings, on by default. With verify off, the per-show glossary check is skipped and unchecked names stay pending for a later run. With repair off, episodes wait and nothing is delivered until you turn it back on ([#44](https://github.com/XenaRathon/DubTitlerr/issues/44)).

### Closer to the fansub look

When the fansub font is reused, its bold, italic and size come with it, scaled to the output and kept in a readable range. Outline, shadow, colours and margins do not change. In mux mode the font is also found by the family name inside the font file, whatever the attachment is called. Sidecar mode still keeps only fonts every player has ([#40](https://github.com/XenaRathon/DubTitlerr/issues/40)).

### A separate output folder

`OUTPUT_ROOT` no longer has to be part of the same pooled filesystem as your media. The merge pass, generate, repair, glossary tools and review page agree on where each file is, and files left beside the video by the old behaviour are still read and never silently deleted ([#107](https://github.com/XenaRathon/DubTitlerr/issues/107)).

### Better glossary suggestions

A name that is one whole word of a longer wiki page title or alias is now offered, and character, place and organisation pages rank above disambiguation and episode pages ([#166](https://github.com/XenaRathon/DubTitlerr/issues/166), [#167](https://github.com/XenaRathon/DubTitlerr/issues/167)).

### State database commands

`state_store.py` gains `census`, `import`, `export` and `prune` commands for moving pipeline state into a database. The pipeline does not read the database yet. **Do not run `import --apply` on a library you are using:** it deletes each state file once it is in the database, including `.dubtitles.done`, so episodes can be transcribed again.

Full details are in the [changelog](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.3/CHANGELOG.md#053---2026-12-28).

## 0.5.2

0.5.2 is a patch release on 0.5.1. `TRANSCRIBE_VERSION` (4) and `TEXT_VERSION` (12) are unchanged, so existing subtitles and stamps stay valid, and libraries you already delivered need no migration. Coming from 0.5.0 or earlier, also read the [0.5.1 notes](#051) and [0.5.0 notes](#050).

### Your own wording is not refused for reading speed

A `correct` or `force` wording you type in the review page can now exceed the reading-speed limit (`MAX_CPS`) and ships verbatim on its card, because a correction has to say what the audio says. Line length, line count and the card character limit still apply: a wording that is too long is split across two cards when the card timing allows (preferring a split that passes every limit), and otherwise the original stays and the refusal is recorded. Machine proposals and `accept` verdicts still have to pass the reading-speed limit ([#309](https://github.com/XenaRathon/DubTitlerr/issues/309)).

### An old subtitle is never passed off as current

A sidecar counts as fresh only when a valid `.dubtitles.done` stamp describes it or a `.dubtitles.pending.json` marker (new in 0.5.2) names the current video's size and modification time. A subtitle beside a replaced video, a removed or stale stamp, or an old leftover newer than its stamp is held as `awaiting regeneration` until `generate.py` replaces it, instead of being delivered and stamped as current. Delivered libraries need no migration, and upgrading does not re-transcribe them in bulk.

- If a video was replaced under an old stamp, that one episode is transcribed again. `.dubtitles.words.json` now records the size and modification time of the video it came from, so a mismatch rejects the old words cache for that episode. Words caches without a recorded identity stay usable.
- A sidecar with no stamp or marker is rebuilt from stored words when those words are usable, with no GPU needed. When there are no usable words, the episode stays held, the log says `HELD`, and the status page gives the reason and action (`remove the sidecar to re-transcribe`).
- Review verdicts and the rework tools (`tools/reapply_glossary.py`, `tools/reopen_for_signs.py`) still deliver once, and `reapply_glossary.py` now removes a stale `.ass` that would otherwise win over the corrected `.srt`. `SKIP_IF_SRT=0` again forces a fresh transcription of an unverified `.srt` sidecar.

Full details are in the [changelog](https://github.com/XenaRathon/DubTitlerr/blob/v0.5.2/CHANGELOG.md#052---2026-12-27) and [issue #279](https://github.com/XenaRathon/DubTitlerr/issues/279).

### The review server stops promptly

The review server now exits on `docker stop` (SIGTERM) in about a second, including in a review-only container where Python runs as PID 1 (`--entrypoint python3 /app/review_server.py`) and previously ignored the signal until the grace period ran out. It stops accepting connections, lets a write already in its handler finish (bounded at 10 seconds), and exits 0 ([#311](https://github.com/XenaRathon/DubTitlerr/issues/311)).

### No credentials in the settings report

In the settings report, a URL value with a user name or password has the credentials stripped and the rest of the URL shown. A URL the report cannot parse or rebuild, or one carrying user info without `scheme://`, shows as `[unparseable url]` instead of crashing the report or echoing credentials. Plain non-URL values stay readable ([#164](https://github.com/XenaRathon/DubTitlerr/issues/164)).

### Known issue in 0.5.2

- Gemini may log "the tail may be missing" on ending songs or other non-dialogue audio. The episode still completes.

## 0.5.1

0.5.1 is a patch release on 0.5.0. `TRANSCRIBE_VERSION` (4) and `TEXT_VERSION` (12) are unchanged, so existing subtitles and stamps stay valid. A normal install needs no upgrade steps. Coming from 0.4.8, also read the [0.5.0 notes](#050).

### Review decisions survive a rebuild

:::note[Changed in 0.5.5]
A verdict now stays in its own episode, so a matching line in another episode no longer takes it. Shared lines verdicts still cover every episode they list, and verdicts saved with no episode still apply across the show. See the [0.5.5 notes](#055).
:::

When the repair model proposes different wording for a line you already ruled on, rebuilding in that episode now ships your saved outcome: your typed correction, the forced or accepted wording, or the original text after a rejection. An exact match of the ruled `(original, proposed)` pair still applies across the show.

In that case, a ruling applies only in the episode whose review queue resolved that line. A Shared lines ruling applies in the episodes and occurrences it lists. The model's new wording goes into the review queue as `verdict_stale_proposal`, in the all-reasons view rather than the default view, so you can see and rule on it.

The newest dated ruling wins when a line has several. If rulings cannot be ordered or the approved wording is missing, the original text stays and the line stays queued. New review decisions record their episode and the line start of each card they cover.

For tools that read or write the decision store (`$DECISIONS_DIR/<Show>.json`), verdict entries may now carry `episode` and `line_start`, and one `(original, proposed)` pair can appear more than once. Match on episode and line start too instead of replacing entries by `(original, proposed)` alone.

### If you rebuilt an episode on 0.5.0

Upgrading does not repair an episode already rebuilt on 0.5.0: its `.dubtitles.done` stamp keeps it from being repaired again. To put your choices back in one:

1. On the 0.5.1 review page, press **Apply decisions to this episode** and wait for the merge pass. Apply drops the stamp and queues a rebuild, and `repair.py` ships your saved rulings for the lines this episode's review queue still has marked resolved.
2. If a line's queue row was reopened or superseded, save your verdict on that line again before pressing Apply.
3. If the page reports that no rebuild was queued, queue the episode from the **Runs** page. That works unless the show folder was not found, which the Runs page also refuses.

A ruling stored without an episode applies through a resolved queue row for its recorded `(original, proposal)` pair.

### Other fixes

- **A correction too long for its card keeps the original.** If a correction or other saved wording does not fit its card's timing and has no legal two-card split, the original text stays on screen. Cards the repair loop processes are flagged `decision_unfittable` in the default review view. Cards skipped by repair (no fansub anchor, or an empty or unreachable model reply) are flagged `verdict_unfittable` in the all-reasons view.
- **The subtitle publisher no longer skips shows ([#303](https://github.com/XenaRathon/DubTitlerr/issues/303)).** The publisher runs its per-show export with stdin closed, and its ffprobe and ffmpeg calls read stdin from `subprocess.DEVNULL`. Commands in shell `while read` loops that run media stages (`tools/publish_subtitles.sh`, `gen_loop.sh`) also no longer inherit the loop's stdin, so ffmpeg cannot read and skip names from the show list.

### Known issues in 0.5.1

- Gemini may log "the tail may be missing" on ending songs or other non-dialogue audio. The episode still completes.
- An old subtitle can still be delivered as current after a video is replaced or its stamp is removed ([#279](https://github.com/XenaRathon/DubTitlerr/issues/279)). Fixed in 0.5.2; see the [0.5.2 notes](#052).

## 0.5.0

:::note[Fixed in 0.5.1]
Fixed in 0.5.1: rebuilding an episode now keeps your saved review choices when the model words a suggestion differently ([#305](https://github.com/XenaRathon/DubTitlerr/issues/305)). Upgrading does not repair an episode already rebuilt on 0.5.0. For that episode, press **Apply decisions to this episode** on the 0.5.1 review page and follow the [0.5.1 notes](#051).
:::

0.5.0 adds Gemini as an optional hosted speech service. Speech recognition stays on local faster-whisper unless you turn Gemini on, and the default sidecar output is unchanged. Existing subtitles and stamps stay valid, and the release has no upgrade steps. It does change behaviour for everyone, even with Gemini off: videos with upper-case extensions are now processed, Apply queues the rebuild, the review page gains Remove line, and the subtitle publisher's manifest changes. Each is described below.

### Gemini speech recognition, opt-in

In Settings > Transcription, set **ASR backend** to `gemini`, give it a key in `GEMINI_API_KEY` (or name another variable with `ASR_API_KEY_ENV`), and a short speech clip in `ASR_PROVIDER_TEST_CLIP`. **Your episode audio is sent to Google**, at about $0.07 per 22-minute episode at the paid-tier list price. The service has to return word timestamps for the clip before any episode is sent. Gemini is never the default. The steps are in the wiki's [Use Gemini as the speech model](https://github.com/XenaRathon/DubTitlerr/wiki/How-To-Guides#use-gemini-as-the-speech-model).

### A monthly spending limit

`ASR_MONTHLY_LIMIT_USD` defaults to $5.00, and `0` turns it off. A request that would take the month over the limit is refused, and so is a service whose price is unknown while the limit is on. The log says why.

### You choose what happens when the hosted service fails

A failed hosted call writes no subtitle, and the log says why. `ASR_FALLBACK_TO_LOCAL=1` transcribes with local faster-whisper instead, and that is logged and recorded with the episode. It is off by default.

### Switching backend does not redo finished episodes

A finished episode keeps its `.dubtitles.done` stamp, and the stamp does not record which backend made it. To redo one, delete its `.dubtitles.done` and both `.eng.dubtitles.ass` and `.eng.dubtitles.srt` if present. While `SKIP_IF_SRT` is at its default of `1`, either leftover file makes the sweep skip the episode.

### Review: Remove line

A new verdict, with an optional reason (lyrics, unintelligible, not speech) and a note, drops one line from one episode's rebuilt subtitles. It matches the exact line and never the same text elsewhere. **It has no undo in the review page yet**, so remove only lines you are sure about.

:::note[Changed in 0.5.3]
The review page can now restore a removed line. See the [0.5.3 notes](#053).
:::

### Smaller fixes

- Gemini refuses a reply that hides spoken words in brackets. Only a short list of sounds, such as music, laughter, screams or gunshots, may be skipped.
- Each Gemini request caps the length of the reply, so one looped reply can overshoot the monthly limit by only cents.
- A last audio piece of up to 300 seconds is folded into the one before it when the two together fit Gemini's 15-minute request limit, so an ending song is usually not sent alone.
- Apply on the review page now re-opens the episode and queues its rebuild, as the page says. Episodes left waiting by an earlier Apply are queued with `docker compose exec dubtitlerr python3 review_apply.py --pickup-waiting <root> --apply`, which you need when `LIBRARY_SWEEP` is off. With it on, the next sweep delivers them. `<root>` is your library path inside the container (the compose default is `/media/Anime Library`, so quote it). The command prints a summary, and `"waiting": 0` can mean no episodes are waiting or that the path is wrong.
- Videos with upper-case extensions such as `.MKV` or `.Mp4` are now processed. If your library has some, they start being transcribed, delivered and published like any other episode.

:::note[Fixed in 0.5.1]
Fixed in 0.5.1: rebuilding an episode now keeps your saved review choices when the model words a suggestion differently ([#305](https://github.com/XenaRathon/DubTitlerr/issues/305)). Upgrading does not repair an episode already rebuilt on 0.5.0. For that episode, press **Apply decisions to this episode** on the 0.5.1 review page and follow the [0.5.1 notes](#051).
:::

### If you run the subtitle publisher

It now publishes sidecar episodes. A sidecar `.srt` is published as the `.srt` alone, with `files.ass` null in the manifest. It skips subtitles downloaded from elsewhere and never commits a temp file left by a killed export. Published episodes are listed as `partially_reviewed` when any line has been judged and `unreviewed` otherwise, never as fully reviewed, so anything that reads manifest statuses must accept `partially_reviewed`. If you are coming from 0.4.7 or earlier, also read the 0.4.8 section below.

### Known issues

- Gemini may log "the tail may be missing" for an episode's last chunk. It often fires on ending songs and other non-dialogue audio, so treat it as a prompt to look, not a fault. The episode still completes.
- An old subtitle can be delivered as current after a video is replaced or its completion stamp is removed ([#279](https://github.com/XenaRathon/DubTitlerr/issues/279)). A fix is planned for a patch release.

### Groundwork

`state_store.py`, a SQLite store for episode state, is in the code, but nothing uses it yet.

## 0.4.8

0.4.8 is a patch release on 0.4.7. A normal install needs no upgrade steps: the default speech model and sidecar output are unchanged, and existing output and stamps stay valid.

### The review page says why a save was refused

When a save is refused, the reason now shows in the save bar beside Save. The page clears any filter that hides the blocking line, selects it and scrolls to it, and keeps every choice you staged. The save bar stays in view while you scroll the evidence, on phones too.

### Word times past the end of the audio no longer crash an episode

Out-of-range word times are now clamped into the length of the media, without dropping, changing or reordering words, so the episode finishes instead of failing.

### Review page polish

The inbox episode pill counts every undecided line in the episode, dashboard rows stack as cards on phones, long "stale since" badges on the Runs page wrap instead of widening the page, and the Inter font now ships with the app.

### Subtitle files are shared compressed

If you download from or run the shared subtitles repository, the `.ass` files are now stored compressed as `.ass.xz`, and the `.srt` files stay plain text. Unpack one with `xz -dk "Episode.ass.xz"`. Anyone who runs the publisher converts an existing checkout once, before the next publish; the steps are in the project wiki.

### Groundwork and developer tools

`ASR_BACKEND` can now select a hosted speech provider, but none ships yet, and a name the app does not know is refused instead of quietly using the default. The developer-only bake-off tool gains Google Cloud Speech-to-Text entrants. A normal install never runs the tool.

## 0.4.7

0.4.7 is a patch release on 0.4.6 and needs no upgrade steps. Existing output and stamps stay valid.

### A restyled review web UI

The review web UI now matches the look of this site on every page: sign-in, inbox, episode review, shared lines, dashboard, glossary, runs and settings. It has the same controls as before, and the original-transcript label now reads "Raw transcript".

### Silent chunks no longer fail an audio.cpp episode

With the opt-in audio.cpp backend, a silent chunk or file now yields no words instead of failing the whole episode, and the log reports how many chunks were silent. A missing result for a chunk that did have speech still fails.

## 0.4.6

0.4.6 is a patch release on 0.4.5 and needs no upgrade steps. The default speech model and sidecar output are unchanged, and existing output and stamps stay valid.

### Fewer lines sent to repair

English contractions such as `It's` and `That's`, and possessives of English words or exact glossary names such as `Gyro's`, no longer count as unknown names, so the repair stage is sent fewer lines. That was measured as line selection only, with no repair model run.

### Developer bake-off entrants

The developer-only speech-model bake-off tool gains two entrants: Fish Transcribe 2 Pro (`fish:<model>`) and CrisperWhisper 2.0 (`nyralabs/CrisperWhisper2.0_*`). A normal install never runs the tool.

## 0.4.5

0.4.5 is a patch release on 0.4.4 and needs no upgrade steps. The default speech model and sidecar output are unchanged.

### Scryer webhooks

`POST /api/webhook/scryer` is a new webhook receiver next to the Sonarr and Radarr routes. Scryer's `import_complete` event queues a Download, or an Upgrade when `import.upgrade` is true, and its `upgrade` event queues an Upgrade. Scryer puts the token in the URL (`?token=`), because its webhook plugin cannot send headers. Other Scryer events return 200 and are ignored, with one log line naming the event type and reason.

All three webhook routes now fail closed on bad input: unusable payloads return `200 ignored` with reason `unusable payload`, failed queue writes return `500` with `queue unavailable`, and deeply nested JSON returns `400`. The log lines name only the source and exception class name.

### Unknown speech confidence

When a speech backend gives no confidence, DubTitlerr now records it as unknown instead of falling back to a neutral 0.0 or 1.0 default. This is an under-the-hood change for the review UI and the developer tools; there is no setting to change. Existing faster-whisper output and caches are unchanged, and a pre-change audio.cpp cache keeps its transcript and replays as unknown confidence. `TRANSCRIBE_VERSION` stays 4 and `TEXT_VERSION` stays 12.

### Contract changes first

Each release's changelog now puts its **Contract changes** section first, so a downstream fork or packager sees what it must act on before the rest.

## 0.4.4

0.4.4 is a patch release on 0.4.3 and needs no upgrade steps. The default speech model and sidecar output are unchanged: transcription is still faster-whisper `large-v3-turbo` at int8 with beam 7, and subtitles are still saved beside your video.

### Decision models you choose

Glossary verification can run on a decision model or decision Connection you configure, including a self-hosted llama.cpp server. The shipped default was withdrawn upstream, so there is no hosted decision model chosen for you: pick a provider or run one yourself and bring your own key. The wiki's [Choosing a model](https://github.com/XenaRathon/DubTitlerr/wiki/Choosing-a-Model) page explains the options and the key each one uses.

### Measured model guidance

The [Choosing a model](https://github.com/XenaRathon/DubTitlerr/wiki/Choosing-a-Model) page covers speech, repair and decision models, with the bake-off numbers and the first name-level repair results. `tools/bakeoff.py --name-score` rescores an existing repair run offline by glossary names.

## 0.4.3

0.4.3 adds two opt-in features for unusual setups. Both are off by default, so nothing changes until you turn one on: transcription is still faster-whisper `large-v3-turbo` at int8, and 0.4.3 does not change where your files go or bump `TEXT_VERSION`.

### An experimental audio.cpp backend

Set `ASR_BACKEND=audiocpp` to transcribe with Cohere Transcribe 2 through audio.cpp instead of faster-whisper. The image does not ship the `audiocpp_cli` binary or the GGUF model, so you supply both. `AUDIOCPP_BATCH_SIZE` (default 4) sends several episodes through one call. It is experimental and not the tested default, and switching backends does not redo episodes that already have a `.dubtitles.done` stamp.

### Remote ffmpeg over SSH

If your library sits on an sshfs mount and decoding through the mount is slow, `FFMPEG_SSH=1` runs `ffmpeg` on the machine that holds the files and streams only the result back. That machine needs `ffmpeg` and has to be one you trust. This path is not part of the Docker image's tested setup.

### Developer tools

The glossary bake-off tools gain a Celeris decision arm, refreshed OpenRouter arms and an answer key built from a closed-caption track. A normal install never runs them. The speech-model bake-off tool now detects and retries the Gemini repetition loop that the 0.4.2 notes listed as a known issue.

## 0.4.2

Nothing in 0.4.2 changes where your files go, bumps `TEXT_VERSION` or needs a setting changed first.

### A glossary audit

`glossary_audit.py` reports names that an older intake left in a glossary and that are not real names, and says which rule flagged each. A name with an exact page on the show's wiki is never reported. With `--fix` it removes the reported names and keeps a `.bak` of the file. It never fetches the wiki, it needs the wiki cache, and the image does not contain it, so run it from a source checkout. Ported from SaxxyToo's fork. Thank you, SaxxyToo.

### Stricter wiki fetches

Glossary tools now contact a wiki only over https on port 443, with no IP-address host, and every redirect hop is checked the same way. A fetch that fails part way stores nothing, so a term is never marked verified because a fetch broke. `WIKI_HOST_ALLOW=*` is a new opt-in that allows any public https MediaWiki, with every address checked and the connection pinned to the one that passed. The default list is unchanged.

### Developer tools

The optional speech-model bake-off tools are not part of the pipeline, and a normal install never runs them. 0.4.2 adds entrants for IBM Granite Speech and for a MOSS-Transcribe-Diarize server that you run yourself. Each report now records the Python, package, CUDA and GPU versions that produced it, speaker and sound-cue tags no longer count as words when a model is scored, and the Gemini entrant gains a `--gemini-max-output-tokens` flag and keeps responses that stop early. The tools also handle a few faults better. A first round of results is on the wiki's [Choosing an ASR model](https://github.com/XenaRathon/DubTitlerr/wiki/Choosing-an-ASR-Model) page: on one show, one machine, `large-v3-turbo` at int8 stays the default.

## 0.4.1

Nothing in 0.4.1 changes where your files go, bumps `TEXT_VERSION` or needs a setting changed first.

### An optional publish gate

Before a subtitle is delivered, in sidecar and mux mode alike, the merge pass can check it. `PUBLISH_GATE` is `report`, `enforce` or `off`:

- `report` (the default) logs each finding, writes a record beside the episode and delivers anyway.
- `enforce` also refuses to deliver a subtitle that fails. The video is untouched, and the refusal holds until the subtitle changes or you change the mode or a threshold.
- `off` skips the check.

The checks cover how much of the episode the subtitle reaches, cards per minute, line and card length and duration, punctuation, lowercase cards after a sentence end, a late first cue, and names the show's glossary lists as known mishearings. **The thresholds are the SaxxyToo fork's values, measured on their library and not tuned on ours.** Run `report` first and read the findings before you switch to `enforce`. Set the gate in the container environment; the Settings page lists it read-only. The [Reference](https://github.com/XenaRathon/DubTitlerr/wiki/Reference#publish-gate) has every threshold and its default.

Ported from SaxxyToo's fork. Thank you, SaxxyToo.

### Possessive names

A name fix for `Frieren` now also fixes `Freeran's` and `Freerens'`, curly apostrophes included, and keeps the ending as written. A bare plural or a match inside a longer word is left alone. An episode that is already built keeps its old wording until it is rebuilt.

### Developer tools

The optional speech-model bake-off tools are not part of the pipeline. 0.4.1 adds a Gemini entrant (`tools/asr_bakeoff.py --models gemini:<model>`, with the key in `GEMINI_API_KEY`), which uploads the episode's dub audio to Google (on the free tier Google may use it to improve its products, and people may review it), and splits long audio for vocal separation into overlapping windows so peak system RAM follows the window and not the film. The bake-off also survives an aligner failure or a fatal CUDA error without losing finished work. The [how-to guide](https://github.com/XenaRathon/DubTitlerr/wiki/How-To-Guides#compare-speech-models-developer-tools) has the details.

### Smaller changes

CI now also tests on Python 3.10, the version the image runs; source installs still need 3.11 or newer. Vocal-separation cache keys now include the model, segment and chunking settings. Two test-only fixes, a flaky test and the mux tests' free-disk check, change nothing in a running install.

## 0.4.0

0.4.0 is the sidecar release. DubTitlerr now leaves the finished subtitle beside the video by default and rewrites a video only when you ask it to.

### Before you upgrade from 0.3.0

If your library relies on muxed subtitles, do these before you pull 0.4.0 and restart:

1. **Set `OUTPUT_MODE=mux`.** Add `OUTPUT_MODE: mux` to the `environment:` block of your `compose.yaml` (in the 0.4.0 `compose.yaml`, uncomment the `OUTPUT_MODE` line and change its value to `mux`), or pass `-e OUTPUT_MODE=mux` to `docker run`. Compose passes only the variables listed in that block, and 0.3.0's Settings page has no such setting.
2. **Plan for the re-mux and the backups.** A muxed library re-muxes every video once. Each re-muxed video keeps a hidden backup of the original for 14 days, about twice the disk for those files.
3. **Set `KEEP_LANGS` if you want Dutch or other tracks kept.** The new default is `eng,en,und,`, and the re-mux strips Dutch from every muxed video. For Dutch, add `KEEP_LANGS: eng,en,dut,nld,nl,und,` the same way, before you upgrade.

Without `OUTPUT_MODE=mux`, every stamped episode is delivered again as a sidecar file, and the old embedded track stays in each video, so your player may list both. The README's [Upgrading from 0.3.0](https://github.com/XenaRathon/DubTitlerr/blob/v0.4.3/README.md#upgrading-from-030) has the same steps.

### Sidecar output is the new default

The finished subtitle is saved beside the video as `<video name>.eng.dubtitles.ass` (or `.srt` when there are no signs). `OUTPUT_MODE` is `sidecar` or `mux`; any other value stops the loops before any work. `OUTPUT_SUFFIX` sets the file name (default `.eng.dubtitles`). A different subtitle file already at that name is moved to `<name>.bak` instead of being overwritten, and a sidecar DubTitlerr already delivered is never rebuilt.

### Mux mode, with backups

Set `OUTPUT_MODE=mux` to embed the track in the video as before. In mux mode the original is backed up to a hidden `.<video name>.dubtitlerr-orig` file right before the replace: a hardlink, or a copy when linking fails and there is room. `MUX_BACKUP_DAYS` (default 14) sets how long it is kept, and `MUX_BACKUP_MIN_FREE_PCT` (default 10) deletes the oldest backups early when the disk runs low. A deleted backup cannot restore the original. If a backup cannot be made, the mux is refused and the original is untouched. Sidecar mode makes no backups.

### See what the builder is doing

- The Runs page has a "Now running" section with a Generate row and a Merge row, showing the show, episode and stage, or idle, unknown or stale.
- A run request can cover a range of seasons, up to 50.
- `/healthz` works: it reports unhealthy when nothing has moved for three rescan intervals, so a long first sweep or a closed schedule window is not a false alarm.

### Also in 0.4.0

- On a GPU with no int8 path (a new card such as Blackwell), generate now logs the fix, `COMPUTE_TYPE=float16`, removes the episode's failure marker and stops that pass. Markers left by 0.3.0 stay: set `COMPUTE_TYPE=float16` and delete those `<episode>.dubtitles.fail` files by hand.
- Bug reports and feature requests are GitHub issue forms.
- Optional developer tools compare speech models for the bake-off. They are not part of the pipeline.
