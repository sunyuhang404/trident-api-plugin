# AGENTS.md — Marketplace plugin conventions

DO NOT send optional commentary

## Mandatory read

This file is the development spec for plugins in this repository. Before planning, coding, reviewing, or answering a question about a plugin here, read this file in full with the file-read tool. Do not start from memory or from a summary.

The script contract is Task Plugin API v1 in the gateway checkout: `docs/plugin-api/v1.md`, plus `docs/plugin-api/v1.schema.json` and `docs/plugin-api/v1.d.ts` when the contract changes. Read that document before editing `plugin.js`. Billing fields follow the gateway `AGENTS.md` usage-description rules.

## Line endings and SHA-256

`.gitattributes` is `* text=auto eol=lf`. Git stores and publishes text as LF. A Windows editor writes CRLF. The two files hash differently even when the script text is the same.

`index.json` `versions[].sha256` is the SHA-256 of the bytes the console downloads. Those bytes are the LF file Git publishes. The install compares them with this digest and rejects a mismatch (`plugin source sha256 mismatch`). Hashing the CRLF working copy publishes a digest that never matches the installed script.

Before setting `sha256`:

1. Write `plugin.js` as LF. The file on disk must contain no CR byte (`0x0d`).
2. Hash those on-disk bytes. Put that hex digest on the matching version in `index.json`.
3. Read the file again and confirm it still has no CR and the digest still equals the index.

```bash
node -e "const fs=require('fs');const c=require('crypto');const p=process.argv[1];const b=fs.readFileSync(p);if(b.includes(0x0d))throw new Error('CRLF');console.log(c.createHash('sha256').update(b).digest('hex'))" plugins/tasks/<key>/<version>/plugin.js
```

Do not hash an in-memory string that still contains `\r\n`, and do not hash the file before the LF write has hit disk. A passing `node --test` does not check this. The same rule applies to every other text file whose digest is stored in `index.json`.

## Layout

A plugin change includes the files the market and the next reader need:

- `plugins/tasks/<key>/<version>/plugin.js`
- `plugins/tasks/<key>/<version>/CHANGELOG.md` and `CHANGELOG.zh-CN.md`
- a `node --test` file under `tests/`
- the `index.json` entry for that version (`path`, `sha256`, and the same fields sibling plugins already publish)

Per-plugin product notes stay in `docs/` or the changelog. They do not replace this file.
