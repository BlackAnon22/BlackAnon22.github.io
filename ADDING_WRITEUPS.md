# Adding a writeup

1. Write the post as usual, e.g. `posts/hackthebox/mybox.md`.
2. Put this block at the very top of the file:

```yaml
---
title: "MyBox"
platform: htb          # a key from _data/sections.yml: htb, thm, pg, ptd, echo, ctf, psw, ptl, otw, blue, notes
date: 2025-01-31
tags: ["SQLi", "Misconfigured Sudo Permissions"]
os: "Linux"            # optional
level: "Easy"          # optional
---
```

That's it. The homepage, the section page, the counts, "Latest" and search all update by themselves.
There is no list to edit by hand any more.

- **New platform?** Add an entry to `_data/sections.yml`, then copy any file in `writeups/` to `writeups/<key>.md` and change `section:`, `title:` and `permalink:`.
- **SSTI-style payloads** (anything with double curly braces) must be wrapped in Jekyll's `raw` / `endraw` tags, or Jekyll will try to run them. See `posts/hackthebox/late.md` for an example.

## Code blocks (colours)

**Terminal stuff: no language tag.** Paste it exactly as your terminal shows it, prompt included:

````
```
┌──(bl4ck4non㉿bl4ck4non)-[~/Downloads/HTB/box]
└─$ sudo nmap -A -p- 10.129.10.10
```
````

nmap output, Kali prompts, commands, flags, IPs, URLs, `[+]`/`[-]` markers and SQL are coloured automatically.

**Source code: add the language** right after the backticks: `python`, `php`, `sql`, `bash`, `powershell`, `c`, `javascript`, `json`, `xml`, `html`, `yaml`.

**Inline commands: single backticks**, e.g. `` `sudo nmap -A 10.10.10.10` ``.

Tips: put each ``` fence on its own line, with a blank line before it; use straight quotes (' ") in commands, not curly ones (‘ ’ “ ”), so copy-paste works.

- A post **without** the block above still gets the new look; it just isn't listed anywhere.
