import { View, div, image } from "gpui-kit";
import { h_flex, v_flex, ScrollHandle } from "gpui-base";
import { agents, checking, keys, layout, openOverlay, props, run, spaces, theme, updates, window } from "herdr";
import { AgentList, groupedBySpace } from "./agents.js";
import { SidebarMenu, formatShortcut, icon } from "./menus.js";
import { SpaceList } from "./spaces.js";
import { SIDEBAR, defaultWidth, expanded, findNode, sidebarMode, rememberWidth, syncStyle, toggleSidebar } from "./sidebar.js";
import { pixel, pixelText, headText, ts, rad, pixelIcon, popupSize, LINE, BORDER } from "./pixel.js";

export default class SheetSide extends View {
  init(_props, cx) {
    const options = props();
    if (options?.menu) { this.menu = new SidebarMenu(options, cx); return; }
    this.part = options?.part ?? "spaces";
    const persist = !checking();
    if (this.part === "spaces" || this.part === "lists") {
      this.spaces = new SpaceList(cx, persist);
      this.scroll = ScrollHandle.new();
    }
    if (this.part === "agents" || this.part === "lists") {
      this.agents = new AgentList(cx, persist);
    }
  }

  button(t, id, glyph, label, action) {
    return h_flex().id(id).size(26).flex_none().items_center().justify_center().rounded(rad(7))
      .text_color(t.dim).hover(s => s.bg(t.hover).text_color(t.foreground)).cursor_pointer().tooltip(label)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(action).child(icon(glyph, 15));
  }

  search(t, mac, width) {
    const hint = formatShortcut(keys().find(k => k.section === "global" && k.action === "app.palette")?.keys, mac);
    return h_flex().id("sheet-search").h(28).flex_1().min_w(0).items_center().px(9).gap(8).rounded(rad(7))
      .bg(t.hover).text_color(t.dim).hover(s => s.bg(t.selected).text_color(t.foreground)).cursor_pointer().when(pixel(), el => el.whitespace_nowrap())
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(() => run("app.palette"))
      .child(pixel() ? pixelIcon("search").flex_none() : image("frame/welcome/herdr.png").size(16).rounded(4).flex_none())
      .child(div().flex_1().min_w(0).truncate().text_size(ts(12.5)).child("Search or run"))
      .when(Boolean(hint) && width >= 210, el => el.child(div().flex_none().text_size(ts(11)).child(hint)));
  }

  top(t, narrow, mac, width) {
    const label = narrow ? "Expand sidebar" : sidebarMode() === "hide" ? "Hide sidebar" : "Fold sidebar";
    const toggle = this.button(t, "sheet-sidebar-toggle", "sidebar", label,
      toggleSidebar);
    const hasLights = mac && !window()?.fullscreen;
    const P = pixel();
    if (narrow) {
      // The bottom expand button stays clear of the native title bar at any zoom.
      const rail = h_flex().size_full().justify_center();
      return hasLights && window()?.titlebar === "none" ? rail : rail.pt(P ? 10 : 11).items_center().child(toggle);
    }

    // The window buttons take this row's left side, so the search field sits under them.
    // pt: the row's middle meets the tab labels', one line across the top: Smooth 11 (46 - 35/2),
    // Pixel 10 (46 - 36/2).
    if (hasLights) return h_flex().size_full().pt(P ? 10 : 11).pr(8).items_center().justify_end().child(toggle);
    return h_flex().size_full().pt(P ? 10 : 11).pl(10).pr(8).gap(3).items_center().child(this.search(t, mac, width)).child(toggle);
  }

  // "Agents 12": the window has no status row to count them. Grouped by space, no
  // "Needs you" group says how many need you, so the heading does.
  agentsTitle(t) {
    const list = agents();
    const needs = groupedBySpace() ? list.filter(a => a.status === "blocked").length : 0;
    const P = pixel();
    return h_flex().gap(6).items_center().child("Agents")
      // Counts beside a heading stay regular: only the word is bold, as in the agent groups.
      .when(list.length > 0, el => el.child(div().text_color(t.dim).opacity(0.8).when(P, d => d.font_weight(400)).child(String(list.length))))
      .when(needs > 0, el => el.child(div().text_color(t.blocked).when(P, d => d.font_weight(400)).child(`${needs} ${needs === 1 ? "needs" : "need"} you`)));
  }

