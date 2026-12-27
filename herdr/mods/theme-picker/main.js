// Searchable, alphabetically sorted theme picker overlay with live preview.
// Opens on the currently active theme (scrolled into view).
// Type to filter, ↑/↓/PageUp/PageDown to preview, Enter or click to keep, Esc to revert & close.

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { themes, layouts, shared, settings, theme, run, props, closeOverlay } from "herdr";

const ROW_H = 38;
const LIST_H = 342; // 9 visible rows
const PAGE = Math.floor(LIST_H / ROW_H);

function formatLabel(name) {
  return name
    .replace(/[-_]+/g, " ")
    .replace(/(^|\s)\p{L}/gu, (ch) => ch.toUpperCase());
}

export default class ThemePicker extends View {
  init(_props, cx) {
    this.query = "";
    this.at = null;
    this.scroll = 0;
    this.initialTheme = this.currentName();
    this.previewed = this.initialTheme;
    this.committed = false;
    this.handle = cx.focus_handle();

    this.input = InputState.new({ placeholder: "Search themes…" });
    this.input.on("change", (_e, cx) => {
      const next = this.input.value();
      const cleared = this.query.trim() !== "" && next.trim() === "";
      this.query = next;
      if (cleared) {
        this.at = null;
        this.preview(this.initialTheme);
      } else {
        this.at = 0;
        this.scroll = 0;
        const first = this.rows()[0];
        if (first) this.preview(first.name);
      }
      cx.notify();
    });
    this.input.on("submit", () => {
      const rows = this.rows();
      const picked = rows[this.at];
      if (picked) this.apply(picked.name);
    });
    this.input.focus();
    cx.timer.after(600, () => this.input.focus());
  }

  close() {
    closeOverlay(props().overlay);
  }

  cancel() {
    if (!this.committed && this.initialTheme && this.previewed !== this.initialTheme) {
      this.previewed = this.initialTheme;
      run("app.theme", { name: this.initialTheme });
    }
    this.close();
  }

  preview(name) {
    if (!name || name === this.previewed) return;
    this.previewed = name;
    run("app.theme", { name });
  }

  apply(name) {
    this.committed = true;
    if (name && name !== this.previewed) {
      this.previewed = name;
      run("app.theme", { name });
    }
    this.close();
  }

  currentName() {
    const s = settings();
    return s.dark ? s.theme_dark : s.theme_light;
  }

