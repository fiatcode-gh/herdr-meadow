// How notifications look. Anything can post one with notify({ title, body,
// level, icon, action }); replace this mod to restyle them all. Click to
// run its action (e.g. go to the agent) and dismiss it.
// While the Herdr window is not the active one, each notification also goes to the
// desktop (notify-send); clicking its "Open" button runs the same action.

import { View, div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { checking, exec, props, closeOverlay, run, theme, window } from "herdr";

const DOT = { error: "blocked", warning: "working", success: "done", info: "accent" };
const URGENCY = { error: "critical", warning: "normal", success: "normal", info: "low" };

export default class Toast extends View {
  init() {
    if (checking() || window()?.active !== false) return;
    const p = props() ?? {};
    const send = ["--app-name=Herdr", `--urgency=${URGENCY[p.level] ?? "normal"}`];
    if (p.action?.name) send.push("--action=open=Open");
    send.push(p.title ?? "Herdr");
    if (p.body) send.push(p.body);
    // notify-send waits for a click when it has an action. The shell outlives this toast
    // (it closes after a few seconds), so a late click still runs the action. `timeout`
    // ends that wait after 10 minutes: exec's own timeout stops waiting but would leave
    // notify-send running, one stray process per notification nobody dismissed.
    exec("sh", ["-c", 'name=$0 args=$1; shift; [ "$(timeout 590 notify-send "$@")" = open ] && herdr-app do "$name" "$args" >/dev/null',
      p.action?.name ?? "", JSON.stringify(p.action?.args ?? {}), ...send], { timeout: 600000 })
      .catch(() => {});
  }

  render(cx) {
    const t = theme();
    const p = props() ?? {};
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
      .cursor_pointer()
      .hover((s) => s.bg(t.hover))
      .on_click(() => {
        if (p.action?.name) run(p.action.name, p.action.args ?? {});
        closeOverlay(p.overlay);
      })
      .child(p.icon ? image(p.icon).w(18).h(18).flex_none() : div().size(8).rounded(4).flex_none().bg(t[DOT[p.level] ?? "accent"]))
      .child(
        v_flex()
          .flex_1()
          .overflow_hidden()
          .child(text(login ? `${login[1]} needs a login: run` : p.title ?? "").font_semibold().text_size(13).text_color(t.foreground))
          .when(!login && Boolean(p.body), (el) => el.child(text(p.body).text_size(12).text_color(t.muted)))
          .when(Boolean(login), (el) => el.child(h_flex().gap(8).items_center()
            .child(div().flex_1().min_w(0).truncate().tooltip(command).text_size(12).text_color(t.muted).child(command))
            .child(div().id("toast-login-copy").flex_none().px(6).py(3).rounded(4).bg(t.raised)
              .text_size(12).text_color(t.foreground).cursor_pointer().hover(s => s.bg(t.hover))
              .on_click((_e, cx) => { cx.stop_propagation(); cx.write_to_clipboard(command); this.copied = true; cx.notify(); })
              .child(this.copied ? "Copied" : "Copy")))),
      );
  }
}