  heading(t, title) {
    const P = pixel();
    return h_flex().h(P ? 32 : 30).flex_none().px(8).items_center().justify_between()
      .text_size(ts(11.5)).font_medium().text_color(t.dim)
      .when(P, el => headText(el).border_b(BORDER).border_color(t.border).whitespace_nowrap()).child(title);
  }

  footer(t, narrow) {
    const machine = spaces().find(s => s.active)?.machine ?? null;
    const label = machine ?? "This computer";
    const P = pixel();
    const openMachines = () => openOverlay({ mod: "meadow-sidebar", kind: "popup", ...popupSize(220, pixel() ? 298 : 320),
      props: { menu: "machines" } });
    const { app, mode } = updates();
    const settings = this.button(t, "sheet-settings", "settings", "Settings", () => run("app.settings"))
      .relative().when(Boolean(app.ready || (app.available && !(mode === "auto" && app.downloading))), el => el.child(div().absolute().top(3).right(3).size(P ? 6 : 5).when(!P, d => d.rounded_full()).bg(t.accent)));
    if (narrow) return h_flex().size_full().items_center().justify_center()
      .child(this.button(t, "sheet-machines", machine ? "server" : "monitor", label, openMachines).w(P ? 24 : 22))
      .child(settings.w(P ? 24 : 22));

    // A hairline like the one over Agents: a long list ends here instead of running into the footer.
    return h_flex().size_full().px(8).items_center().justify_between().border_t(P ? BORDER : 1).border_color(t.border)
      .child(h_flex().id("sheet-machines").h(28).min_w(0).px(8).gap(9).items_center().rounded(rad(7))
        .text_size(ts(12.5)).text_color(t.muted).hover(s => s.bg(t.hover).text_color(t.foreground)).cursor_pointer().on_click(openMachines)
        .child(icon(machine ? "server" : "monitor", 15))
        // A fixed short label never truncates in Pixel (see pixel-style.md); machine names still do.
        .child(div().when(!(P && !machine), el => el.min_w(0).truncate()).when(P && !machine, el => el.flex_none().whitespace_nowrap()).child(label)).child(icon("chevron-down", 13)))
      .child(settings);
  }

  revealSpace() {
    if (this.spaces.activeAt >= 0) this.scroll.scroll_to_item(this.spaces.activeAt);
  }

  cancelSpaceDrag(cx) {
    if (this.spaces.pressed === null) return;
    this.spaces.pressed = this.spaces.over = null;
    cx.notify();
  }

  // fit: the list takes the height its rows need, up to 60% of the block, instead of filling it.
  spaceList(t, narrow, mac, width, fit = false) {
    const searchRow = mac && !narrow && !window()?.fullscreen;
    const allSpaces = spaces();
    const spaceRows = this.spaces.rows(t, narrow, allSpaces);
    const active = allSpaces.find(s => s.active)?.id;
    if (active !== this.revealed || this.spaces.activeAt !== this.revealedAt || this.narrow !== narrow) {
      this.revealed = active;
      this.revealedAt = this.spaces.activeAt;
      this.narrow = narrow;
      this.revealSpace();
    }
    return v_flex().min_h(0).text_size(ts(13))
      .when(fit, el => el.w_full().max_h("60%").flex_initial())
      .when(!fit, el => el.size_full())
      .on_window_mouse_move((e, cx) => {
        if (e.pressed_button !== "left") this.cancelSpaceDrag(cx);
      })
      .when(searchRow, el => el.child(h_flex().flex_none().px(8).child(this.search(t, mac, width))))
      .child(this.heading(t, narrow ? "" : "Spaces").mt(1).mx(narrow ? 0 : 8)
        .when(narrow, el => el.justify_center().px(0))
        .child(this.button(t, "sheet-new-space", "plus", "New space", () => run("space.new"))))
      .child(v_flex().id("sheet-spaces").min_h(0).px(narrow ? 0 : 8)
        .when(fit, el => el.flex_initial())
        .when(!fit, el => el.flex_1())
        .overflow_y_scrollbar().mode("hover").track_scroll(this.scroll)
        .on_size_change((_size, cx) => {
          if (this.spaces.activeAt < 0) return;
          this.revealSpace();
          cx.notify();
        })
        .on_mouse_up("left", (_e, cx) => this.cancelSpaceDrag(cx))
        .children(spaceRows));
  }