  rows() {
    const dark = Boolean(settings().dark);
    const activeLayout = shared("layout");
    const layoutNames = layouts();
    const q = this.query.trim().toLowerCase();

    return themes()
      .filter((x) => {
        if (Boolean(x.light) === dark) return false;
        if (x.name !== activeLayout && layoutNames.includes(x.name)) return false;
        return true;
      })
      .map((x) => ({ ...x, label: formatLabel(x.name) }))
      .filter((x) => !q || x.label.toLowerCase().includes(q) || x.name.toLowerCase().includes(q))
      .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: "base" }));
  }

  render() {
    const t = theme();
    const original = this.initialTheme;
    const rows = this.rows();
    const total = rows.length * ROW_H;
    const fixed = total > LIST_H;
    const maxScroll = Math.max(0, total - LIST_H);

    // On open (or after clearing search), jump to and center the original active theme.
    if (this.at === null) {
      const curIdx = rows.findIndex((x) => x.name === original);
      this.at = curIdx >= 0 ? curIdx : 0;
      if (fixed && curIdx >= 0) {
        this.scroll = Math.max(0, Math.min(curIdx * ROW_H - (LIST_H - ROW_H) / 2, maxScroll));
      } else {
        this.scroll = 0;
      }
    }

    this.at = Math.max(0, Math.min(this.at, Math.max(0, rows.length - 1)));
    this.scroll = Math.max(0, Math.min(this.scroll, maxScroll));

    if (rows.length) {
      const top = this.at * ROW_H;
      if (top < this.scroll) this.scroll = top;
      if (top + ROW_H > this.scroll + LIST_H) this.scroll = top + ROW_H - LIST_H;
    }

    const place = (el, start, end) =>
      fixed
        ? el.absolute().left(0).right(0).top(start - this.scroll).bottom(LIST_H - (end - this.scroll))
        : el.flex_none().h(end - start);

    const visible = (start, end) => !fixed || (end > this.scroll && start < this.scroll + LIST_H);
    const dot = (color) => div().w(6).h(6).rounded(3).bg(color);

    const list = [];
    rows.forEach((r, i) => {
      const start = i * ROW_H;
      const end = start + ROW_H;
      if (!visible(start, end)) return;

      const on = i === this.at;
      const isOriginal = r.name === original;
      const c = r.colors;

      list.push(
        place(h_flex(), start, end)
          .id(`tp-${r.name}`)
          .mx(6)
          .px(10)
          .gap(10)
          .items_center()
          .rounded(7)
          .cursor_pointer()
          .when(on, (el) => el.bg(t.selected))
          .hover((s) => s.bg(t.hover))
          .on_click(() => this.apply(r.name))
          .child(
            v_flex()
              .w(44)
              .h(22)
              .flex_none()
              .p(3)
              .justify_end()
              .gap(2)
              .rounded(4)
              .border_1()
              .border_color(t.border)
              .bg(c.background)
              .child(div().h(2).w(20).rounded(1).bg(c.terminal_foreground ?? c.foreground))
              .child(h_flex().gap(2).child(dot(c.accent)).child(dot(c.ansi1)).child(dot(c.ansi2)).child(dot(c.ansi3)).child(dot(c.ansi5))),
          )
          .child(
            div()
              .flex_1()
              .min_w(0)
              .truncate()
              .text_size(13)
              .text_color(on || isOriginal ? t.foreground : t.muted)
              .when(isOriginal, (d) => d.font_semibold())
              .child(r.label),
          )
          .when(isOriginal, (el) =>
            el.child(div().flex_none().text_size(11).text_color(t.accent).child("current")),
          ),
      );
    });

    const countLabel = `${rows.length} ${rows.length === 1 ? "theme" : "themes"}`;

    return v_flex()
      .id("theme-picker")
      .track_focus(this.handle)
      .w_full()
      .min_h(0)
      .p(16)
      .gap(10)
      .bg(t.popover)
      .on_key_down((e, cx) => {
        const k = e.key;
        if (k === "escape") return this.cancel();
        if (k === "u" && e.modifiers.control && !e.modifiers.alt && !e.modifiers.platform && !e.modifiers.shift) {
          if (this.query || this.input.value()) {
            this.query = "";
            this.input.set_value("");
            this.at = null;
            this.preview(this.initialTheme);
            cx.stop_propagation();
            cx.notify();
          }
          return;
        }
        if (k === "down") this.at = Math.min(this.at + 1, rows.length - 1);
        else if (k === "up") this.at = Math.max(this.at - 1, 0);
        else if (k === "pagedown") this.at = Math.min(this.at + PAGE, rows.length - 1);
        else if (k === "pageup") this.at = Math.max(this.at - PAGE, 0);
        else return;
        const picked = rows[this.at];
        if (picked) this.preview(picked.name);
        cx.stop_propagation();
        cx.notify();
      })
      .child(
        h_flex()
          .items_center()
          .gap(8)
          .child(div().flex_1().text_size(14).font_semibold().text_color(t.foreground).child("Theme picker"))
          .child(div().text_size(11).text_color(t.dim).child(countLabel))
          .child(
            div()
              .id("tp-esc")
              .px(6)
              .py(2)
              .rounded(5)
              .text_size(11)
              .text_color(t.dim)
              .cursor_pointer()
              .hover((s) => s.bg(t.hover).text_color(t.foreground))
              .on_click(() => this.cancel())
              .child("Esc"),
          ),
      )
      .child(
        h_flex()
          .h(36)
          .flex_none()
          .px(10)
          .gap(8)
          .items_center()
          .rounded(9)
          .border_1()
          .border_color(t.accent)
          .bg(t.background)
          .child(svg("mods/workspace-chrome/search.svg").size(15).text_color(t.dim))
          .child(Input.new(this.input).flex_1().h_full().text_size(12.8).text_color(t.foreground)),
      )
      .child(
        rows.length
          ? div()
              .id("tp-list")
              .relative()
              .when(fixed, (el) => el.h(LIST_H).overflow_hidden())
              .on_scroll_wheel((e, cx) => {
                if (!fixed) return;
                this.scroll = Math.max(0, Math.min(this.scroll - e.delta.y, maxScroll));
                while (this.at < rows.length - 1 && this.at * ROW_H < this.scroll) this.at++;
                while (this.at > 0 && this.at * ROW_H + ROW_H > this.scroll + LIST_H) this.at--;
                const picked = rows[this.at];
                if (picked) this.preview(picked.name);
                cx.notify();
              })
              .children(fixed ? list : [v_flex().children(list)])
          : div().px(14).py(16).text_size(13).text_color(t.dim).child(`No themes match "${this.query}".`),
      );
  }
}
