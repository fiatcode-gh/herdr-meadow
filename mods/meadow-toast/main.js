// How notifications look. Anything can post one with notify({ title, body,
// level, icon, action }); replace this mod to restyle them all. Click to
// run its action (e.g. go to the agent) and dismiss it.
// While the Herdr window is not the active one, each notification also goes to the
// desktop (notify-send), so it shows in one place only: the toast while Herdr is in
// front, the desktop while it isn't. The desktop one has no button: on Wayland Herdr
// can't take the activation token a click would hand it, so it couldn't come forward.
// An agent's notification shows its pasture creature in both (creature.js).

import { View, div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { agents, appHome, checking, exec, props, closeOverlay, run, shared, theme, window } from "herdr";
import { pixel, pixelText, ts, rad, BORDER } from "./pixel.js";
import { creatureArt } from "./creature.js";

const DOT = { error: "blocked", warning: "working", success: "done", info: "accent" };
const URGENCY = { error: "critical", warning: "normal", success: "normal", info: "low" };
const CREATURE = 32; // 16x16 art at 2 px per art pixel, as on the pasture

const creature = (p) => creatureArt(p.action, shared("pasture.species"), agents());

export default class Toast extends View {
  init() {
    if (checking() || window()?.active !== false) return;
    const p = props() ?? {};
    const art = creature(p);
    const args = ["--app-name=Herdr", `--urgency=${URGENCY[p.level] ?? "normal"}`];
    if (art) args.push(`--icon=${appHome()}/${art}`);
    args.push("--", p.title ?? "Herdr");
    if (p.body) args.push(p.body);
    // Rejects without notify-send (macOS, Windows, a minimal Linux): only the toast shows then.
    exec("notify-send", args).catch(() => {});
  }

  render(cx) {
    const t = theme();
    const P = pixel();
    const p = props() ?? {};
    const art = creature(p);
    const login = /^([a-z0-9][a-z0-9_.-]{0,31}) needs login; run hc machine login \1$/.exec(p.body ?? "");
    const command = login ? `hc machine login ${login[1]}` : null;
    const text = (value) => p.fitHeight
      ? div().child(value)
      : div().truncate().child(typeof value === "string" ? value.split("\n", 1)[0] : value);
    return h_flex()
      .id("toast")
      .when(p.fitHeight, (el) => el.w_full().min_h(70).flex_none().py(12))
      .when(!p.fitHeight, (el) => el.size_full())
      .px(18)
      .gap(12)
      .items_center()
      .bg(t.popover)
      .when(P, (el) => pixelText(el).border(BORDER).border_color(t.border))
      .cursor_pointer()
      .hover((s) => s.bg(t.hover))
      .on_click(() => {
        if (p.action?.name) run(p.action.name, p.action.args ?? {});
        closeOverlay(p.overlay);
      })
      .child(art ? image(art).w(CREATURE).h(CREATURE).flex_none()
        : p.icon ? image(p.icon).w(18).h(18).flex_none()
        : div().size(8).rounded(rad(4)).flex_none().bg(t[DOT[p.level] ?? "accent"]))
      .child(
        v_flex()
          .flex_1()
          .overflow_hidden()
          .child(text(login ? `${login[1]} needs a login: run` : p.title ?? "").font_semibold().text_size(ts(13)).text_color(t.foreground))
          .when(!login && Boolean(p.body), (el) => el.child(text(p.body).text_size(ts(12)).text_color(t.muted)))
          .when(Boolean(login), (el) => el.child(h_flex().gap(8).items_center()
            .child(div().flex_1().min_w(0).truncate().tooltip(command).text_size(ts(12)).text_color(t.muted).child(command))
            .child(div().id("toast-login-copy").flex_none()
              .when(P, (el) => el.h(24).px(6).flex().items_center().border(BORDER).border_color(t.border).whitespace_nowrap())
              .when(!P, (el) => el.px(6).py(3).rounded(4)).bg(t.raised)
              .text_size(ts(12)).text_color(t.foreground).cursor_pointer().hover(s => s.bg(t.hover))
              .on_click((_e, cx) => { cx.stop_propagation(); cx.write_to_clipboard(command); this.copied = true; cx.notify(); })
              .child(this.copied ? "Copied" : "Copy")))),
      );
  }
}
