// Meadow pixel kit: a specimen of what the Pixel style draws with: the bundled Pixel
// Operator fonts, every pixel icon, the four agent marks (the working mark's core fades)
// and a button that posts a toast, so the toast's look can be seen on demand.
// Open it with: herdr-app do mod.open '{"name":"meadow-pixel"}'
import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { notify, theme } from "herdr";
import { ICONS } from "./icons.js";
import { BORDER, headText, markText, pixelIcon, pixelText, statusMark } from "./pixel.js";

const STATES = [["blocked", "needs you"], ["done", "done"], ["working", "working"], ["idle", "idle"]];

export default class PixelKit extends View {
  render() {
    const t = theme();
    return pixelText(v_flex().id("pixel-kit").size_full().p(16).gap(16).bg(t.popover).text_color(t.foreground))
      .child(headText(div()).child("Meadow pixel kit"))
      .child(div().child("Pixel Operator: the quick brown fox jumps over the lazy dog 0123456789"))
      .child(div().font_bold().child("Pixel Operator Bold: needs you · done · working · idle"))
      .child(markText(div()).child("Pixel Operator 8: space marks"))
      .child(h_flex().flex_wrap().gap(8).children(ICONS.map((name) => h_flex().id(`kit-${name}`).size(24)
        .items_center().justify_center().tooltip(name).child(pixelIcon(name)))))
      .child(h_flex().gap(16).items_center().whitespace_nowrap().children(STATES.map(([status, word]) => h_flex().gap(6).items_center()
        .child(statusMark(t, status, `kit-${status}`)).child(word))))
      .child(h_flex().id("kit-toast").h(28).px(8).items_center().self_start().whitespace_nowrap().border(BORDER).border_color(t.border)
        .cursor_pointer().hover((s) => s.bg(t.hover))
        .on_click(() => notify({ title: "Meadow pixel kit", body: "A notification in the Pixel style", level: "info" }))
        .child("Show a toast"));
  }
}
