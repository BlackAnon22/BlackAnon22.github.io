/* BlackAnon — site behaviour: theme switch, search, section filter, writeup polish. */
(function () {
  "use strict";
  var $ = function (s, root) { return (root || document).querySelector(s); };
  var $$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var hl = function (text, q) {
    if (!q) return esc(text);
    var i = text.toLowerCase().indexOf(q);
    return i < 0 ? esc(text) : esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + q.length)) + "</mark>" + esc(text.slice(i + q.length));
  };

  /* ---------- terminal highlighter ---------- */
  var term = (function () {
    var CMDS = {};
    ("sudo su nmap masscan rustscan python python2 python3 php perl ruby bash sh zsh export stty reset curl wget nc ncat netcat socat " +
     "ssh scp sftp ftp tftp telnet smbclient smbmap rpcclient enum4linux enum4linux-ng crackmapexec cme netexec nxc evil-winrm " +
     "gobuster ffuf feroxbuster dirb dirsearch wfuzz hydra medusa john hashcat hash-identifier hashid cat ls cd echo printf chmod " +
     "chown find grep egrep awk sed cut sort uniq head tail less more wc mysql psql sqlite3 sqlmap msfconsole msfvenom " +
     "searchsploit git wpscan nikto whatweb ldapsearch kerbrute bloodhound-python responder mount umount showmount openssl " +
     "base64 xxd strings file binwalk exiftool steghide stegseek zsteg unzip zip tar 7z gunzip gzip id whoami uname hostname ip " +
     "ifconfig ps kill sudoedit cp mv rm mkdir touch nano vim vi tee docker kubectl kubeletctl redis-cli mongo snmpwalk " +
     "snmp-check onesixtyone dig nslookup host whois chisel proxychains rlwrap pwncat pwncat-cs powershell certutil net reg " +
     "icacls type dir copy wmic systemctl service crontab getcap pspy pspy64 java node npm pip pip3 gcc make go cargo ssh-keygen " +
     "ssh2john zip2john keepass2john gpg2john fcrackzip pdfcrack tcpdump tshark wireshark aircrack-ng airodump-ng hexdump objdump " +
     "gdb radare2 r2 ltrace strace chattr lsattr sqlplus impacket-psexec impacket-smbserver secretsdump.py psexec.py GetNPUsers.py " +
     "GetUserSPNs.py vol vol.py volatility volatility3 ruby-gems gem bundle")
      .split(" ").forEach(function (c) { CMDS[c] = 1; });
    var SQLW = "select|from|where|and|or|union|all|show|databases|tables|columns|use|insert|into|values|update|set|delete|create|table|drop|describe|desc|limit|order|by|group|like|null|not|concat|group_concat|information_schema|load_file|outfile|sleep|version|database|user|as|join|on|having|exec|xp_cmdshell";
    var RE = /(\b(?:https?|ftp|smb|ldap|file):\/\/[^\s'"<>`]+)|("[^"\n]*"|'[^'\n]*'|“[^”\n]*”|‘[^’\n]*’)|(\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?(?:\/\d{1,2})?\b)|(\b[a-fA-F0-9]{32,}\b|\$\d\$[^\s:]+|\$[a-z0-9]+\$[^\s:]{20,})|((?:^|(?<=\s))--?[A-Za-z][\w-]*)|((?:^|(?<=[\s=:]))(?:~|\.{1,2})?\/[\w.\-\/]*[\w\/])|(\[[+\-*!]\])|(\b\d+\/(?:tcp|udp)\b)/g;
    var CLS = [null, "s", "s", "m", "m", "k", "p", null, "m"];
    var MARK = { "+": "ok", "-": "bad", "*": "info", "!": "warn" };
    var span = function (c, html) { return '<span class="t-' + c + '">' + html + "</span>"; };
    var plain = function (s, kw) {
      if (!kw) return esc(s);
      return s.split(kw).map(function (part, i) { return i % 2 ? span("k", esc(part)) : esc(part); }).join("");
    };
    function tok(s, kw) {
      var out = "", last = 0, m;
      var sqlKw = kw ? new RegExp("\\b(" + SQLW + ")\\b", "gi") : null;
      RE.lastIndex = 0;
      while ((m = RE.exec(s))) {
        if (!m[0]) { RE.lastIndex++; continue; }
        out += plain(s.slice(last, m.index), sqlKw);
        var g = 1; while (m[g] === undefined) g++;
        out += g === 7 ? span(MARK[m[0][1]], esc(m[0])) : span(CLS[g], esc(m[0]));
        last = RE.lastIndex;
      }
      return out + plain(s.slice(last), sqlKw);
    }
    function isCmd(w) { return !!w && (CMDS.hasOwnProperty(w) || /^(impacket-|\.\/)/.test(w)); }
    function cmd(l, afterPrompt) {
      var m = l.match(/^(\s*)((?:sudo|proxychains\d?|rlwrap)\s+)?(\S+)(.*)$/);
      if (!m) return tok(l);
      if (!afterPrompt && !isCmd(m[3]) && !m[2]) return /^\s*(select|show|use|insert|update|delete|create|drop|union|describe)\b/i.test(l) ? tok(l, true) : tok(l);
      return esc(m[1]) + (m[2] ? span("k", esc(m[2])) : "") + span("f", esc(m[3])) + tok(m[4]);
    }
    function line(l) {
      var m;
      if (!l.trim()) return esc(l);
      if (/^OS:/.test(l)) return span("c", esc(l));
      if (/^\s*(#\s|\/\/|Starting Nmap|Nmap scan report|Nmap done|Host is up|Not shown:|Read data files|Service detection performed|OS and Service detection|Warning:|Note:)/.test(l)) return span("c", tok(l));
      if ((m = l.match(/^(\d+\/(?:tcp|udp))(\s+)(open\|filtered|open|closed|filtered|unfiltered)(\s+)(\S+)(.*)$/)))
        return span("m", m[1]) + m[2] + span(m[3] === "open" ? "ok" : "bad", m[3]) + m[4] + span("n", esc(m[5])) + tok(m[6]);
      if (/^(PORT|HOP|ID|NAME|TYPE)\s+[A-Z]{2,}/.test(l)) return span("h", esc(l));
      if ((m = l.match(/^(\|_?)(\s*)([\w-]+:)?(.*)$/)))
        return span("c", m[1]) + m[2] + (m[3] ? span("n", esc(m[3])) : "") + tok(m[4]);
      if ((m = l.match(/^(┌──\()([^)]*)(\)-\[)([^\]]*)(\].*)$/)))
        return span("ok", m[1]) + span("info", esc(m[2])) + span("ok", m[3]) + span("pb", esc(m[4])) + span("ok", esc(m[5]));
      if ((m = l.match(/^(└─)([$#])(\s*)(.*)$/)))
        return span("ok", m[1]) + span("info", m[2]) + m[3] + cmd(m[4], true);
      if ((m = l.match(/^((?:[\w.-]+@[\w.-]+:[^\s$#]*[$#]|PS [^>]{1,80}>|[A-Z]:\\[^>]{0,80}>|meterpreter >|msf\d? [^>]{0,60}>|mysql>|MariaDB \[[^\]]*\]>|ftp>|smb: [^>]*>|SQL[^>]{0,30}>|\$))(\s+)(.*)$/)))
        return span("ok", esc(m[1])) + m[2] + cmd(m[3], true);
      return cmd(l);
    }
    return { line: line, cmd: cmd, isCmd: isCmd };
  })();

  /* ---------- light / dark ---------- */
  var themeBtn = $("#themeBtn");
  if (themeBtn) themeBtn.addEventListener("click", function () {
    var root = document.documentElement;
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
  });

  /* ---------- header border on scroll ---------- */
  var hdr = $("#hdr");
  var onScroll = function () { if (hdr) hdr.classList.toggle("scrolled", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- search ---------- */
  var ov = $("#overlay"), gq = $("#gq"), gres = $("#gres");
  var index = null, loading = null, hits = [], sel = 0;

  function load() {
    if (index) return Promise.resolve(index);
    if (!loading) loading = fetch(window.SEARCH_INDEX).then(function (r) { return r.json(); }).then(function (d) { index = d; return d; });
    return loading;
  }
  function fmt(d) { return new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
  function resHtml(w, q, i) {
    return '<a class="res" href="' + esc(w.url) + '" data-i="' + i + '"><span class="t">' + hl(w.title, q) + '</span>' +
      '<span class="p">' + esc(w.section) + ' · ' + fmt(w.date) + '</span>' +
      '<span class="k">' + (w.os ? [w.os] : []).concat(w.tags).map(function (t) { return hl(t, q); }).join(" · ") + "</span></a>";
  }
  function run() {
    if (!index) { gres.innerHTML = '<div class="noresult">Loading…</div>'; return; }
    var raw = gq.value.trim(), q = raw.toLowerCase();
    if (!q) {
      hits = index.slice(0, 6);
      gres.innerHTML = '<div class="grp">Latest</div>' + hits.map(function (w, i) { return resHtml(w, "", i); }).join("");
    } else {
      var terms = q.split(/\s+/);
      hits = index.map(function (w) {
        var title = w.title.toLowerCase();
        var hay = (w.title + " " + w.section + " " + w.short + " " + w.os + " " + w.level + " " + w.tags.join(" ")).toLowerCase();
        for (var t = 0; t < terms.length; t++) if (hay.indexOf(terms[t]) < 0) return null;
        var score = (title.indexOf(q) === 0 ? 3 : 0) + (title.indexOf(q) >= 0 ? 2 : 0) + (w.section.toLowerCase().indexOf(q) >= 0 ? 1 : 0);
        return { w: w, s: score };
      }).filter(Boolean).sort(function (a, b) { return b.s - a.s || b.w.date.localeCompare(a.w.date); }).map(function (x) { return x.w; });
      gres.innerHTML = hits.length
        ? '<div class="grp">' + hits.length + " result" + (hits.length === 1 ? "" : "s") + "</div>" + hits.slice(0, 50).map(function (w, i) { return resHtml(w, q, i); }).join("")
        : '<div class="noresult">No writeups match “' + esc(raw) + "”.</div>";
    }
    sel = 0; mark();
  }
  function mark() {
    $$(".res", gres).forEach(function (r) { r.classList.toggle("on", +r.getAttribute("data-i") === sel); });
    var on = $(".res.on", gres); if (on) on.scrollIntoView({ block: "nearest" });
  }
  var lastFocus = null;
  function openSearch(prefill) {
    if (!ov) return;
    lastFocus = document.activeElement;
    ov.hidden = false;
    requestAnimationFrame(function () { ov.classList.add("on"); });
    gq.value = prefill || "";
    gq.focus();
    run();
    load().then(run).catch(function () { gres.innerHTML = '<div class="noresult">Search is unavailable right now.</div>'; });
  }
  function closeSearch() {
    ov.classList.remove("on");
    setTimeout(function () { ov.hidden = true; }, 150);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  if (ov) {
    gq.addEventListener("input", run);
    gq.addEventListener("keydown", function (e) {
      var n = Math.min(hits.length, 50);
      if (e.key === "ArrowDown" && n) { e.preventDefault(); sel = (sel + 1) % n; mark(); }
      else if (e.key === "ArrowUp" && n) { e.preventDefault(); sel = (sel - 1 + n) % n; mark(); }
      else if (e.key === "Enter" && hits[sel]) { e.preventDefault(); window.location.href = hits[sel].url; }
    });
    gres.addEventListener("mousemove", function (e) {
      var r = e.target.closest(".res"); if (r && +r.getAttribute("data-i") !== sel) { sel = +r.getAttribute("data-i"); mark(); }
    });
    ov.addEventListener("click", function (e) { if (e.target === ov) closeSearch(); });
    $("#closeSearch").addEventListener("click", closeSearch);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-search]");
    if (b) { e.preventDefault(); openSearch(b.getAttribute("data-search")); }
  });
  document.addEventListener("keydown", function (e) {
    var tag = (document.activeElement && document.activeElement.tagName) || "";
    var typing = /INPUT|TEXTAREA|SELECT/.test(tag);
    if ((e.key === "/" && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) { e.preventDefault(); openSearch(); }
    else if (e.key === "Escape" && ov && !ov.hidden) closeSearch();
  });

  /* ---------- section page: filter + sort ---------- */
  var sList = $("#sList");
  if (sList) {
    var sQ = $("#sQ"), sSort = $("#sSort"), sEmpty = $("#sEmpty");
    var items = $$(".entry", sList);
    var applySection = function () {
      var q = sQ.value.trim().toLowerCase(), terms = q ? q.split(/\s+/) : [];
      var shown = 0;
      items.forEach(function (el) {
        var text = el.getAttribute("data-text");
        var ok = terms.every(function (t) { return text.indexOf(t) >= 0; });
        el.hidden = !ok; if (ok) shown++;
      });
      var mode = sSort.value;
      items.slice().sort(function (a, b) {
        if (mode === "az") return a.getAttribute("data-title").localeCompare(b.getAttribute("data-title"));
        var d = a.getAttribute("data-date").localeCompare(b.getAttribute("data-date"));
        return mode === "old" ? d : -d;
      }).forEach(function (el) { sList.appendChild(el); });
      sEmpty.hidden = shown > 0;
    };
    sQ.addEventListener("input", applySection);
    sSort.addEventListener("change", applySection);
  }

  /* ---------- writeup page ---------- */
  var prose = $(".prose"), meta = $("#postMeta");
  if (prose && meta) {
    // The "Box / Level / OS" headings at the top of a writeup repeat what the page header
    // already shows (title, level and OS chips), so hide them.
    var el = prose.firstElementChild, removed = 0;
    while (el && /^H[12]$/.test(el.tagName) && /^(box|level|difficulty|os)\s*:/i.test(el.textContent.trim())) {
      var next = el.nextElementSibling; el.remove(); el = next; removed++;
    }
    if (removed && el && el.tagName === "HR") el.remove();
  }
  if (prose) {
    // Colour code blocks that have no language (terminal output, nmap scans, shell commands).
    // Blocks with a language (```python, ```sql …) are already coloured at build time.
    $$("pre code", prose).forEach(function (code) {
      if (code.querySelector("span")) return;
      code.innerHTML = code.textContent.split("\n").map(term.line).join("\n");
    });
    // Inline commands such as `sudo nmap -A 10.10.10.10`.
    $$("code", prose).forEach(function (code) {
      if (code.closest("pre") || code.querySelector("span")) return;
      var first = code.textContent.trim().split(/\s+/)[0];
      if (term.isCmd(first) || first === "sudo") code.innerHTML = term.cmd(code.textContent);
    });

    // Copy buttons on code blocks.
    $$("pre", prose).forEach(function (pre) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "copy"; b.textContent = "copy"; b.setAttribute("aria-label", "Copy code");
      b.addEventListener("click", function () {
        var code = pre.querySelector("code") || pre;
        var done = function () { b.textContent = "copied"; setTimeout(function () { b.textContent = "copy"; }, 1200); };
        if (navigator.clipboard) navigator.clipboard.writeText(code.innerText).then(done, function () {});
      });
      pre.appendChild(b);
    });
  }
})();
