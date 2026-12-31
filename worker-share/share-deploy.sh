#!/usr/bin/env bash
# Deploys the subtitle intake Worker to share.dubtitlerr.com: the steps of
# "Setup before deploying" in README.md. Run it in a terminal that is logged in
# to Cloudflare. Running it again is safe: what exists is kept.
# It must never print a secret, so tracing and Wrangler's debug log stay off.
set +xv
set -euo pipefail
umask 077
unset WRANGLER_LOG
export WRANGLER_LOG_SANITIZE=true

DB_NAME=dubtitlerr-share
HOST=share.dubtitlerr.com
PLACEHOLDER=00000000-0000-0000-0000-000000000000

die() {
	printf 'share-deploy: %s\n' "$*" >&2
	exit 1
}
say() { printf '\n== %s\n' "$*"; }
ask() {
	local reply=""
	printf '%s Type yes to continue [no]: ' "$1"
	read -r reply || reply=""
	printf '\n'
	[[ $reply == yes ]]
}
wrangler() { npx --no-install wrangler "$@"; }
random_hex() { od -An -N32 -tx1 /dev/urandom | tr -d ' \n'; }

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)
cd "$here"
repo=$(dirname "$here")

# The job key lives outside the repository, readable by you only.
key_file=$(realpath -m "${XDG_CONFIG_HOME:-$HOME/.config}/dubtitlerr-share/job-key")
pending=$key_file.pending
[[ $key_file != "$repo"/* ]] || die "the job key file $key_file is inside the repository; set XDG_CONFIG_HOME elsewhere"
for file in "$key_file" "$pending"; do
	if [[ -e $file ]]; then
		[[ $(cat "$file") =~ ^[0-9a-f]{64}$ ]] || die "$file does not hold a job key; look at it, remove it and run again"
		chmod 600 "$file"
	fi
done

# Reads or edits wrangler.toml; an edit replaces the file in one step.
toml() {
	# The single quotes are wanted: the text is JavaScript.
	# shellcheck disable=SC2016
	node -e '
    const fs = require("node:fs");
    const [action, value] = process.argv.slice(1);
    const text = fs.readFileSync("wrangler.toml", "utf8");
    const line = {
      id: /^database_id = "([^"]*)"$/m,
      paused: /^PAUSED = "([^"]*)"$/m,
    };
    const route = `pattern = "${value}"`;
    let next = text;
    if (action === "route") {
      if (!text.split("\n").includes(route)) {
        next = `${text.trimEnd()}\n\n[[routes]]\n${route}\ncustom_domain = true\n`;
      }
    } else {
      const [name, verb] = action.split("-");
      const found = line[name].exec(text);
      if (!found) process.exit(1);
      if (verb === "get") process.stdout.write(found[1]);
      else next = text.replace(line[name], found[0].replace(`"${found[1]}"`, `"${value}"`));
    }
    if (next !== text) {
      fs.writeFileSync("wrangler.toml.tmp", next, { mode: 0o644 });
      fs.chmodSync("wrangler.toml.tmp", 0o644);
			fs.renameSync("wrangler.toml.tmp", "wrangler.toml");
    }
  ' "$@" || die "cannot edit wrangler.toml ($1)"
}

# Prints the id of the database, or nothing when the account has none. Fails on
# a list it cannot read, so that is never taken for "no database".
database_id() {
	local list
	list=$(wrangler d1 list --json </dev/null) || return 1
	LIST=$list node -e '
    const text = process.env.LIST;
    const list = JSON.parse(text.slice(text.search(/^\[/m)));
    if (!Array.isArray(list)) process.exit(1);
    const found = list.find((d) => d.name === process.argv[1]);
    if (found && !/^[0-9a-f-]{36}$/.test(found.uuid)) process.exit(1);
    process.stdout.write(found ? found.uuid : "");
  ' "$DB_NAME"
}

# Prints the names of the Worker's secrets, one a line. Values are never read.
secret_names() {
	local list
	list=$(wrangler secret list --format json </dev/null) || return 1
	LIST=$list node -e '
    const text = process.env.LIST;
    const list = JSON.parse(text.slice(text.search(/^\[/m)));
    if (!Array.isArray(list)) process.exit(1);
    for (const secret of list) console.log(secret.name);
  '
}

say "Installing Wrangler"
npm ci </dev/null

say "Checking the Cloudflare login"
wrangler whoami --json </dev/null >/dev/null ||
	die "not logged in: run 'npx wrangler login' in $here, then run this again"

say "Database $DB_NAME"
account_hint="if the login has several accounts, set CLOUDFLARE_ACCOUNT_ID"
id=$(database_id) || die "could not list the databases; nothing was created ($account_hint)"
current=$(toml id-get)
if [[ -z $id ]]; then
	[[ $current == "$PLACEHOLDER" ]] ||
		die "wrangler.toml names database $current but this account has no $DB_NAME; nothing was created. Either this is the wrong account, or the database was deleted: then put $PLACEHOLDER back as database_id"
	wrangler d1 create "$DB_NAME" </dev/null || die "could not create the database; run this again"
	id=$(database_id) || die "could not list the databases; run this again"
	[[ -n $id ]] || die "the new database is not listed yet; run this again"
else
	echo "Already there: not created again."
fi
[[ $current == "$PLACEHOLDER" || $current == "$id" ]] ||
	die "wrangler.toml names database $current but this account's $DB_NAME is $id; check the account"
toml id-set "$id"
toml route "$HOST"

say "Creating the tables that are missing"
wrangler d1 execute "$DB_NAME" --remote --file=schema.sql -y </dev/null

say "Deploying with intake paused"
if [[ $(toml paused-get) != true ]]; then
	echo "Intake is unpaused in wrangler.toml. This deploy pauses it until you confirm below."
else
	echo "A live intake is paused by this deploy until you confirm below."
fi
toml paused-set true
wrangler deploy || die "the deploy failed; run this again"

say "Secrets"
names=$(secret_names) || die "could not list the Worker's secrets; none was changed"
has() { grep -qx "$1" <<<"$names"; }

# The key is in the pending file before it is sent, so a run that stops half way
# sends the same one again.
new_key() {
	mkdir -p "$(dirname "$key_file")"
	random_hex >"$pending"
}
upload=true
if [[ -e $pending ]]; then
	echo "Finishing an earlier run: sending the SUBMIT_JOB_KEY it saved."
elif [[ -e $key_file ]] && has SUBMIT_JOB_KEY; then
	echo "SUBMIT_JOB_KEY is already set: not changed. Its file: $key_file"
	upload=false
elif [[ -e $key_file ]]; then
	echo "The Worker has no SUBMIT_JOB_KEY. Sending the one already in $key_file (not a new one)."
	cp "$key_file" "$pending"
elif has SUBMIT_JOB_KEY; then
	echo "The Worker has a SUBMIT_JOB_KEY but $key_file is missing, and a secret cannot be read back."
	echo "If you have the key, keep it: answer no."
	if ask "Replace it with a new one? The job stops working until it has the new key."; then
		echo "Setting a new SUBMIT_JOB_KEY."
		new_key
	else
		echo "SUBMIT_JOB_KEY not changed."
		upload=false
	fi
else
	echo "Setting a new SUBMIT_JOB_KEY."
	new_key
fi
if [[ $upload == true ]]; then
	wrangler secret put SUBMIT_JOB_KEY <"$pending" || die "could not set SUBMIT_JOB_KEY; run this again"
	mv "$pending" "$key_file"
	echo "The job key is in $key_file (mode 0600). Give it to the job and to nothing else."
fi

if has SUBMIT_IP_SALT; then
	echo "SUBMIT_IP_SALT is already set: not changed."
else
	echo "Setting a new SUBMIT_IP_SALT (kept nowhere else)."
	random_hex | wrangler secret put SUBMIT_IP_SALT || die "could not set SUBMIT_IP_SALT; run this again"
fi

say "Unpause"
echo "wrangler.toml now holds the database id and the route: commit it."
echo "Intake is deployed and paused. The CPU time of a submission can only be measured unpaused."
if ! ask "Unpause intake at https://$HOST now?"; then
	echo "Intake is still paused. Run this again when you want it on."
	exit 0
fi
toml paused-set false
if ! wrangler deploy; then
	toml paused-set true
	die "the deploy failed, so intake may or may not be paused. Run this again: it deploys paused first"
fi

cat <<EOF

Intake is on. Now measure the CPU time (README.md, step 7). In bash:

1. Send a submission of exactly 1 MiB, and note the "id" it answers. Each
   send differs, so each one is stored like a new submission:
   node -e 'const q = String.fromCharCode(92, 34); process.stdout.write(("{" + Date.now() + ":" + (q + "a" + q + " ").repeat(200000)).slice(0, 1048575) + "}")' |
     curl -sS -X POST -H 'Content-Type: application/json' --data-binary @- https://$HOST/v1/submissions
2. After a few minutes, in the Cloudflare dashboard open Workers & Pages,
   dubtitlerr-share, Metrics, and read CPU Time. The free plan allows 10 ms a
   request. Send it a few times for a better reading (10 a minute at most).
3. Delete every test submission, putting each id in place of ID:
   printf 'Authorization: Bearer %s\\n' "\$(cat '$key_file')" |
     curl -sS -X DELETE -H @- https://$HOST/v1/queue/ID/body
4. If it does not fit in 10 ms, pause again before giving out the hostname:
   set PAUSED = "true" in wrangler.toml and run 'npx wrangler deploy' in
   $here
EOF
