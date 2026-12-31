# DubTitlerr subtitle intake Worker

A Cloudflare Worker that takes in shared subtitles and takedown requests and keeps them in D1. It checks nothing and writes to no repository: a job on another computer reads the queue with a key, runs the checks and reports back. It is separate from the problem-report relay in `../worker/`.

No push deploys it: see [Setup before deploying](#setup-before-deploying).

## Routes

| Route                      | Who                        | Answer                                                                                                        |
| -------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `POST /v1/submissions`     | the app's server           | 202 `{id, status_url}`                                                                                        |
| `GET /v1/submissions/{id}` | anyone with the id         | `{id, status}`: `queued`, `waiting_second_install`, `published` (with `pr_url`) or `refused` (with `reasons`) |
| `POST /v1/takedown`        | the website form or anyone | 202 `{ok: true}`                                                                                              |

The job's routes all need `Authorization: Bearer <SUBMIT_JOB_KEY>`:

| Route                                | Does                                                                              |
| ------------------------------------ | --------------------------------------------------------------------------------- |
| `GET /v1/queue/next`                 | oldest queued item: `{id, received_at, ip_hash, kind}`, or 204                    |
| `GET /v1/queue/{id}/body`            | the exact text that was sent                                                      |
| `GET /v1/queue/stored`               | every submission whose text is still held, 50 a page: `{submissions, more, next}` |
| `POST /v1/queue/{id}/result`         | `{state, reasons?, pr_url?, kind?}`; `kind` is `lines`, `review` or `glossary`    |
| `DELETE /v1/queue/{id}/body`         | removes the text (takedown); an open item becomes `refused`, reason `removed`     |
| `GET /v1/queue/takedowns?state=open` | oldest 50 (`open`, `notified` or `closed`), `more`, and `next` when there is more |
| `POST /v1/queue/takedowns/{id}`      | `{state}`: `notified` or `closed`                                                 |

To read every takedown, repeat the request with `&after=<next>` until `more` is `false`; a malformed cursor is 400. The job must send `Bearer ` before the key.

`/v1/queue/next` returns the same item until a result is posted for it. A result can be posted again after a timeout: the same one answers 200, a different one (state, reasons, link or `kind`) 409. A `waiting_second_install` item can still become `published` or `refused`.

## Deleting an episode's submissions (takedown)

The Worker does not read submission text, so the job finds the matching ones itself.

`GET /v1/queue/stored` answers `{submissions: [{id, received_at}], more, next}`: every submission whose text is still held, in any state, oldest first. It holds no text. While `more` is `true`, repeat with `?after=<next>`; `next` is absent on the last page, and a malformed cursor is 400. Deleting during the walk skips nothing, and every text held when the walk began is listed.

The job's steps:

1. Publish the removal and its `blocklist.json` entry first, then purge, holding the job's lock throughout.
2. For each listed id, read `GET /v1/queue/{id}/body`. A 404 means the text is already gone.
3. Decode it as JSON (UTF-8, a leading BOM allowed) and compare `payload.episode_key` (`show/season/episode`) with the takedown's key, both after Unicode NFC and case folding. Do not require a valid envelope: a body with a wrong `schema`, `kind` or extra fields is still stored text.
4. On a match, `DELETE /v1/queue/{id}/body`. It can be repeated after a timeout. An open submission becomes `refused`, reason `removed`.
5. Report the id of any body that is not JSON, has duplicate keys, or has no string `payload.episode_key`: it has not been ruled out. Glossary submissions (`kind` `glossary`, with `payload.show_file`) belong to no episode and are left alone.
6. Any other failed read or delete, including 503, means the purge is incomplete: run it again. Never read it as "nothing found".

A submission that arrives during the walk can be missed. The blocklist stops it being published, its text is removed by the daily cleanup more than a day after it is refused, and running the purge again removes it sooner.

A walk costs one request for each page and one for each stored text.

## What the Worker accepts

- A submission is `Content-Type: application/json`, at most 1 MiB (1,048,576 bytes) of UTF-8 that starts with `{` and ends with `}`. It is stored as sent and **not parsed**, so the job must treat it as untrusted and check the envelope (`schema`, `kind`, `app_version`, `rights_text_version`, `payload`) itself.
- Sending the same bytes again from the same network while the first is still open returns the first id.
- A takedown is JSON, at most 16 KiB, with non-empty `show`, `episode`, `reason` and `contact`. A browser `Origin` other than `https://dubtitlerr.com` or `https://www.dubtitlerr.com` is refused; a request with none is accepted.

## Limits

A network is one IPv4 address or one IPv6 /64.

| Limit                                          | Value                    | Over it |
| ---------------------------------------------- | ------------------------ | ------- |
| Submissions per network                        | 60 an hour, 200 a day    | 429     |
| Submissions from all networks                  | 1,000 a day              | 429     |
| Submissions still open                         | 1,000                    | 507     |
| Submission text held, all states               | 200 MiB                  | 507     |
| Takedowns per network                          | 5 an hour, 20 a day      | 429     |
| Takedowns from all networks                    | 100 a day                | 429     |
| Takedowns not yet closed                       | 1,000                    | 507     |
| Burst, per network and route (`BURST_LIMITER`) | 10 a minute, approximate | 429     |

Windows are rolling. A free D1 database holds 500 MB, so submissions are capped well below it and takedowns are still taken when submissions are full. A published submission counts until the job removes its text, so the job should call `DELETE /v1/queue/{id}/body` after publishing. Open submissions do not expire: they hold their place until the job gives a final result or removes the text. Addresses are stored only as a keyed hash. A missing secret or binding gives 503.

## Pause and cleanup

`PAUSED` starts as `"true"`. Anything but `"false"` stops both POST routes, takedowns included, and stops the queue handing out items, listing stored submissions and returning their text. Status reads, results, deleting text and the takedown request routes still work, but purging an episode needs `PAUSED = "false"`.

A daily cron:

- removes the text of submissions refused more than a day ago, and their whole record after 90 days (the status link then answers 404);
- removes the address hash of published and refused submissions after a day;
- removes the contact, address hash and request hash of takedowns 90 days after they are closed. The free-text `reason` is kept.

## Setup before deploying

For `https://share.dubtitlerr.com`, `./share-deploy.sh` does the steps below. Run it in a terminal that is logged in to Cloudflare (`npx wrangler login`). Do not pipe its output (through `tee`, say): Wrangler would then replace a conflicting DNS record without asking.

- It can be run again after a failure or later: an existing database and existing secrets are kept, and it says so.
- It saves the job key, readable by you only, outside the repository and prints the file's path (`~/.config/dubtitlerr-share/job-key`, or under `XDG_CONFIG_HOME`). The salt is stored nowhere but in the Worker.
- It writes the database id, the route and `PAUSED` into `wrangler.toml`: commit the changes.
- It deploys paused and asks before unpausing, so running it again pauses a live intake until you answer `yes`. It then says how to measure the CPU time.

By hand, or for another hostname:

1. A Cloudflare account and Wrangler login: `npm install`, then `npx wrangler login`.
2. Create the database: `npx wrangler d1 create dubtitlerr-share`, and put the printed id in `database_id` in `wrangler.toml`.
3. Create the tables: `npx wrangler d1 execute dubtitlerr-share --remote --file=schema.sql`.
4. Choose a hostname in a zone on the account and add it to `wrangler.toml`:

   ```toml
   [[routes]]
   pattern = "<your hostname>"
   custom_domain = true
   ```

5. Deploy: `npx wrangler deploy`.
6. Set two secrets, each a long random value (`npx wrangler secret put <NAME>`):
   - `SUBMIT_JOB_KEY`: also given to the job, and to nothing else.
   - `SUBMIT_IP_SALT`: used by the Worker only.
7. Intake is still paused. To test it, set `PAUSED = "false"` in `wrangler.toml` and deploy, send a 1 MiB submission, and read the CPU time in the Cloudflare dashboard. The free plan allows 10 ms per request, and this has not been measured there. If it does not fit, set it back to `"true"` and deploy again before giving out the hostname.

The job itself (checks, pull requests, takedown alerts) is not part of this folder.

## Local run and tests

`npm test` needs no network and no install: it runs the Worker against `schema.sql` in Node's built-in SQLite.

To run it with a local D1, put made-up values for the two secrets, and `PAUSED=false`, in `.dev.vars` (ignored by git), then:

```sh
npx wrangler d1 execute dubtitlerr-share --local --file=schema.sql
npx wrangler dev
```
