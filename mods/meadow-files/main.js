// A lazy file browser for the focused pane's repository (or folder), with bounded read-only previews.
import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, Editor, EditorState, TextView, ScrollHandle } from "gpui-base";
import { spaces, panes, focused, exec, readTextFile, watchFolder, theme, settings, window, props, shared, setShared, openOverlay, closeOverlay, checking } from "herdr";
import { pixel, pixelText, ts, rad, iconFor, popupSize, popupFrame, ICON, BORDER, CLEAR } from "./pixel.js";
import { noTabs, openTab, keepTab, showTab, closeTab, closeTabs, moveTab } from "./tabs.js";
import { placeIn, savePlace, readPlaces, writePlaces, knownTop, rememberTop } from "./places.js";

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
    if (this.context) this.context.watch?.pending?.cancel();
    const leaving = this.context && [this.context.key, { folders: [...this.folders], tabs: this.tabs }];
    // Another panel with the same props may have written since: start from the store.
    if (!checking()) this.places = readPlaces(localStorage.getItem("places"));
    for (const path of [...this.views.keys()]) this.drop(path);
    const saved = placeIn(this.places, next);
    this.context = { key: next, at, cwd, root, on, dirtyAt: 0 }; this.root = root; this.on = on; this.entries = new Map(); this.folders = new Set(saved.folders);
    this.pending = new Set(); this.marks = {}; this.error = null; this.limited = false;
    this.loading = false; this.held = null; this.tabs = saved.tabs; this.revealed = undefined; // a new strip: show its tab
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
  load(path, cx, line) {
    const view = { code: null, markdown: null, fileError: null, sourceView: line != null || this.source() };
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
        if (line > 1) {
          let at = 0;
          for (let n = 1; n < line && at !== -1; n++) at = text.indexOf("\n", at) + 1 || -1;
          if (at > 0) view.code.set_selected_range({ start: at, end: at });
        }
      } catch { if (live()) view.fileError = "Cannot preview this file (binary, too large, or unreadable)"; }
      finally { cx.notify(); }
    });
  }

  // Frees a tab's editor and scroll handle once its tab closes or the panel leaves its place.
  drop(path) {
    const view = this.views.get(path);
    view?.code?.release(); view?.scroll?.release();
    this.views.delete(path);
  }

  // keep: a double-click or a link, so the tab stays; otherwise the preview tab shows it.
  open(path, cx, keep, line) {
    const { tabs, closed } = openTab(this.tabs, path, keep);
    this.tabs = tabs; this.held = null;
    for (const gone of closed) this.drop(gone);
    // A line asked of an open tab loads it again there, as a newly opened one would be.
    if (line != null) this.drop(path);
    if (!this.views.has(path)) this.load(path, cx, line);
  }

  // A press on a file previews it, and the tree stays up a double-click's time from that press,
  // so a double-click's second press (click_count 2) still lands on the file's row and keeps it.
  openFromTree(path, cx, clicks) {
    this.open(path, cx, clicks >= 2);
    if (clicks < 2) {
      // Only this press's timer ends its hold: an earlier press of the same file must not cut it short.
      const press = this.press = (this.press ?? 0) + 1;
      this.held = path;
      cx.timer.after(DOUBLE_CLICK_MS, cx => { if (this.press === press && this.held === path) { this.held = null; cx.notify(); } });
    }
    cx.notify();
  }

  close(path) {
    this.tabs = closeTab(this.tabs, path);
    this.drop(path);
  }

  openRequested(cx) {
    const request = shared(OPEN);
    if (!request || request.at === this.openedAt) return;
    this.openedAt = request.at;
    const root = this.root?.endsWith("/") ? this.root : `${this.root}/`;
    const path = this.root && request.path.startsWith(root) ? request.path.slice(root.length) : request.path;
    this.open(path, cx, true, request.line);
  }

  // A choice from a tab menu opened on this copy, in the place it was opened in.
  menuChosen() {
    const request = shared(MENU);
    if (!request || request.at === this.menuAt) return;
    this.menuAt = request.at;
    if (request.copy !== this.copy || request.place !== this.context?.key) return;
    const { tabs, closed } = closeTabs(this.tabs, request.path, request.which);
    this.tabs = tabs;
    for (const gone of closed) this.drop(gone);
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
    return div().id(id).flex_none().when(P, el => el.h(24).px(6).flex().items_center()).when(!P, el => el.px(6).py(1).rounded(5)).cursor_pointer().text_size(ts(11.5))
      .text_color(on ? t.accent : t.dim).when(P, el => el.border(BORDER)).when(!P, el => el.border_1()).border_color(on ? t.accent : t.border).hover(s => s.bg(t.hover))
      .on_click(action).child(label);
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
          .on_click((e, cx) => { this.tabs = showTab(this.tabs, path); if (e.click_count >= 2) this.tabs = keepTab(this.tabs, path); this.held = null; cx.notify(); })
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
    const t = theme();
    const font = view?.code ? settings() : null;
    const bare = props()?.bare === true;
    const P = pixel();
    const formatted = view?.markdown != null && !view.sourceView;
    return v_flex().id("files").size_full().min_h(0).overflow_hidden().text_color(t.foreground).text_size(13)
      .when(!bare, el => el.rounded(rad(10)).bg(t.background).when(P, el => el.border(BORDER)).when(!P, el => el.border_1()).border_color(t.border))
      .child(h_flex().h(bare ? 32 : 42).flex_none().px(14).gap(8).items_center()
        .when(bare, el => el.text_size(ts(12.5)))
        .when(!bare, el => el.border_b(1).border_color(t.border))
        .child((bare ? div().font_medium() : div().font_semibold()).child("Files"))
        .child(div().flex_1().min_w(0).truncate().text_right().text_size(ts(bare ? 12.5 : 12)).text_color(t.dim).child(file ?? this.root?.split(/[\\/]/).pop() ?? ""))
        // Wrap comes first, so Source keeps the right edge whether or not Wrap shows.
        .when(Boolean(view?.code) && !formatted, el => el.child(this.chip(t, "files-wrap", "Wrap", this.wrap(),
          (_e, cx) => { const wrap = !this.wrap(); localStorage.setItem("wrap", wrap ? "1" : "0"); for (const v of this.views.values()) v.code?.set_soft_wrap(wrap); cx.notify(); })))
        .when(view?.markdown != null, el => el.child(this.chip(t, "files-source", "Source", view.sourceView,
          (_e, cx) => { this.toggleSource(view); cx.notify(); })))
        .when(P, pixelText))
      .child(this.strip(t, bare, file))
      .when(!file, el => el.child(v_flex().id("files-tree").flex_1().min_h(0).overflow_y_scrollbar().track_scroll(this.treeScroll).p(6).children(this.rows("", 0, [], t))
        .when(Boolean(this.error) || !this.entries.get("")?.length, el => el.child(div().p(8).text_size(ts(12)).text_color(t.dim).child(this.error || (this.loading || !this.context ? "Loading files…" : this.root ? "No files" : "No folder"))))
        .when(this.limited, el => el.child(div().p(8).text_size(ts(11)).text_color(t.dim).child("File list limited to 500 entries per folder and 5,000 total")))
        .when(P, pixelText)))
      // Each tab's formatted Markdown keeps its place in its own scroll handle (see load).
      .when(Boolean(file), el => el.child(formatted
        ? v_flex().id(`files-markdown-${file}`).flex_1().min_h(0).overflow_y_scrollbar().track_scroll(view.scroll).px(18).py(12).text_size(13.5)
          .child(TextView.markdown(`files-md-${file}`, view.markdown).selectable(true))
        : view?.code
          ? Editor.new(view.code).font_family(font.font_family).text_size(font.font_size).flex_1().min_h(0)
          : div().p(12).text_color(t.dim).child(view?.fileError || "Loading file…")));
  }
}
