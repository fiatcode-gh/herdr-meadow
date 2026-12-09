// Kitty-style resize mode (ctrl-shift-r): arrows or h/j/k/l move the focused pane's
// border, shift moves it further, Esc or Enter leaves. Kitty's w/t/n/s map to wider,
// taller, narrower and shorter.
import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { closeOverlay, props, run, theme } from "herdr";

const KEYS = {
  left: "left", h: "left", n: "left",
  right: "right", l: "right", w: "right",
  up: "up", k: "up", s: "up",
  down: "down", j: "down", t: "down",
};

export default class Resize extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    cx.timer.after(100, () => this.handle.focus());
  }

  render() {
    const t = theme();
    return h_flex().id("resize").track_focus(this.handle).size_full().px(14).gap(10).items_center()
      .bg(t.popover).text_size(12.5).text_color(t.muted)
      .on_key_down((e) => {
        const direction = KEYS[e.key];
        if (direction) run("pane.resize", { direction, px: e.modifiers.shift ? 120 : 40 });
        else if (e.key === "escape" || e.key === "enter") closeOverlay(props().overlay);
      })
      .child(div().font_semibold().text_color(t.accent).child("Resize"))
      .child(div().child("← ↓ ↑ → or h j k l · shift: more · Esc: done"));
  }
}
