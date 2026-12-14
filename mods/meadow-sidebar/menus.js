import { div } from "gpui-kit";
import { h_flex, v_flex, ScrollHandle, Input, InputState } from "gpui-base";
import { checking, closeOverlay, exec, keys, machines, openOverlay, panes, props, run, setShared, shared, spaces, window } from "herdr";
import { coreMachines, place, removeIcon } from "./spaces.js";
import { fillOf, parseHex, swatchesFor, letterColor } from "./colors.js";
import { SORTS, sortOf } from "./agents.js";
import { BORDER, iconFor, pixel, pixelText, popupFrame, rad, ts } from "./pixel.js";

export function formatShortcut(keys, mac) {
  const P = pixel();
  // Pixel Operator has no ⌃⌥⇧⌘, so Pixel spells every modifier out.
  const labels = P
    ? { control: "Ctrl", alt: mac ? "Opt" : "Alt", shift: "Shift", platform: mac ? "Cmd" : "Super", function: "Fn" }
    : mac
    ? { control: "⌃", alt: "⌥", shift: "⇧", platform: "⌘", function: "Fn" }
    : { control: "Ctrl", alt: "Alt", shift: "⇧", platform: "Super", function: "Fn" };
  const modifier = new Map([
    ["ctrl", "control"], ["alt", "alt"], ["shift", "shift"], ["fn", "function"],
    ["cmd", "platform"], ["super", "platform"], ["win", "platform"],
    ["secondary", mac ? "platform" : "control"],
  ]);
  const keyLabels = new Map([...Object.entries(labels), ["escape", "Esc"], ["pageup", "Page Up"], ["pagedown", "Page Down"]]);
  const lowerAscii = text => text.replace(/[A-Z]/g, letter => letter.toLowerCase());

  return (keys ?? "").split(/\p{White_Space}+/u).filter(Boolean).map(stroke => {
    const parts = stroke.split("-");
    const held = new Set();
    let key;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const lower = lowerAscii(part);
      const mod = modifier.get(lower);
      if (mod) {
        held.add(mod);
      } else if (i === parts.length - 1) {
        if (/^[A-Z]$/.test(part)) held.add("shift");
        key = lower;
      } else if (parts[i + 1] === "" && stroke.endsWith("-")) {
        key = "-";
        break;
      } else if (parts[i + 1].length > 1 && parts[i + 1].startsWith(">")) {
        key = part;
        i++;
      } else {
        return stroke;
      }
    }
    // A modifier-only stroke presses the first held key in GPUI's priority order.
    if (key === undefined) {
      key = ["shift", "control", "alt", "platform", "function"].find(mod => held.has(mod));
      if (key === undefined) return stroke;
      held.delete(key);
    }
    const first = [...key][0] ?? "";
    const label = keyLabels.get(key) ?? first.toUpperCase() + key.slice(first.length);
    return [...Object.keys(labels).filter(mod => held.has(mod)).map(mod => labels[mod]), label].join(P ? " " : mac ? "" : " ");
  }).join(", ");
}

// The space menu's Color section: Tab takes the keyboard to its hex field, Esc in the field
// closes the section. The field's own key handling sits in a context below the one around it
// (`Input`), and a wrapper's key handler may never see its keys, so Esc is bound at
// `MeadowSidebarColorField > Input`; Tab is bound on the menu, which also handles both itself
// as a fallback. Bound once for the whole app; each context exists only while the section
// (or its field) is drawn, so with it closed those keys are untouched.
const COLOR_FIELD = "meadow_sidebar::color_field", COLOR_CLOSE = "meadow_sidebar::color_close";
const KEYS = [
  { keystroke: "tab", action: COLOR_FIELD, context: "MeadowSidebarColors" },
  { keystroke: "escape", action: COLOR_CLOSE, context: "MeadowSidebarColorField > Input" },
];
const HEX_NOTE = "Use #rrggbb or #rgb";

export function icon(name, size) {
  return iconFor("workspace-chrome", name, size).flex_none();
}