  // fit: the agents follow the spaces in the same block, under the same hairline as the footer's.
  agentList(t, narrow, fit = false) {
    const grouped = groupedBySpace();
    const sort = this.button(t, "sheet-agent-sort", grouped ? "layers" : "clock",
      `Sort agents: ${grouped ? "Grouped by space" : "Priority"}`,
      // Pixel: a 26 px heading and two 32 px rows inside 5 px padding.
      () => openOverlay({ mod: "meadow-sidebar", kind: "popup", ...popupSize(200, pixel() ? 100 : 140), props: { menu: "sort" } }));
    const P = pixel();
    return v_flex().min_h(0).text_size(ts(13))
      .when(fit, el => el.w_full().flex_1().mt(6).border_t(P ? BORDER : 1).border_color(t.border))
      .when(!fit, el => el.size_full())
      .when(!narrow, el => el.child(this.heading(t, this.agentsTitle(t)).mx(8).mt(fit ? 2 : 6).child(sort)))
      .when(!narrow && agents().length === 0, el => el.child(div().px(16).text_size(ts(12)).line_height(P ? LINE : "18px").text_color(t.dim)
        .tooltip("Older versions and agents inside tmux may not report it.")
        .child("Agents show up here once they report their status.")))
      .child(v_flex().id("sheet-agents").flex_1().min_h(0).px(narrow ? 0 : 8)
        .overflow_y_scrollbar().mode("hover").children(this.agents.rows(t, narrow)))
      .when(narrow, el => el.child(h_flex().h(28).flex_none().items_center().justify_center()
        .child(div().id("sheet-agents-expand").text_color(t.dim).hover(s => s.text_color(t.foreground)).tooltip("Expand sidebar")
          .when(P, el => el.size(24).flex().items_center().justify_center().hover(s => s.bg(t.hover).text_color(t.foreground)))
          .on_click(toggleSidebar).child(P ? pixelIcon("chevron-right") : "»"))));
  }

  // Spaces and agents in one block, so the agents start right under the last space and get
  // the rest of the column. Two blocks split by weight leave an empty band under a short list.
  lists(t, narrow, mac, width) {
    return v_flex().size_full().min_h(0)
      .child(this.spaceList(t, narrow, mac, width, true))
      .child(this.agentList(t, narrow, true));
  }

  render() {
    const t = theme();
    if (this.menu) return this.menu.render(t);
    const root = layout();
    const node = findNode(root, SIDEBAR.id);
    const width = node?.size?.px ?? defaultWidth();
    const narrow = !expanded(width);
    if (this.part === "top") { rememberWidth(root, node); syncStyle(node); }
    let view;
    switch (this.part) {
      case "top": view = this.top(t, narrow, window()?.platform === "macos", width); break;
      case "foot": view = this.footer(t, narrow); break;
      case "agents": view = this.agents ? this.agentList(t, narrow) : div().size_full(); break;
      case "lists": view = this.agents ? this.lists(t, narrow, window()?.platform === "macos", width) : div().size_full(); break;
      default: view = this.spaces ? this.spaceList(t, narrow, window()?.platform === "macos", width) : div().size_full();
    }
    return pixel() ? pixelText(view) : view;
  }
}
