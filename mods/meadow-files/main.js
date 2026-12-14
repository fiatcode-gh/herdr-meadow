// A lazy file browser for the focused pane's repository (or folder), with bounded read-only previews.
import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, Editor, EditorState, TextView, ScrollHandle, Input, InputState } from "gpui-base";
import { spaces, panes, focused, exec, readTextFile, watchFolder, theme, settings, window, props, shared, setShared, openOverlay, closeOverlay, checking } from "herdr";
import { pixel, pixelText, pixelIcon, ts, rad, iconFor, popupSize, popupFrame, ICON, BORDER, CLEAR } from "./pixel.js";
import { noTabs, openTab, keepTab, showTab, closeTab, closeTabs, moveTab } from "./tabs.js";
import { placeIn, savePlace, readPlaces, writePlaces, knownTop, rememberTop } from "./places.js";
import { pickSearch, lineAt, lineOffset, matchColumn, searchArgs, parseMatches, searchFailure, listMatches, countText, MAX_MATCHES } from "./search.js";
import { recordStep, markSpot, stepJump, canStep, recordFind } from "./jumps.js";
import { findMatches, firstAtOrAfter, nextMatch, findLabel } from "./find.js";

// Shared key link.js writes to ask this panel to open a file: { path, line, at }.
const OPEN = "meadow-files.open";
// Shared key the tab menu writes with the item chosen: { copy, place, path, which, at }.
const MENU = "meadow-files.menu";
// The tab menu's items, in order, each a closeTabs `which`.
const TAB_MENU = [["Close", "this"], ["Close others", "others"], ["Close to the left", "left"], ["Close to the right", "right"], ["Close all", "all"]];
// While a file tab is dragged, a pointer this many px from either end of the file tabs scrolls
// them that way, one tab every EDGE_STEP_MS. Narrower than any tab, so the tab a step brings
// to that edge is the one under the pointer.
const EDGE = 24, EDGE_STEP_MS = 200;
// F12 in a file's source searches the word at the caret (or the selection); Alt-Left and
// Alt-Right step Back and Forward through the place's history. Ctrl-F opens the find box over
// the shown file, from its source or its formatted Markdown, or, while it is open, takes the
// keyboard back to its field. While the box is open the editor sits in key context
// MeadowFilesFinding, where Enter, Shift-Enter and Esc step and close; that context exists only
// while the box shows, so with the box closed those keys are the editor's as before. The
// editor's own key handling sits in a context below the one around it (`Input`), and a `>`
// binding names only the direct parent context, so each key is bound at both levels. The
// panel's keys, bound once for the whole app, each live only inside the element whose key
// context it names.
const FIND = "meadow_files::find", BACK = "meadow_files::back", FORWARD = "meadow_files::forward";
const FIND_BOX = "meadow_files::find_box", FIND_CLOSE = "meadow_files::find_close";
const FIND_NEXT = "meadow_files::find_next", FIND_PREV = "meadow_files::find_prev";
const KEYS = [
  { keystroke: "f12", action: FIND, context: "MeadowFilesCode" },
  { keystroke: "alt-left", action: BACK, context: "MeadowFilesCode" },
  { keystroke: "alt-right", action: FORWARD, context: "MeadowFilesCode" },
  { keystroke: "ctrl-f", action: FIND_BOX, context: "MeadowFilesCode" },
  { keystroke: "ctrl-f", action: FIND_BOX, context: "MeadowFilesCode > Input" },
  { keystroke: "ctrl-f", action: FIND_BOX, context: "MeadowFilesCode > Editor" },
  { keystroke: "ctrl-f", action: FIND_BOX, context: "MeadowFilesMarkdown" },
  ...["MeadowFilesFinding", "MeadowFilesFinding > Input", "MeadowFilesFinding > Editor"].flatMap(context => [
    { keystroke: "enter", action: FIND_NEXT, context },
    { keystroke: "shift-enter", action: FIND_PREV, context },
    { keystroke: "escape", action: FIND_CLOSE, context },
    { keystroke: "ctrl-f", action: FIND_BOX, context },
  ]),
  { keystroke: "escape", action: FIND_CLOSE, context: "MeadowFilesFind > Input" },
  { keystroke: "shift-enter", action: FIND_PREV, context: "MeadowFilesFind > Input" },
];
// Each place's history of the files shown (see jumps.js), by place key. Every copy of the panel
// shares it while Herdr runs: one history per place, never saved.
const jumps = globalThis[Symbol.for("meadow-files.jumps.v1")] ??= new Map();

// The panels share data in one VM, but their host tasks belong to separate copies.
const scans = globalThis[Symbol.for("herdr.repoStatus.v2")] ??= new Map();

async function repoStatus(root, on, { after, visiting, urgent, allowInactive }, cx, current) {
  const repo = JSON.stringify([on, root]), now = Date.now();
  for (const [key, scan] of scans) {
    if (scan.pollAt <= now || (!scan.pollAt && scan.task.is_done())) scans.delete(key);
  }
  while (current()) {
    let scan = scans.get(repo);
    const pending = scan && !scan.pollAt && !scan.task.is_done();
    const reusable = scan?.status?.code === 0 && Date.now() < scan.pollAt
      && (scan.started >= after || (!urgent && Date.now() < scan.watchAt));
    if (!reusable && (!pending || (visiting && scan.started !== undefined && scan.started < after))) {
      if (!allowInactive && window()?.active === false) return null;
      const next = {};
      next.task = cx.spawn(async cx => {
        await cx.sleep(25); // Let both listeners for a watch batch join before starting Git.
        if (!allowInactive && window()?.active === false) return;
        next.started = Date.now();
        try {
          next.status = await exec("git", ["--no-optional-locks", "-c", "core.fsmonitor=false", "status", "--porcelain=v1", "-z", "--no-renames", "--untracked-files=all"], { cwd: root, on });
        } catch (error) {
          next.error = error;
        } finally {
          const finished = Date.now(), duration = finished - next.started;
          const delay = duration < 500 ? 0 : Math.min(60000, 5 * duration);
          next.watchAt = finished + delay;
          next.pollAt = finished + Math.max(10000, delay);
          if (next.status?.code !== 0 && scans.get(repo) === next) scans.delete(repo);
        }
      });
      scans.set(repo, next);
      scan = next;
    }
    // Resume through our own host task, so another copy's close cannot cancel our follow-up work.
    while (current() && !scan.pollAt && !scan.task.is_done()) await cx.sleep(50);
    if (!current()) return null;
    if (!scan.pollAt) continue; // The scanning copy closed or reloaded.
    return scan;
  }
  return null;
}

function location() {
  const space = spaces().find(s => s.active), f = focused();
  const pane = f?.pane ? panes().find(p => p.pane === f.pane) : null;
  const on = f?.pane === null ? (f.terminal?.includes("/") ? f.terminal.split("/")[0] : null) : space?.machine ?? null;
  return { cwd: pane?.cwd || f?.cwd || space?.folder, on };
}
const standing = () => JSON.stringify(location());
// A place: a repository's top folder, or a folder outside any repository (null: none), on a machine.
const placeKey = (on, root) => JSON.stringify([on, root ?? null]);
// The top folder of the repository `cwd` is in on machine `on`, null when it is in none, or
// undefined when Git could not be asked.
async function topOf(cwd, on) {
  const top = await exec("git", ["rev-parse", "--show-toplevel"], { cwd, on }).catch(() => null);
  return top === null ? undefined : top.code === 0 ? top.stdout.trim() : null;
}
// Absolute paths (from a terminal link) are used as they are.
const under = (root, path) => path.startsWith("/") ? path : `${root.endsWith("/") ? root : root + "/"}${path}`;
const LANG = { ts: "js", tsx: "js", mts: "js", cts: "js", jsx: "js", mjs: "js", toml: "yaml", jsonc: "json", svelte: "html", vue: "html", markdown: "md" };
const MARKDOWN = /\.(md|markdown)$/i;
const PER_FOLDER = 500, TOTAL = 5000;
// How long a press on a file keeps the tree up: at least the platforms' usual double-click time,
// counted like it from the first press, so a double-click's second press still lands on the row.
const DOUBLE_CLICK_MS = 500;