export class SidebarMenu {
  constructor(options, cx) {
    this.options = options;
    if (options.menu === "sort") return;
    // The app keeps key bindings for as long as it runs: bind them once, never while checking.
    if (!checking() && !globalThis[Symbol.for("meadow-sidebar.keys.v1")]) {
      cx.bind_keys(KEYS);
      globalThis[Symbol.for("meadow-sidebar.keys.v1")] = true;
    }
    this.at = 0;
    this.colors = false;
    // The Color section's hex field (made when the section first opens), whether it has the
    // keyboard, and the note under it after an invalid value.
    this.field = null; this.typing = false; this.note = null;
    this.focus = cx.focus_handle();
    this.focus.focus();
    if (options.menu !== "space") {
      this.scroll = ScrollHandle.new();
      cx.spawn(async cx => {
        try { this.coreMachines = await coreMachines(); cx.notify(); } catch {}
      });
      return;
    }
    const space = spaces().find(s => s.id === options.space);
    const cwd = space && place(space, panes());
    if (!cwd) return;
    cx.spawn(async cx => {
      try {
        const on = space.machine;
        const [top, common] = await Promise.all([
          exec("git", ["rev-parse", "--path-format=absolute", "--show-toplevel"], { cwd, on }),
          exec("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd, on }),
        ]);
        if (top.code === 0 && common.code === 0) {
          this.git = common.stdout.replace(/\n$/, "") === `${top.stdout.replace(/\n$/, "")}/.git` ? "main" : "linked";
          cx.notify();
        }
      } catch {}
    });
  }

  machines() {
    const close = () => closeOverlay(props().overlay);
    const active = spaces().find(s => s.active)?.machine ?? null;
    const next = machinesFromSpaces();
    const names = new Set([...machines(), ...(this.coreMachines ?? [])].map(m => m.name).filter(Boolean));
    for (const remote of [...names].sort()) {
      if (!next.has(remote)) next.set(remote, null);
    }
    return [
      ...[...next].map(([name, space]) => ({
        label: name ?? "This computer", icon: name ? "server" : "monitor", checked: name === active,
        action: () => {
          close();
          if (space) run("space.select", { id: space.id });
          else run("space.new", { machine: name ?? "" });
        },
      })),
      { label: "Add machine", icon: "plus", action: () => { close(); run("mod.open", { name: "machine-add" }); } },
      { label: "Manage machines", icon: "settings", action: () => { close(); run("app.settings", { section: "machines" }); } },
    ];
  }

  spaceItems() {
    const { space: id } = this.options;
    const command = (label, icon, name) => ({ label, icon, hint: formatShortcut(keys().find(b => b.section === "global"
      && (b.action === name || b.action === `${name}:${id}`))?.keys, window()?.platform === "macos"), action: () => {
      closeOverlay(props().overlay);
      run(name, { id });
    } });
    const worktree = (label, action) => ({ label, icon: "git-branch", action: () => {
      closeOverlay(props().overlay);
      openOverlay({ mod: "worktree", kind: "dialog",
        ...(action === "open" ? { width: 560, height: 480 } : { width: 440, height: 260 }),
        props: { space: id, action } });
    } });
    return [
      command("Rename", "square-pen", "space.rename"),
      ...(this.git ? [worktree("New worktree", "new"), worktree("Open worktree", "open")] : []),
      ...(this.git === "linked" ? [worktree("Remove worktree", "remove")] : []),
      { label: "Color", icon: "circle-check", action: () => this.colors ? this.closeColors() : this.openColors() },
      // The list behind the popup opens the picker: a popup's pending work ends when it closes.
      { label: "Icon", icon: "square", action: () => {
        setShared("space.iconPick", { space: id, at: Date.now() });
        closeOverlay(props().overlay);
      } },
      ...(shared("space.icons")?.[id] ? [{ label: "Remove icon", icon: "minus", action: () => {
        closeOverlay(props().overlay);
        removeIcon(id);
      } }] : []),
      { ...command("Close", "x", "space.close"), separated: true },
    ];
  }

  // Opens the Color section with the field showing the space's colour; the field keeps no focus.
  openColors() {
    this.colors = true; this.colorAt = -1; this.note = null;
    if (!this.field) {
      this.field = InputState.new({ placeholder: "#rrggbb" });
      this.field.on("change", (_e, cx) => { if (this.note) { this.note = null; cx.notify(); } });
      this.field.on("submit", (_e, cx) => {
        const hex = parseHex(this.field.value());
        if (hex) this.chooseColor(hex);
        else { this.note = HEX_NOTE; cx.notify(); }
      });
      this.field.on("focus", (_e, cx) => { this.typing = true; this.colorAt = -1; cx.notify(); });
      this.field.on("blur", (_e, cx) => { this.typing = false; cx.notify(); });
    }
    this.field.set_value(fillOf(shared("space.colors")?.[this.options.space]));
  }

  // Closes the Color section (no colour change) and gives the keyboard back to the menu.
  closeColors() {
    this.colors = false; this.colorAt = -1; this.note = null;
    this.focus.focus();
  }

  // Tab or its binding: the field takes the keyboard, its text all selected.
  focusField() {
    if (!this.colors) return;
    this.field.set_selected_range({ start: 0, end: this.field.value().length });
    this.field.focus();
  }

  chooseColor(hex) {
    const id = this.options.space, colors = shared("space.colors") ?? {};
    if (colors[id] !== hex && spaces().some(s => s.id === id)) setShared("space.colors", { ...colors, [id]: hex });
    closeOverlay(props().overlay);
  }

  // The agents' sort: the shipped `agents` mod's sort menu (props {sortMenu: true}), square in Pixel.
  sort(t) {
    const on = sortOf().id;
    const P = pixel();
    const view = v_flex()
      .w_full()
      .p(5)
      .bg(t.popover)
      .text_size(ts(12.8))
      .when(P, pixelText)
      .child(div().px(8).pt(4).pb(6).text_size(ts(11)).text_color(t.dim).child("Sort agents"))
      .children(SORTS.map((s) => h_flex()
        .id(`sort-${s.id}`)
        .h(P ? 32 : 31)
        .px(8)
        .gap(9)
        .rounded(rad(7))
        .items_center()
        .when(P, (el) => el.whitespace_nowrap())
        .text_color(t.foreground)
        .hover((el) => el.bg(t.hover))
        .on_click(() => {
          setShared("agents.sort", s.id);
          closeOverlay(props().overlay);
        })
        .child(icon(s.icon, 14).text_color(t.muted))
        .child(div().flex_1().child(s.label))
        .when(s.id === on, (el) => el.child(icon("check", 14).text_color(t.foreground)))));
    return P ? popupFrame(t, view) : view;
  }

  render(t) {
    if (this.options.menu === "sort") return this.sort(t);
    const menu = this.options.menu === "space" ? this.spaceItems() : this.machines();
    const stored = shared("space.colors")?.[this.options.space];
    const current = fillOf(stored), swatches = swatchesFor(stored);
    // The custom swatch goes when the space's colour becomes a preset; a key choice on it goes too.
    if (this.colorAt >= swatches.length) this.colorAt = -1;
    const P = pixel();
    const view = v_flex().id("sheet-side-menu").track_focus(this.focus)
      .when(this.colors, el => el.key_context("MeadowSidebarColors").on_action(COLOR_FIELD, (_e, cx) => { this.focusField(); cx.notify(); }))
      .w_full().min_h(0).p(5).bg(t.popover).text_size(ts(12.8))
      .when(P, pixelText)
      .when(Boolean(this.scroll) && menu.length > 9, el => el.h(P ? 298 : 300).overflow_y_scrollbar().mode("hover").track_scroll(this.scroll))
      .on_key_down((e, cx) => {
        if (this.typing) {
          // The field's keys are its own; Esc still leaves it.
          if (e.key !== "escape") return;
          this.closeColors();
        } else if (e.key === "escape") {
          if (this.colors) this.closeColors();
          else closeOverlay(props().overlay);
        } else if (e.key === "up" || e.key === "down") {
          this.colorAt = -1;
          this.at = (this.at + (e.key === "down" ? 1 : menu.length - 1)) % menu.length;
          this.scroll?.scroll_to_item(this.at);
        } else if (this.colors && (e.key === "left" || e.key === "right")) {
          const count = swatches.length;
          this.colorAt = this.colorAt < 0 ? (e.key === "right" ? 0 : count - 1)
            : (this.colorAt + (e.key === "right" ? 1 : count - 1)) % count;
        } else if (this.colors && e.key === "tab") this.focusField();
        else if (e.key === "enter") {
          if (this.colors && this.colorAt >= 0) this.chooseColor(swatches[this.colorAt][0]);
          else menu[this.at]?.action();
        } else return;
        cx.stop_propagation();
        cx.notify();
      })
      .children(menu.flatMap((item, i) => {
        const color = item.label === "Color";
        const row = h_flex().id(`menu-item-${i}`).h(P ? 32 : 31).px(8).gap(9).rounded(rad(7)).items_center().flex_none().when(P, el => el.whitespace_nowrap())
          .text_color(t.foreground).when(i === this.at, el => el.bg(t.selected)).hover(s => s.bg(t.hover)).cursor_pointer()
          .on_click((_e, cx) => {
            this.at = i;
            item.action();
            cx.notify();
          })
          .child(icon(item.icon, 14).text_color(t.muted))
          .child(div().flex_1().truncate().child(item.label))
          .when(Boolean(item.hint), el => el.child(div().flex_none().text_size(ts(11)).text_color(t.dim).child(item.hint)))
          .when(item.checked, el => el.child(icon("check", 14)))
          .when(color, el => el.child(icon(`chevron-${this.colors ? "down" : "right"}`, 11).text_color(t.dim)));
        if (item.separated) return [v_flex().flex_none().child(div().mx(7).my(4).h(P ? BORDER : 1).bg(t.border)).child(row)];
        if (!color || !this.colors) return [row];
        // The open section: the swatches (the space's own colour last when it is no preset), the
        // hex field, and the note after an invalid value.
        return [row, v_flex().flex_none().px(6).pt(2).pb(4).gap(4)
          .child(h_flex().gap(3).items_center().children(swatches.map(([hex, name], j) =>
            h_flex().id(`swatch-${j}`).size(24).items_center().justify_center().rounded(rad(5))
              .tooltip(name).cursor_pointer().hover(s => s.bg(t.hover))
              .when(j === this.colorAt, el => el.bg(t.selected))
              .on_click(() => this.chooseColor(hex))
              .child(h_flex().size(16).items_center().justify_center().rounded(rad(4)).bg(hex)
                .when(hex === current, el => el.child(icon("check", 11).text_color(letterColor(hex))))))))
          .child(div().id("color-field").key_context("MeadowSidebarColorField")
            .on_action(COLOR_CLOSE, (_e, cx) => { this.closeColors(); cx.notify(); })
            .h(P ? 28 : 26).px(8).flex().items_center().rounded(rad(6))
            .when(P, el => el.border(BORDER)).when(!P, el => el.border_1())
            .border_color(this.typing ? t.accent : t.border).cursor_text()
            .child(Input.new(this.field).h_full().text_color(t.foreground).when(P, pixelText).when(!P, el => el.text_size(12))))
          .when(Boolean(this.note), el => el.child(div().px(2).text_size(ts(11)).text_color(t.muted).when(P, el => el.whitespace_nowrap()).child(this.note)))];
      }));
    return P ? popupFrame(t, view) : view;
  }
}

function machinesFromSpaces() {
  const result = new Map([[null, null]]);
  for (const space of spaces()) {
    const name = space.machine ?? null;
    if (!result.get(name) || space.active) result.set(name, space);
  }
  return result;
}