async function directory(path, on) {
  const windowsDirectory = async () => {
    // Windows PowerShell otherwise uses the console code page; exec decodes UTF-8.
    // Links keep directory attributes even when dangling; check their target.
    // Other reparse points (OneDrive's folders) have no LinkType and are folders.
    // PowerShell reads curly single quotes as quotes too, so they're doubled like '.
    const r = await exec("powershell", ["-NoProfile", "-Command", "[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false); & { param($p) @(Get-ChildItem -LiteralPath $p -Force -ErrorAction Stop | Where-Object Name -ne '.git' | Select-Object -First 501 | ForEach-Object { @{ name=$_.Name; dir=($_.PSIsContainer -and (-not ($_.Attributes -band [IO.FileAttributes]::ReparsePoint) -or -not $_.LinkType -or ($_.Target -and [IO.Directory]::Exists(([IO.Path]::Combine([IO.Path]::GetDirectoryName($_.FullName), $_.Target[0])))))) } }) | ConvertTo-Json -Compress } '" + path.replace(/['‘’‚‛]/g, "$&$&") + "'"], { on });
    if (r.code !== 0) throw new Error(r.stderr || "Cannot list this folder");
    const result = JSON.parse(r.stdout || "[]");
    return Array.isArray(result) ? result : [result];
  };
  if (!on && window()?.platform === "windows" && !settings()?.wsl) return windowsDirectory();
  const script = 'n=0; for p in "$1"/* "$1"/.[!.]* "$1"/..?*; do [ -e "$p" ] || [ -L "$p" ] || continue; name=${p##*/}; [ "$name" = .git ] && continue; if [ -d "$p" ]; then kind=d; else kind=f; fi; printf "%s\\0%s\\0" "$kind" "$name"; n=$((n+1)); [ "$n" -gt 500 ] && break; done; test -d "$1"';
  let r;
  try { r = await exec("sh", ["-c", script, "files", path], { on }); }
  catch (e) {
    if (on && String(e).includes("cannot start sh: program not found")) return windowsDirectory();
    throw e;
  }
  if (r.code !== 0) throw new Error(r.stderr || "Cannot list this folder");
  const fields = r.stdout.split("\0"), out = [];
  for (let i = 0; i + 1 < fields.length; i += 2) out.push({ name: fields[i + 1], dir: fields[i] === "d" });
  return out;
}

export default class Files extends View {
  init(_props, cx) {
    // The tab menu is a popup copy of this mod: it only draws the menu (see tabMenu).
    if (props()?.menu) return;
    // The word search: the one under way or shown ({ n, key, over, from, text, word, ignored, jump,
    // list, failed, visible }, or { n, key, over, message, visible } for a pick message); null when
    // none. `searches` numbers them, so each list starts at its top.
    this.search = null; this.searches = 0;
    // The app keeps key bindings for as long as it runs: bind them once, never while checking.
    if (!checking() && !globalThis[Symbol.for("meadow-files.keys.v3")]) {
      cx.bind_keys(KEYS);
      globalThis[Symbol.for("meadow-files.keys.v3")] = true;
    }
    // Each place's open folders and tabs, kept across restarts (see places.js).
    this.places = readPlaces(localStorage.getItem("places")); this.tabs = noTabs();
    // Git's answers, per machine: folder -> its repository's top (null: none); and where Git is being asked about.
    this.tops = new Map(); this.asking = null;
    // A file tab being dragged along the strip, and the file tab under the pointer; null when none.
    this.dragged = this.over = null;
    // Scrolling at an edge while dragging: -1 left, 1 right, 0 none; and its repeating step.
    this.edgeWay = 0; this.edgeTimer = null; this.pressAt = null; this.dragMoved = false;
    // This copy of the panel, so a tab menu's choice reaches only the panel it was opened from.
    this.copy = Math.random();
    // Each open tab's content, by path: { code, markdown, scroll, sourceView, fileError }. Only this place's.
    this.views = new Map();
    // The tab strip's position, so the shown tab can be brought into view.
    this.stripScroll = ScrollHandle.new();
    // The tree's position, kept while a file tab shows; a new place's tree starts at the top.
    this.treeScroll = ScrollHandle.new();
    // What holds the keyboard while the results show, so Esc closes them.
    this.resultsFocus = cx.focus_handle();
    // What holds the keyboard on formatted Markdown, so Ctrl-F reaches it.
    this.markdownFocus = cx.focus_handle();
    // What takes the keyboard on a press of Back or Forward while it can step: the press takes it
    // from the editor, and with nothing in the panel to take it Herdr shows the terminal focused
    // until the step gives it back to the editor. A dimmed chip takes nothing.
    this.backFocus = cx.focus_handle();
    this.forwardFocus = cx.focus_handle();
    // Each tab's find box, by place key, then path (see openFind); this copy's for as long as it
    // lives, never saved. A tab closed forgets its box. A find is { path, field, query, open,
    // typing, view, text, starts, index, at }: the tab's own field; the query `starts` were found
    // for; whether the bar is open (hidden while its tab is not shown); whether the field has the
    // keyboard; the match cache for that view's editor (null, null, [] while closed or after its
    // editor is dropped); the current match in `starts` and where it starts (-1 none).
    this.finds = new Map();
    this.entries = new Map(); this.folders = new Set(); this.pending = new Set(); this.marks = {};
    this.openedAt = shared(OPEN)?.at; // a request from before this copy started is stale
    this.menuAt = shared(MENU)?.at; // likewise a menu choice
    this.locate(cx);
    cx.timer.every(500, cx => this.refreshIfDue(cx));
  }

  refreshIfDue(cx) {
    const active = window()?.active !== false, context = this.context;
    const refocused = active && this.windowActive === false;
    this.windowActive = active;
    if (!context) return;
    if (refocused && (context.dirtyAt || !context.watch)) context.catchUp = true;
    if (!active || this.loading) return;
    const now = Date.now();
    if (context.catchUp || (context.dirtyAt && now >= context.watchAt) || now >= context.pollAt) this.refresh(cx);
  }

  watch(root, context, cx) {
    if (context.on || context.watch?.root === root) return;
    context.watch?.pending?.cancel();
    const watch = { root };
    context.watch = watch;
    cx.spawn(async cx => {
      try {
        while (this.context === context && context.watch === watch) {
          watch.pending = watchFolder(root);
          const paths = await watch.pending;
          if (paths.length && context.watch === watch && this.current(context)) {
            context.dirtyAt = Date.now() + 1;
            this.refreshIfDue(cx);
          }
        }
      } catch {
        if (context.watch === watch) context.watch = null;
      }
    });
  }

  current(context) {
    return this.context === context;
  }

  async loadFolder(path, context) {
    const { on, root } = context;
    const entries = await directory(path ? under(root, path) : root, on);
    if (!this.current(context) || (path && !this.folders.has(path))) return;
    const used = [...this.entries.entries()].filter(([p]) => p !== path).reduce((n, [, e]) => n + e.length, 0);
    this.entries.set(path, entries.slice(0, Math.max(0, Math.min(PER_FOLDER, TOTAL - used))).sort((a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name)));
    if (entries.length > PER_FOLDER || used + entries.length > TOTAL) this.limited = true;
  }

  // Where the focused pane stands is new (another folder or machine): find its place. A folder
  // Git has answered for, or one under a repository top Git has given, is placed at once (and Git
  // checks a guess); any other waits for Git while the panel stays as it is. So a `cd` within the
  // repository shown changes nothing, and coming back to a folder is instant.
  locate(cx) {
    const { cwd, on } = location(), at = standing(), tops = this.tops.get(on);
    const top = !cwd ? null : tops ? knownTop(tops, cwd) : undefined;
    if (top !== undefined) this.settle(at, cwd, on, top ?? cwd, cx);
    if (!cwd || tops?.has(cwd) || this.asking === at) return;
    this.asking = at;
    cx.spawn(async cx => {
      const answer = await topOf(cwd, on);
      if (this.asking === at) this.asking = null;
      if (answer !== undefined) this.remember(on, cwd, answer);
      // Focus moved on meanwhile: the answer is only remembered. Git not reached: a guess stands,
      // and a folder without one is its own place, as outside a repository.
      if (standing() !== at || (answer === undefined && this.context?.at === at)) return;
      this.settle(at, cwd, on, answer ?? cwd, cx);
      cx.notify();
    });
  }

  remember(on, cwd, top) {
    if (!this.tops.has(on)) this.tops.set(on, new Map());
    rememberTop(this.tops.get(on), cwd, top);
  }

  // The panel stands at `at`: folder `cwd` on machine `on`, in the place rooted at `root`. In the
  // place shown, only that folder changes, nothing visible. Another place: the one left keeps its
  // open folders and tabs and the new one's come back (none for a place not kept), its tree from
  // the top. A place keeps no editors: the shown tab loads again on the next render.
  settle(at, cwd, on, root, cx) {
    const next = placeKey(on, root);
    if (next === this.context?.key) { this.context.at = at; this.context.cwd = cwd; return; }
    this.search = null;
    if (this.context) this.context.watch?.pending?.cancel();
    const leaving = this.context && [this.context.key, { folders: [...this.folders], tabs: this.tabs }];
    // Another panel with the same props may have written since: start from the store.
    if (!checking()) this.places = readPlaces(localStorage.getItem("places"));
    for (const path of [...this.views.keys()]) this.drop(path);
    const saved = placeIn(this.places, next);
    this.context = { key: next, at, cwd, root, on, dirtyAt: 0 }; this.root = root; this.on = on; this.entries = new Map(); this.folders = new Set(saved.folders);
    this.pending = new Set(); this.marks = {}; this.error = null; this.limited = false;
    this.loading = false; this.held = null; this.revealed = undefined; // a new strip: show its tab
    this.tabs = saved.tabs;
    // Tabs closed by another copy since forget their find boxes.
    for (const path of [...(this.finds.get(next)?.keys() ?? [])]) if (!this.tabs.open.includes(path)) this.forgetFind(next, path);
    this.endTabDrag();
    this.treeScroll.scroll_to_item(0);
    if (this.tabs.open.length) this.stripScroll.scroll_to_item(0); // a new place's file tabs start at their beginning
    this.keep(leaving); // the place left is saved, then the place entered as the most recently visited
    this.refresh(cx, true);
  }

  // Saves this place's open folders and tabs, as the most recently visited, for after a restart
  // too; `leaving` ([key, kept]): the place just left, saved first. Never while `herdr-app check` runs.
  keep(leaving = null) {
    // Another panel with the same props may have written since: start from the store.
    if (!checking()) this.places = readPlaces(localStorage.getItem("places"));
    this.keptTabs = this.tabs;
    let changed = leaving ? savePlace(this.places, ...leaving) : false;
    changed = savePlace(this.places, this.context.key, { folders: [...this.folders], tabs: this.tabs }) || changed;
    if (changed && !checking()) localStorage.setItem("places", writePlaces(this.places));
  }

  // Lists the place's tree again and reads its change marks; `visiting`: the place was just entered.
  refresh(cx, visiting = false) {
    const context = this.context, { cwd, on, root } = context;
    const now = Date.now();
    if (!root) {
      context.catchUp = false;
      context.dirtyAt = 0;
      context.pollAt = now + 10000;
      return;
    }
    if (this.loading) return;
    if (context.catchUp && !context.dirtyAt) context.dirtyAt = now + 1;
    const request = {
      after: visiting ? now + 1 : context.dirtyAt || (context.lastStatus ?? -1) + 1,
      visiting,
      urgent: visiting || context.catchUp,
      allowInactive: visiting,
    };
    context.catchUp = false;
    context.pollAt = context.watchAt = now + 10000;
    this.loading = true;
    this.limited = false;
    cx.spawn(async cx => {
      try {
        this.watch(root, context, cx);
        const dirtyAtListing = context.dirtyAt;
        for (const path of ["", ...this.folders]) {
          if (!this.current(context)) return;
          if (!path) await this.loadFolder(path, context);
          // An open folder that can no longer be listed (gone since it was opened or saved) closes.
          else if (this.folders.has(path)) await this.loadFolder(path, context).catch(() => { if (this.current(context) && this.folders.has(path)) this.toggle(path, cx); });
        }
        const top = await topOf(cwd, on);
        if (!this.current(context)) return;
        if (top !== undefined) {
          this.remember(on, cwd, top);
          // Git now puts the folder in another place (a repository made or removed, or a guess put
          // right): the panel finds its place again, unless the pane has left that folder since.
          if (placeKey(on, top ?? cwd) !== context.key) { if (context.cwd === cwd) context.at = null; return; }
        }
        const marks = {};
        let covered = dirtyAtListing;
        if (top) {
          const scan = await repoStatus(root, on, request, cx, () => this.context === context);
          if (!scan || !this.current(context)) return;
          const { status, started, pollAt, watchAt } = scan;
          context.lastStatus = started;
          context.pollAt = pollAt;
          context.watchAt = watchAt;
          covered = Math.min(dirtyAtListing, started);
          if (request.urgent && request.after > started) context.catchUp = true;
          if (status?.code === 0) for (const entry of status.stdout.split("\0").filter(Boolean).slice(0, TOTAL)) {
            const xy = entry.slice(0, 2);
            marks[under(root, entry.slice(3))] = xy === "??" || xy.includes("A") ? "A" : xy.includes("U") ? "U" : xy.includes("D") ? "D" : "M";
          }
        } else {
          context.watchAt = Date.now();
        }
        if (!this.current(context)) return;
        if (context.dirtyAt <= covered) context.dirtyAt = 0;
        this.marks = marks; this.error = null;
      } catch (e) { if (this.current(context)) this.error = String(e); }
      finally {
        if (this.context === context) this.loading = false;
        cx.notify();
      }
    });
  }

  toggle(path, cx) {
    if (this.folders.has(path)) {
      for (const folder of [...this.folders]) if (folder === path || folder.startsWith(path + "/")) {
        this.folders.delete(folder);
        this.entries.delete(folder);
      }
    } else {
      this.folders.add(path);
      if (!this.entries.has(path) && !this.pending.has(path)) {
        const context = this.context;
        this.pending.add(path);
        cx.spawn(async cx => {
          try { await this.loadFolder(path, context); }
          catch (e) { if (this.current(context)) this.error = String(e); }
          finally { if (this.context === context) this.pending.delete(path); cx.notify(); }
        });
      }
    }
    this.keep();
    cx.notify();
  }

  // One tab's content. line: a link asked for this file at a line, so it shows as source there even when it's Markdown.
  // col: the caret's column on that line; focus: the file takes the keyboard (a jump from the search).
  load(path, cx, line, col = 0, focus = false) {
    // A tab whose find box is open comes back as source.
    const view = { code: null, markdown: null, fileError: null, sourceView: line != null || this.source() || Boolean(this.findOf(path)?.open) };
    this.views.set(path, view);
    const context = this.context, root = this.root, on = this.on;
    const live = () => this.views.get(path) === view && this.current(context);
    cx.spawn(async cx => {
      try {
        const text = await readTextFile(under(root, path), { on });
        if (!live()) return;
        if (text === null) { view.fileError = "This file is no longer available"; return; }
        if (text.includes("\0")) { view.fileError = "Binary file · no text preview"; return; }
        const t = theme(), ext = path.includes(".") ? path.split(".").pop() : "txt";
        const value = text.length > 400000 ? text.slice(0, 400000) + "\n… (file truncated)" : text;
        // Formatted Markdown scrolls by its own handle (made here, not in render), which keeps its
        // place while another tab or its source shows.
        if (MARKDOWN.test(path)) { view.markdown = value; view.scroll = ScrollHandle.new(); }
        view.code = EditorState.new({ language: LANG[ext] ?? ext, readonly: true, soft_wrap: this.wrap(), value,
          syntax: { keyword: t.ansi5, string: t.ansi2, comment: t.dim, function: t.ansi4, type: t.ansi3, number: t.ansi1, constant: t.ansi6,
            heading: t.accent, code: t.ansi6, link: t.ansi4, quote: t.muted, list: t.ansi3 } });
        const find = this.findOf(path), open = find?.open;
        // A tab whose box is open comes back on its current match, unless a line was asked.
        const at = line != null ? lineOffset(view.code.value(), line, col) : open && find.at >= 0 ? Math.min(find.at, value.length) : null;
        if (at > 0) view.code.set_selected_range({ start: at, end: at });
        if (open) this.syncFind(find, view, at ?? 0);
        if (focus) view.code.focus();
      } catch { if (live()) view.fileError = "Cannot preview this file (binary, too large, or unreadable)"; }
      finally { cx.notify(); }
    });
  }

  // Frees a tab's editor and scroll handle once its tab closes or the panel leaves its place.
  drop(path) {
    const view = this.views.get(path), find = this.findOf(path);
    view?.code?.release(); view?.scroll?.release();
    // Its find box's matches go with its editor; its query, `open` and `at` stay with the tab.
    if (find?.view === view) { find.view = null; find.text = null; find.starts = []; }
    this.views.delete(path);
  }

  // The find box of tab `path` in this place, or null.
  findOf(path) { return this.finds.get(this.context?.key)?.get(path) ?? null; }

  // A tab's find box goes for good (its tab closed): its field is freed.
  forgetFind(key, path) {
    const finds = this.finds.get(key), find = finds?.get(path);
    if (!find) return;
    find.field.release();
    finds.delete(path);
  }

  // A tab closed: its find box goes, then its editor.
  shut(path) { this.forgetFind(this.context.key, path); this.drop(path); }

  // keep: a double-click or a link, so the tab stays; otherwise the preview tab shows it.
  // line, col, focus: where the caret goes and whether the file takes the keyboard (see load).
  open(path, cx, keep, line, col = 0, focus = false) {
    const { tabs, closed } = openTab(this.tabs, path, keep);
    this.tabs = tabs; this.held = null;
    for (const gone of closed) this.shut(gone);
    // A line asked of an open tab loads it again there, as a newly opened one would be.
    if (line != null) this.drop(path);
    if (!this.views.has(path)) this.load(path, cx, line, col, focus);
  }

  // F12 in a file's source: the whole word at the caret, or the selection on one line, is
  // searched in the place's folder. A caret on no word or a selection over lines says so instead.
  find(cx) {
    const active = this.tabs.active, file = this.held === active ? null : active, view = file ? this.views.get(file) : null;
    if (!view?.code || (view.markdown != null && !view.sourceView)) return;
    const value = view.code.value(), range = view.code.selected_range(), key = this.context.key;
    const from = { path: file, ...lineAt(value, Math.min(range.start, range.end)) };
    const pick = pickSearch(value, range);
    if (pick.error) {
      this.search = { n: ++this.searches, key, over: file, message: pick.error, visible: true };
      this.resultsFocus.focus();
      cx.notify();
      return;
    }
    this.runSearch({ key, over: file, from, text: pick.text, word: pick.word, ignored: false, jump: true }, cx);
  }

  // Runs rg for `search`. One from F12 (jump) keeps the file shown up to 250 ms, so a quick answer
  // shows without a flash of "Searching…", and goes straight to the one definition when there is
  // one; a search run again from the Ignored chip shows "Searching…" at once and never jumps. An
  // answer comes too late once its search is closed or replaced, or the place has changed.
  runSearch(search, cx) {
    search.n = ++this.searches; search.list = null; search.failed = null; search.visible = !search.jump;
    this.search = search;
    const answered = () => search.list || search.failed;
    if (search.jump) cx.timer.after(250, cx => { if (this.search === search && !answered()) { this.showSearch(search); cx.notify(); } });
    const { root, on } = this.context;
    cx.spawn(async cx => {
      let result, error;
      try { result = await exec("rg", searchArgs(search.text, search.word, search.ignored), { cwd: root, on }); } catch (e) { error = e; }
      if (this.search !== search) return;
      search.failed = searchFailure(result, error);
      if (!search.failed) search.list = listMatches(parseMatches(result.stdout), search.text);
      // A single definition on the line the search started from is where the caret already is:
      // list its uses instead of jumping to the same line.
      const s = search.list?.single;
      const single = search.jump && s && !(s.path === search.from.path && s.line === search.from.line) ? s : null;
      if (single) {
        this.jumpTo({ path: single.path, line: single.line, col: matchColumn(single.text, search.text, search.word) }, cx);
        return;
      }
      this.showSearch(search);
      cx.notify();
    });
  }

  // The results take the panel's body, and the keyboard when they first show; an answer for a
  // view already shown (an Ignored re-run) leaves the keyboard where it is.
  showSearch(search) {
    if (search.visible) return;
    search.visible = true;
    this.resultsFocus.focus();
  }

  // Esc or ×: the results close and the file they were opened over shows again, with the keyboard.
  closeSearch(cx) {
    const over = this.search?.over;
    this.search = null;
    this.views.get(over)?.code?.focus();
    cx.notify();
  }

  // Ctrl-F: the shown tab's find box opens (made with an empty query and its own field the first
  // time), its query all selected in the field with the keyboard, and the query is looked for as
  // typing would. With the box already open it only takes the keyboard back to the field.
  // Formatted Markdown shows its source first, for this tab only (the remembered choice stays).
  openFind(cx) {
    const active = this.tabs.active, file = this.held === active ? null : active, view = file ? this.views.get(file) : null;
    if (!view?.code) return;
    if (view.markdown != null) view.sourceView = true;
    let find = this.findOf(file);
    if (!find) {
      const field = InputState.new({ placeholder: "Find" });
      find = { path: file, field, query: "", open: false, typing: false, view: null, text: null, starts: [], index: -1, at: -1 };
      field.on("change", (_e, cx) => this.typeFind(find, cx));
      field.on("submit", (e, cx) => e.shift ? this.stepFind(find, -1, cx) : this.toEditor(find, cx));
      field.on("focus", (_e, cx) => { find.typing = true; cx.notify(); });
      field.on("blur", (_e, cx) => { find.typing = false; cx.notify(); });
      const key = this.context.key;
      if (!this.finds.has(key)) this.finds.set(key, new Map());
      this.finds.get(key).set(file, find);
    }
    find.field.set_selected_range({ start: 0, end: find.query.length });
    find.field.focus();
    if (find.open) { cx.notify(); return; } // Ctrl-F with the box open: back to its field
    find.open = true; find.view = view; find.text = view.code.value();
    this.seek(find, cx);
  }

  // Typing in the field: the new query is looked for.
  typeFind(find, cx) {
    const query = find.field.value();
    if (query === find.query) return;
    find.query = query;
    this.seek(find, cx);
  }

  // Selects the first match at or after the start of the editor's selection, as typing does; none
  // leaves the selection as it is. The field keeps the keyboard.
  seek(find, cx) {
    const range = find.view.code.selected_range();
    find.starts = findMatches(find.text, find.query);
    find.index = firstAtOrAfter(find.starts, Math.min(range.start, range.end));
    this.selectMatch(find, true);
    cx.notify();
  }

  // Enter in the field: the editor takes the keyboard and shows the current match selected.
  toEditor(find, cx) { find.view.code.focus(); cx.notify(); }

  // Enter (1) or Shift-Enter (-1), in the editor or (-1) in the field: the next or previous match
  // from the editor's selection, wrapping, a find step in the history; the editor has the keyboard
  // after. With no matches it only takes the keyboard.
  stepFind(find, way, cx) {
    const code = find.view.code;
    if (find.starts.length) {
      const range = code.selected_range();
      const from = { path: find.path, ...lineAt(find.text, Math.min(range.start, range.end)) };
      find.index = nextMatch(find.starts, range, find.query.length, way);
      this.selectMatch(find, false);
      recordFind(jumps, this.context.key, from, { path: find.path, ...lineAt(find.text, find.at) });
    } else code.focus();
    cx.notify();
  }

  // Selects the current match. The editor scrolls to its selection when it takes the keyboard
  // (and paints it only while it has it); `typing` hands the keyboard back to the field.
  selectMatch(find, typing) {
    if (find.index < 0) return;
    const start = find.at = find.starts[find.index], code = find.view.code;
    code.set_selected_range({ start, end: start + find.query.length });
    code.focus();
    if (typing) find.field.focus();
  }

  // The tab's editor is new (loaded again) or the caret was put at `at` (a history step or a
  // load at a line): its matches are found again for a new editor, and the current match is the
  // one starting at `at`, selected, or else the first after it, unselected.
  syncFind(find, view, at) {
    if (find.view !== view) { find.view = view; find.text = view.code.value(); find.starts = findMatches(find.text, find.query); }
    find.index = firstAtOrAfter(find.starts, at);
    if (find.index < 0 || find.starts[find.index] !== at) return;
    find.at = at;
    view.code.set_selected_range({ start: at, end: at + find.query.length });
  }

  // Esc (field or editor) or ×: the box closes, the match still selected (so F12 searches it), the
  // editor with the keyboard. Esc may arrive twice (key handler and binding): the second does nothing.
  closeFind(find, cx) {
    if (!find.open) return;
    const code = find.view.code;
    find.open = false; find.view = find.text = null; find.starts = [];
    code.focus();
    cx.notify();
  }

  // Goes to spot `to` ({ path, line, col }): a jump to another file is recorded in the place's
  // history for Back and Forward, the results close and `to` opens as a kept tab with the caret
  // there. It takes the keyboard when the results never showed, or held it; a jump from results
  // that lost the keyboard leaves it where it is.
  jumpTo(to, cx) {
    const focus = !this.search?.visible || this.resultsFocus.is_focused();
    this.record(to);
    this.search = null;
    this.open(to.path, cx, true, to.line, to.col, focus);
    cx.notify();
  }

  // The file being left by a change of the shown file: the one shown, or with the tree up, the one
  // shown last; null when no file tab is open.
  left() { return this.tabs.active ?? this.tabs.used.at(-1) ?? null; }

  // Where `path` stands: its caret's line and column (the selection's start), or line null when it
  // has no caret to go back to (not loaded, unreadable, or Markdown shown formatted).
  here(path) {
    const view = this.views.get(path);
    if (!view?.code || (view.markdown != null && !view.sourceView)) return { path, line: null, col: 0 };
    const range = view.code.selected_range();
    return { path, ...lineAt(view.code.value(), Math.min(range.start, range.end)) };
  }

  // The shown file is about to change to `to`: the place's history records the file left, at its
  // caret's line, and `to`. Call it before the tabs change, while the file left still has its editor.
  record(to) {
    const left = this.left();
    recordStep(jumps, this.context.key, left === null ? null : this.here(left), to);
  }

  // Back (-1) or Forward (1): the spot it stands on takes the caret's line of the file left (a step
  // adds no spot), then the step's spot shows. An open tab shows as it is, scroll kept, the caret
  // put on the spot's line only when it is on another one; a tab open but not loaded since its
  // place came back loads at the line; a closed one opens again as a kept tab at its line. A file
  // gone since shows load's "no longer available", and the step still counts. Nothing happens
  // past either end.
  step(way, cx) {
    const key = this.context.key;
    if (!canStep(jumps, key, way)) return;
    const left = this.left();
    if (left !== null) markSpot(jumps, key, this.here(left));
    const spot = stepJump(jumps, key, way);
    this.search = null; this.held = null;
    const view = this.views.get(spot.path);
    if (!this.tabs.open.includes(spot.path)) this.open(spot.path, cx, true, spot.line, spot.col, true);
    else {
      this.tabs = showTab(this.tabs, spot.path);
      if (!view) this.load(spot.path, cx, spot.line, spot.col, true);
      else if (view.code) {
        if (spot.line != null) {
          const value = view.code.value(), range = view.code.selected_range(), at = lineOffset(value, spot.line, spot.col);
          if (lineAt(value, Math.min(range.start, range.end)).line !== spot.line && at !== null) view.code.set_selected_range({ start: at, end: at });
          // A step to a spot in a tab whose box is open shows the box, the match at the spot selected.
          const find = this.findOf(spot.path);
          if (find?.open && at !== null) this.syncFind(find, view, at);
        }
        if (view.markdown == null || view.sourceView) view.code.focus();
      }
    }
    cx.notify();
  }

  // A press on a file previews it, and the tree stays up a double-click's time from that press,
  // so a double-click's second press (click_count 2) still lands on the file's row and keeps it.
  openFromTree(path, cx, clicks) {
    this.record({ path, line: null, col: 0 });
    this.open(path, cx, clicks >= 2);
    if (clicks < 2) {
      // Only this press's timer ends its hold: an earlier press of the same file must not cut it short.
      const press = this.press = (this.press ?? 0) + 1;
      this.held = path;
      cx.timer.after(DOUBLE_CLICK_MS, cx => { if (this.press === press && this.held === path) { this.held = null; cx.notify(); } });
    }
    cx.notify();
  }

  // The file left keeps its caret's line in the history when its tab closes.
  close(path) {
    if (path === this.left()) markSpot(jumps, this.context.key, this.here(path));
    this.tabs = closeTab(this.tabs, path);
    this.shut(path);
  }

  openRequested(cx) {
    const request = shared(OPEN);
    if (!request || request.at === this.openedAt) return;
    this.openedAt = request.at;
    const root = this.root?.endsWith("/") ? this.root : `${this.root}/`;
    const path = this.root && request.path.startsWith(root) ? request.path.slice(root.length) : request.path;
    // A link to the file under the results must show its line, not the results.
    this.search = null;
    this.record({ path, line: request.line ?? null, col: 0 });
    this.open(path, cx, true, request.line);
  }

  // A choice from a tab menu opened on this copy, in the place it was opened in.
  menuChosen() {
    const request = shared(MENU);
    if (!request || request.at === this.menuAt) return;
    this.menuAt = request.at;
    if (request.copy !== this.copy || request.place !== this.context?.key) return;
    const left = this.left();
    const { tabs, closed } = closeTabs(this.tabs, request.path, request.which);
    this.tabs = tabs;
    // The file left keeps its caret's line when its tab closes (see close).
    if (closed.includes(left)) markSpot(jumps, this.context.key, this.here(left));
    for (const gone of closed) this.shut(gone);
  }

  rows(prefix, depth, out, t) {
    if (out.length >= TOTAL || depth > 40) return out;
    const P = pixel();
    for (const entry of this.entries.get(prefix) ?? []) {
      if (out.length >= TOTAL) break;
      const path = prefix ? `${prefix}/${entry.name}` : entry.name, open = this.folders.has(path), mark = this.marks[under(this.root, path)];
      out.push(h_flex().id(`file-${path}`).h(28).flex_none().pl(8 + depth * 18).pr(8).gap(7).items_center().rounded(rad(7)).cursor_pointer().hover(s => s.bg(t.hover))
        .when(entry.dir, el => el.on_click((_e, cx) => this.toggle(path, cx)))
        .when(!entry.dir, el => el.on_mouse_down("left", (e, cx) => this.openFromTree(path, cx, e.click_count)))
        .child(entry.dir ? iconFor("meadow-files", `chevron-${open ? "down" : "right"}`, 12).flex_none().text_color(t.dim) : div().w(P ? ICON : 12).flex_none())
        .child(iconFor("meadow-files", entry.dir ? "folder" : "file", 14).flex_none().text_color(t.muted))
        .child(div().flex_1().min_w(0).truncate().child(entry.name))
        .when(Boolean(mark), el => el.child(div().text_size(ts(11)).text_color(mark === "A" ? t.ansi2 : mark === "D" || mark === "U" ? t.ansi1 : t.blocked).child(mark))));
      if (entry.dir && open) this.rows(path, depth + 1, out, t);
    }
    return out;
  }

  // Soft wrap is on unless the person turned it off; kept across restarts.
  wrap() { return localStorage.getItem("wrap") !== "0"; }
  // Markdown shows formatted unless the person chose its source; kept across restarts.
  source() { return localStorage.getItem("source") === "1"; }
  toggleSource(view) {
    if (view?.markdown == null) return;
    view.sourceView = !view.sourceView;
    localStorage.setItem("source", view.sourceView ? "1" : "0");
  }

  chip(t, id, label, on, action) {
    const P = pixel();
    return div().id(id).flex_none().when(P, el => el.h(24).px(6).flex().items_center().whitespace_nowrap()).when(!P, el => el.px(6).py(1).rounded(5)).cursor_pointer().text_size(ts(11.5))
      .text_color(on ? t.accent : t.dim).when(P, el => el.border(BORDER)).when(!P, el => el.border_1()).border_color(on ? t.accent : t.border).hover(s => s.bg(t.hover))
      .on_click(action).child(label);
  }

  // A chip that does something (Back, Forward) rather than toggle: `chip`'s box, muted while
  // `live`, dimmed and inert when not.
  action(t, id, label, live, run) {
    const P = pixel();
    return div().id(id).flex_none().when(P, el => el.h(24).px(6).flex().items_center().whitespace_nowrap()).when(!P, el => el.px(6).py(1).rounded(5)).text_size(ts(11.5))
      .when(P, el => el.border(BORDER)).when(!P, el => el.border_1()).border_color(t.border)
      .when(live, el => el.text_color(t.muted).cursor_pointer().hover(s => s.bg(t.hover)).on_click(run))
      .when(!live, el => el.text_color(t.dim).opacity(0.5))
      .child(label);
  }

  // The search's results, in place of the file they were opened over, holding the keyboard so Esc
  // closes them. The header: what was searched (in the editor's font), how many lines matched,
  // the Ignored chip (search the files Git ignores too) and ×. The body: the matching lines by
  // file, a click on one going there; or "Searching…", no matches, or what went wrong. A caret on
  // no word or a selection over lines shows only its message and ×.
  results(t, search, font) {
    const P = pixel(), message = search.message, list = search.list;
    const note = (text) => div().p(8).text_size(ts(12)).text_color(t.dim).when(P, pixelText).child(text);
    const header = h_flex().flex_none().h(P ? 28 : 26).px(14).gap(8).items_center().text_size(ts(12)).border_b(1).border_color(t.border)
      .when(!message, el => el.child(div().min_w(0).truncate().font_family(font.font_family).child(search.text)))
      .when(!message && !search.failed, el => el.child(div().flex_none().text_color(t.dim).child(list ? countText(list.count, list.cut) : "")))
      .child(div().flex_1())
      .when(!message, el => el.child(this.chip(t, "files-results-ignored", "Ignored", search.ignored, (_e, cx) => {
        const { key, over, from, text, word } = search;
        this.runSearch({ key, over, from, text, word, ignored: !search.ignored, jump: false }, cx);
        cx.notify();
      })))
      .child(div().id("files-results-close").flex_none().text_color(t.dim).hover(s => s.text_color(t.foreground))
        .accessibility_label("Close").tooltip("Close")
        .on_click((_e, cx) => this.closeSearch(cx)).child(iconFor("pane", "close", 12)))
      .when(P, el => pixelText(el).whitespace_nowrap());
    const content = [];
    if (message) content.push(note(message));
    else if (search.failed) content.push(note(search.failed));
    else if (!list) content.push(note("Searching…"));
    else if (list.count === 0) content.push(h_flex().p(8).text_size(ts(12)).text_color(t.dim)
      .child(div().when(P, el => pixelText(el).whitespace_nowrap()).child("No matches for ")).child(div().min_w(0).truncate().font_family(font.font_family).child(search.text)));
    else {
      for (const { path, rows } of list.groups) {
        content.push(div().id(`files-result-group-${path}`).flex_none().px(8).pt(6).pb(2).text_size(ts(11.5)).text_color(t.dim).truncate().when(P, pixelText).child(path));
        for (const row of rows) content.push(h_flex().id(`files-result-${path}:${row.line}`).h(28).flex_none().px(8).gap(8).items_center()
          .rounded(rad(7)).cursor_pointer().hover(s => s.bg(t.hover)).font_family(font.font_family).text_size(font.font_size)
          .on_click((_e, cx) => this.jumpTo({ path, line: row.line, col: matchColumn(row.text, search.text, search.word) }, cx))
          .child(div().w(44).flex_none().text_right().text_color(t.dim).child(String(row.line)))
          .child(div().flex_1().min_w(0).truncate().whitespace_nowrap().child(row.text.trimStart())));
      }
      if (list.cut) content.push(note(`Only the first ${MAX_MATCHES} matches are shown`));
    }
    return v_flex().id("files-results").flex_1().min_h(0).track_focus(this.resultsFocus)
      .on_key_down((e, cx) => { if (e.keystroke === "escape") { cx.stop_propagation(); this.closeSearch(cx); } })
      .child(header)
      .child(v_flex().id(`files-results-${search.n}`).flex_1().min_h(0).overflow_y_scrollbar().p(6).children(content));
  }

  // The find box, one row between the tab strip and the file, outside the editor's key context:
  // the tab's field (the query in the pixel font in Pixel, the editor's font in Smooth), "k of N"
  // or "No matches" (none for an empty query) and ×.
  findBar(t, find, font) {
    const P = pixel(), label = findLabel(find.query, find.index, find.starts.length);
    return h_flex().id("files-find").flex_none().h(P ? 36 : 34).px(8).gap(8).items_center().text_size(ts(12)).border_b(1).border_color(t.border)
      .key_context("MeadowFilesFind")
      .on_action(FIND_CLOSE, (_e, cx) => this.closeFind(find, cx))
      .on_action(FIND_PREV, (_e, cx) => this.stepFind(find, -1, cx))
      .on_key_down((e, cx) => { if (e.keystroke === "escape") { cx.stop_propagation(); this.closeFind(find, cx); } })
      .child(div().id("files-find-field").flex_1().min_w(0).h(P ? 28 : 26).px(8).flex().items_center().rounded(rad(6))
        .when(P, el => el.border(BORDER)).when(!P, el => el.border_1()).border_color(find.typing ? t.accent : t.border).cursor_text()
        .child(Input.new(find.field).h_full().text_color(t.foreground).when(P, pixelText).when(!P, el => el.font_family(font.font_family).text_size(12))))
      .when(label !== "", el => el.child(div().flex_none().whitespace_nowrap().text_color(t.dim).child(label)))
      .child(div().id("files-find-close").flex_none().text_color(t.dim).hover(s => s.text_color(t.foreground))
        .accessibility_label("Close").tooltip("Close").on_click((_e, cx) => this.closeFind(find, cx)).child(iconFor("pane", "close", 12)))
      .when(P, el => pixelText(el).whitespace_nowrap());
  }

  // A tab in the strip, as wide as its content so the whole name and the × show; the strip
  // scrolls instead of shrinking it. Smooth: rounded, the shown one with a 1 px border; Pixel:
  // square, the shown one with the 2 px accent border and the others a clear one.
  tab(t, id, shown, tip) {
    const P = pixel();
    return h_flex().id(id).flex_none().h(P ? 28 : 26).px(P ? 6 : 8).gap(6).items_center().cursor_pointer()
      .rounded(rad(6)).when(P, el => el.border(BORDER)).when(!P, el => el.border_1()).border_color(shown ? (P ? t.accent : t.border) : CLEAR)
      .when(shown, el => el.bg(t.selected)).hover(s => s.bg(t.hover)).text_color(shown ? t.foreground : t.muted).tooltip(tip);
  }

  // Ends a drag of a file tab, and its scrolling at an edge.
  endTabDrag() {
    this.dragged = this.over = null; this.pressAt = null; this.dragMoved = false;
    this.stopEdge();
  }

  cancelTabDrag(cx) {
    if (this.dragged === null) return;
    this.endTabDrag();
    cx.notify();
  }

  stopEdge() {
    this.edgeTimer?.cancel();
    this.edgeTimer = null; this.edgeWay = 0;
  }

  // A pointer move while a file tab is dragged: within EDGE px of either end of the file tabs,
  // and in their height, the strip steps that way until the pointer leaves the edge or the drag
  // ends. Event positions are window px, hence the zoom. It starts only once the pointer has moved
  // a few px from the press, so a slow click stays a click.
  edgeScroll(e, cx) {
    const edge = EDGE * settings().zoom, { x, y } = e.local_position, { width, height } = e.bounds;
    if (this.dragged !== null && !this.dragMoved && this.pressAt) {
      this.dragMoved = Math.hypot(e.position.x - this.pressAt.x, e.position.y - this.pressAt.y) >= 4 * settings().zoom;
    }
    const dragging = this.dragged !== null && this.dragMoved && e.pressed_button === "left" && y >= 0 && y <= height;
    const way = !dragging ? 0 : x >= 0 && x < edge ? -1 : x <= width && x > width - edge ? 1 : 0;
    if (way === this.edgeWay) return;
    this.stopEdge();
    if (way) { this.edgeWay = way; this.edgeTimer = cx.timer.every(EDGE_STEP_MS, cx => this.edgeStep(cx)); }
  }

  // One step at an edge: the next file tab past the one under the pointer comes into view at that
  // edge, under the pointer, and takes the landing line (the pointer hasn't moved, so no tab's
  // move handler does it), so a release there lands on it. Once the first or last tab is reached,
  // it is brought fully into view and the steps do nothing more.
  edgeStep(cx) {
    const { open } = this.tabs, at = open.indexOf(this.over), scroll = this.stripScroll;
    const x = scroll.offset().x, end = scroll.content_size().width - scroll.viewport_size().width;
    if (at === -1 || (this.edgeWay < 0 ? x <= 0 : x >= end - 1)) { this.stopEdge(); return; }
    const next = Math.min(Math.max(at + this.edgeWay, 0), open.length - 1);
    scroll.scroll_to_item(next);
    this.over = open[next];
    cx.notify();
  }

  // The tab menu, drawn by a popup copy of this mod (props: menu, the tab's path, and the panel's
  // tabs, copy and place). Pixel: square with the hard shadow, like Meadow's other menus. The
  // choice goes back to the panel through shared(MENU); an item with nothing to close is dimmed
  // and does nothing.
  tabMenu(t) {
    const P = pixel(), { path, tabs, copy, place, overlay } = props();
    const view = v_flex().id("files-menu").w_full().min_h(0).p(5).bg(t.popover).text_size(ts(12.8)).when(P, pixelText)
      .children(TAB_MENU.map(([label, which]) => {
        const live = closeTabs(tabs, path, which).closed.length > 0;
        return h_flex().id(`files-menu-${which}`).h(P ? 32 : 31).flex_none().px(8).rounded(rad(7)).items_center()
          .text_color(live ? t.foreground : t.dim)
          .when(live, el => el.cursor_pointer().hover(s => s.bg(t.hover)).on_click(() => {
            setShared(MENU, { copy, place, path, which, at: Date.now() });
            closeOverlay(overlay);
          }))
          .child(div().flex_1().truncate().child(label));
      }));
    return P ? popupFrame(t, view) : view;
  }

  // The tree's tab, a square folder icon named after the folder, stays at the left outside the
  // scrolling part, so it never moves. Then one per open file: click shows it, double-click keeps
  // a preview, × or a middle-click closes it. The preview's name is italic (Pixel Operator has no
  // italic, so in Pixel it is underlined 2 px instead). File tabs past the panel's width scroll
  // sideways, and a file tab newly shown is brought into view. A file tab dragged onto another
  // takes its place, as the Spaces sidebar moves a space: dimmed while away from its own place,
  // the tab under it marked with a 2 px accent line on the side it lands, and the strip scrolling
  // while it is held at either end. The tree tab takes no drop, and a release anywhere but on
  // another file tab leaves the order. A right-click on a file tab opens its menu.
  strip(t, bare, shown) {
    const P = pixel(), { open, preview } = this.tabs, { dragged, over } = this, from = open.indexOf(dragged);
    const folder = this.root ? this.root.split(/[\\/]/).pop() || this.root : "No folder";
    if (shown !== this.revealed) { this.revealed = shown; if (shown !== null) this.stripScroll.scroll_to_item(open.indexOf(shown)); }
    return h_flex().id("files-tabs").flex_none().px(8).py(4).gap(4).items_center().text_size(ts(12))
      .when(!bare, el => el.border_b(1).border_color(t.border))
      .on_mouse_up("left", (_e, cx) => this.cancelTabDrag(cx))
      .on_window_mouse_move((e, cx) => { if (e.pressed_button !== "left") this.cancelTabDrag(cx); })
      .child(this.tab(t, "files-tab-tree", shown === null, folder).size(P ? 28 : 26).px(0).justify_center().accessibility_label(folder)
        .on_click((_e, cx) => { this.tabs = showTab(this.tabs, null); this.held = null; cx.notify(); })
        .on_mouse_move((_e, cx) => { if (this.over !== null) { this.over = null; cx.notify(); } })
        .child(iconFor("meadow-files", "folder", 14).flex_none().text_color(shown === null ? t.foreground : t.muted)))
      .child(h_flex().id("files-tabs-open").flex_1().min_w(0).gap(4).items_center().overflow_x_scroll().track_scroll(this.stripScroll)
        .on_window_mouse_move((e, cx) => this.edgeScroll(e, cx))
        // A narrower panel can push the shown tab out of view: bring it back.
        .on_size_change((_size, cx) => { this.revealed = undefined; cx.notify(); })
        .children(open.map((path, i) => this.tab(t, `files-tab-${path}`, path === shown, path).relative()
          .when(dragged === path && over !== path, el => el.opacity(0.5))
          .when(dragged !== null && dragged !== path && over === path, el => el.child(div().absolute().top(0).bottom(0).w(2).bg(t.accent)
            .when(from > i, line => line.left(0)).when(from < i, line => line.right(0))))
          .on_mouse_down("left", e => { this.dragged = this.over = path; this.pressAt = e.position; this.dragMoved = false; })
          .on_mouse_move((_e, cx) => { if (this.dragged !== null && this.over !== path) { this.over = path; cx.notify(); } })
          // Released on another file tab: it takes that place. Its own tab gets the click (on_click needs the press there too).
          .on_mouse_up("left", (_e, cx) => {
            const moving = this.dragged, onto = this.over;
            if (moving === null) return;
            this.endTabDrag();
            // The moved tab comes fully into view where it was let go, not the shown one: after
            // scrolling at an edge, the shown tab can be far away.
            if (moving !== path && onto === path) { this.tabs = moveTab(this.tabs, moving, path); this.stripScroll.scroll_to_item(this.tabs.open.indexOf(moving)); }
            cx.notify();
          })
          .on_click((e, cx) => { this.record({ path, line: null, col: 0 }); this.tabs = showTab(this.tabs, path); if (e.click_count >= 2) this.tabs = keepTab(this.tabs, path); this.held = null; cx.notify(); })
          .on_mouse_down("middle", (_e, cx) => { cx.stop_propagation(); this.close(path); cx.notify(); })
          // The tab menu, at the pointer. A right press is never a drag; it ends one under way.
          .on_mouse_down("right", (_e, cx) => {
            cx.stop_propagation(); this.cancelTabDrag(cx);
            openOverlay({ mod: "meadow-files", kind: "popup", ...popupSize(200, P ? 170 : 165),
              props: { menu: "tab", path, tabs: this.tabs, copy: this.copy, place: this.context.key } });
          })
          .child(div().flex_none().whitespace_nowrap().when(path === preview, el => P ? el.underline().text_decoration_2() : el.italic())
            .child(path.split(/[\\/]/).pop()))
          .child(div().id(`files-tab-close-${path}`).flex_none().text_color(t.dim).hover(s => s.text_color(t.foreground))
            .accessibility_label("Close").tooltip("Close")
            // Its press is the ×'s, not the start of a drag.
            .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
            .on_click((_e, cx) => { cx.stop_propagation(); this.close(path); cx.notify(); }).child(iconFor("pane", "close", 12))))))
      .when(P, pixelText);
  }

  render(cx) {
    if (props()?.menu) return this.tabMenu(theme());
    const at = standing();
    if (at !== this.context?.at) this.locate(cx);
    else this.refreshIfDue(cx);
    // A link waits until the panel knows the focused pane's place, so it opens among that place's tabs.
    if (at === this.context?.at) this.openRequested(cx);
    this.menuChosen();
    if (this.context && this.tabs !== this.keptTabs) this.keep();
    // While a single click's tree hold lasts, the tree still shows.
    const active = this.tabs.active, file = this.held === active ? null : active;
    // A tab shown again after its place came back loads here.
    if (active && !this.views.has(active)) this.load(active, cx);
    const view = file ? this.views.get(file) : null;
    // Results close once another tab, the tree or another place shows.
    if (this.search && (this.search.key !== this.context?.key || this.search.over !== file)) this.search = null;
    const showing = this.search?.visible ? this.search : null;
    const formatted = view?.markdown != null && !view.sourceView;
    // The shown tab's find box shows while it is open and its source shows: another tab, the tree,
    // the results, formatted Markdown or another place only hide it.
    const find = file ? this.findOf(file) : null;
    const finding = find?.open && view?.code && !formatted && !showing ? find : null;
    const t = theme();
    const font = view?.code || showing ? settings() : null;
    const bare = props()?.bare === true;
    const P = pixel();
    return v_flex().id("files").size_full().min_h(0).overflow_hidden().text_color(t.foreground).text_size(13)
      .when(!bare, el => el.rounded(rad(10)).bg(t.background).when(P, el => el.border(BORDER)).when(!P, el => el.border_1()).border_color(t.border))
      .child(h_flex().h(bare ? 32 : 42).flex_none().px(14).gap(8).items_center()
        .when(bare, el => el.text_size(ts(12.5)))
        .when(!bare, el => el.border_b(1).border_color(t.border))
        .child((bare ? div().font_medium() : div().font_semibold()).child("Files"))
        .child(div().flex_1().min_w(0).truncate().text_right().text_size(ts(bare ? 12.5 : 12)).text_color(t.dim).child(file ?? this.root?.split(/[\\/]/).pop() ?? ""))
        // Back and Forward show once the place has a step. Wrap comes next, so Source keeps the
        // right edge whether or not Wrap shows.
        .when(jumps.has(this.context?.key), el => el
          .child(this.action(t, "files-back", P ? pixelIcon("arrow-left") : "←", canStep(jumps, this.context.key, -1), (_e, cx) => this.step(-1, cx))
            .tooltip("Back").accessibility_label("Back").when(canStep(jumps, this.context.key, -1), el => el.track_focus(this.backFocus)))
          .child(this.action(t, "files-forward", P ? pixelIcon("arrow-right") : "→", canStep(jumps, this.context.key, 1), (_e, cx) => this.step(1, cx))
            .tooltip("Forward").accessibility_label("Forward").when(canStep(jumps, this.context.key, 1), el => el.track_focus(this.forwardFocus))))
        .when(Boolean(view?.code) && !formatted, el => el.child(this.chip(t, "files-wrap", "Wrap", this.wrap(),
          (_e, cx) => { const wrap = !this.wrap(); localStorage.setItem("wrap", wrap ? "1" : "0"); for (const v of this.views.values()) v.code?.set_soft_wrap(wrap); cx.notify(); })))
        .when(view?.markdown != null, el => el.child(this.chip(t, "files-source", "Source", view.sourceView,
          (_e, cx) => { this.toggleSource(view); cx.notify(); })))
        .when(P, el => pixelText(el).whitespace_nowrap()))
      .child(this.strip(t, bare, file))
      .when(Boolean(finding), el => el.child(this.findBar(t, finding, font)))
      .when(!file, el => el.child(v_flex().id("files-tree").flex_1().min_h(0).overflow_y_scrollbar().track_scroll(this.treeScroll).p(6).children(this.rows("", 0, [], t))
        .when(Boolean(this.error) || !this.entries.get("")?.length, el => el.child(div().p(8).text_size(ts(12)).text_color(t.dim).child(this.error || (this.loading || !this.context ? "Loading files…" : this.root ? "No files" : "No folder"))))
        .when(this.limited, el => el.child(div().p(8).text_size(ts(11)).text_color(t.dim).child("File list limited to 500 entries per folder and 5,000 total")))
        .when(P, pixelText)))
      // Each tab's formatted Markdown keeps its place in its own scroll handle (see load), and
      // takes Ctrl-F (the find box, over its source). The search's results take the place of
      // the file they were opened over.
      .when(Boolean(file), el => el.child(showing
        ? this.results(t, showing, font)
        : formatted
          ? v_flex().id(`files-markdown-${file}`).flex_1().min_h(0).overflow_y_scrollbar().track_scroll(view.scroll).px(18).py(12).text_size(13.5)
            .key_context("MeadowFilesMarkdown").track_focus(this.markdownFocus)
            .on_action(FIND_BOX, (_e, cx) => this.openFind(cx))
            .child(TextView.markdown(`files-md-${file}`, view.markdown).selectable(true))
          : view?.code
            // The editor's keys (F12 searches, Alt-Left and Alt-Right step, Ctrl-F opens the find
            // box) live in its own key context. Bound keys always land here; Back and Forward do
            // nothing before the first step. While the box is open, the editor's Enter, Shift-Enter
            // and Esc are the box's (MeadowFilesFinding, on a wrapper always there so the editor's
            // element path stays the same).
            ? v_flex().id("files-code").flex_1().min_h(0).key_context("MeadowFilesCode")
              .on_action(FIND, (_e, cx) => this.find(cx))
              .on_action(FIND_BOX, (_e, cx) => this.openFind(cx))
              .on_action(BACK, (_e, cx) => this.step(-1, cx))
              .on_action(FORWARD, (_e, cx) => this.step(1, cx))
              .child(v_flex().id("files-editor").flex_1().min_h(0)
                .when(Boolean(finding), el => el.key_context("MeadowFilesFinding")
                  .on_action(FIND_NEXT, (_e, cx) => this.stepFind(finding, 1, cx))
                  .on_action(FIND_PREV, (_e, cx) => this.stepFind(finding, -1, cx))
                  .on_action(FIND_CLOSE, (_e, cx) => this.closeFind(finding, cx)))
                .child(Editor.new(view.code).font_family(font.font_family).text_size(font.font_size).flex_1().min_h(0)))
            : div().p(12).text_color(t.dim).child(view?.fileError || "Loading file…")));
  }
}
