# Print figures of the MEM chapter (mem.qmd), for the Vietnamese PDF.
#
# The web page has interactive figures. On paper nothing can be pressed or
# pointed at, so each figure is drawn again here for print: every step is shown
# at once, values and thresholds are written on the plot, and the colours still
# differ in lightness when the page is printed in black and white.
#
# Run from the project root:   Rscript print/figures/mem-figures.R
# Reads js/mem-data.js, the data of the web figures.
# Writes print/figures/mem-*.vi.svg. Run it again after a change to the data.
# Packages: tidyverse, patchwork, jsonlite, sm, mem, svglite, systemfonts.

library(tidyverse)
library(patchwork)

# ---- data ------------------------------------------------------------------
raw <- read_file("js/mem-data.js") |>
  str_extract("(?s)(?<=window\\.MEMDATA = ).*(?=;)") |>
  jsonlite::fromJSON(simplifyVector = FALSE)
val <- \(x) if (is.null(x)) NA_real_ else as.numeric(x)

weeks  <- unlist(raw$weeks)                       # weeks 40 to 52 and 1 to 20
S      <- length(weeks)
series <- map_dfr(raw$series, \(r) tibble(year = r[[1]], week = r[[2]], rate = val(r[[3]])))
season <- map_dfr(raw$seasons, \(s) tibble(
  season = s$name, i = 1:S, week = weeks, rate = map_dbl(s$t, val), missing = map_lgl(s$raw, is.null))) |>
  mutate(j = match(season, unique(season)))
N <- max(season$j)
ili <- season |> select(week, season, rate) |> pivot_wider(names_from = season, values_from = rate) |>
  column_to_rownames("week")

# ---- the method, as in the text --------------------------------------------
delta <- 2.8
map_curve <- function(t) {                        # best window of r weeks, r = 1 to S
  map_dfr(seq_along(t), \(r) {
    total <- map_dbl(1:(length(t) - r + 1), \(k) sum(t[k:(k + r - 1)]))
    tibble(r, k = which.max(total), p = 100 * max(total) / sum(t))
  })
}
smooth_map <- function(p) {                       # kernel regression, window chosen by AICc
  r <- seq_along(p)
  sm::sm.regression(r, p, h = sm::h.select(r, p, method = "aicc"), eval.points = r, display = "none")$estimate
}
curves <- season |> group_by(j, season) |> reframe(map_curve(rate)) |> group_by(j) |>
  mutate(step = lead(smooth_map(p)) - smooth_map(p)) |> ungroup()
period <- curves |> filter(step < delta) |> slice_min(r, by = j) |> transmute(j, season, length = r, start = k, end = k + r - 1)
top <- function(x, n) x |> slice_max(rate, n = n, with_ties = FALSE, by = j)
thresholds <- function(use, n = max(1, round(30 / length(use)))) {
  s <- season |> filter(j %in% use) |> left_join(select(period, j, start, end), by = "j")
  up <- \(x, z) mean(x) + z * sd(x)
  pre <- top(filter(s, i < start), n); epi <- top(filter(s, i >= start, i <= end), n); post <- top(filter(s, i > end), n)
  list(n = n, pre = pre, epi = epi, mean = mean(pre$rate), sd = sd(pre$rate), epidemic = up(pre$rate, qnorm(.95)),
       post = up(post$rate, qnorm(.95)), lmean = mean(log(epi$rate)), lsd = sd(log(epi$rate)),
       intensity = exp(up(log(epi$rate), qnorm(c(.5, .9, .95)))))
}
all4  <- thresholds(1:4)                          # for the season 2026/27
first <- thresholds(1:3)                          # for the season 2025/26

# the authors' package must give the same numbers
same <- function(x, use) {
  m <- mem::memmodel(ili[use], i.param = delta, i.level.intensity = c(.5, .9, .95))
  stopifnot(all.equal(c(x$epidemic, x$post, x$intensity), c(m$epidemic.thresholds, m$intensity.thresholds)),
            all.equal(period$length[use], unname(unlist(m$real.length.data[1, ]))))
}
same(all4, 1:4); same(first, 1:3)

# ---- look ------------------------------------------------------------------
ink <- "#14263b"; head <- "#002147"; muted <- "#55677a"; rule <- "#c9d5e3"; axis <- "#8496aa"
teal <- "#0E9AAB"; teal_ink <- "#0A6E7D"; teal_pale <- "#cfe9ed"; cobalt <- "#1B4DC7"; pale <- "#c3cedb"
red_ink <- "#C1343F"; red_pale <- "#f3c2bf"; amber <- "#E0960A"; amber_ink <- "#9A5B00"
font <- "Inter"
if (!font %in% systemfonts::system_fonts()$family) systemfonts::register_font(font,
  plain = "fonts/Inter-Regular.otf", bold = "fonts/Inter-Bold.otf", italic = "fonts/Inter-Italic.otf", bolditalic = "fonts/Inter-BoldItalic.otf")
pt <- \(x) x / .pt                                # text sizes below are in points
vn <- \(x, d = 1) formatC(x, format = "f", digits = d, decimal.mark = ",", big.mark = "")

theme_print <- function() {
  theme_minimal(base_family = font, base_size = 8) +
    theme(text = element_text(colour = ink), plot.title = element_text(size = 8.5, face = "bold", colour = head, margin = margin(t = 2, b = 4)),   # t: room for accents
          plot.title.position = "plot", panel.grid = element_blank(), axis.title = element_text(size = 7.5, colour = muted),
          axis.title.y = element_text(margin = margin(l = 2, r = 3)),
          axis.text = element_text(size = 7.5, colour = muted), axis.ticks = element_line(colour = axis, linewidth = .3),
          axis.ticks.length = unit(1.2, "mm"), strip.text = element_text(size = 8, face = "bold", colour = head, hjust = 0, margin = margin(b = 3)),
          panel.spacing.x = unit(3, "mm"), plot.margin = margin(.5, 1.2, .5, 0, "mm"))
}
note <- \(x, y, label, size = 7.5, colour = ink, ...) annotate("text", x = x, y = y, label = label, family = font,
                                                               size = pt(size), colour = colour, lineheight = 1.05, ...)
label_season <- \(j) set_names(str_c("Mùa ", 1:N, " (", str_sub(unique(season$season), 1, 5), str_sub(unique(season$season), 8, 9), ")"), 1:N)[j]
by_season <- facet_wrap(vars(j), nrow = 1, labeller = as_labeller(label_season))
week_axis <- scale_x_continuous(breaks = c(1, 7, 14, 20, 27, 33), labels = \(b) weeks[b], expand = expansion(add = .6))
save <- function(name, plot, height, width = 146) {   # mm; 146 mm is the text width of the PDF
  plot <- plot + plot_annotation(theme = theme(plot.margin = margin(0, 0, 0, 0)))   # the edges line up with the text
  ggsave(str_glue("print/figures/{name}.vi.svg"), plot, device = svglite::svglite, width = width, height = height, units = "mm", bg = "white")
}

# ---- 1. from the weekly series to seasons ----------------------------------
long <- series |> mutate(u = row_number(), start = as.Date(str_glue("{year}-01-04")), .after = week) |>
  mutate(monday = start - (as.integer(format(start, "%u")) - 1) + 7 * (week - 1)) |> select(-start)
cut_at <- long |> filter(week %in% c(40, 20)) |> mutate(y0 = if_else(week == 40, year, year - 1)) |>
  select(y0, week, u) |> pivot_wider(names_from = week, values_from = u, names_prefix = "w") |> filter(!is.na(w40)) |> mutate(j = row_number())
gap <- long |> mutate(g = cumsum(is.na(rate) != lag(is.na(rate), default = FALSE))) |> filter(is.na(rate)) |>
  summarise(a = min(u) - .5, b = max(u) + .5, .by = g)
long <- long |> left_join(cut_at |> filter(!is.na(w20)) |> reframe(u = w40:w20, .by = j), by = "u") |>
  mutate(kind = case_when(!is.na(j) ~ "season", u >= max(cut_at$w40) ~ "now", TRUE ~ "between"))
ymax <- 280
# slanted lines inside a box: "no data" stays visible without colour
hatch <- function(a, b, y1 = ymax, gap = 2.6, rise = 6) {
  c0 <- gap * seq(floor((a - y1 / rise) / gap), ceiling(b / gap))
  tibble(x = pmax(c0, a), xend = pmin(c0 + y1 / rise, b), y = (x - c0) * rise, yend = (xend - c0) * rise) |> filter(xend > x)
}
br <- cut_at |> mutate(w20 = coalesce(w20, max(long$u)), mid = (w40 + w20) / 2,
                       label = c(str_c("Mùa ", 1:N), "mùa 2026/27"))
new_year <- long |> filter(week == 1)
years <- long |> summarise(mid = mean(range(u)), .by = year)
p1a <- ggplot(long, aes(u, rate)) +
  geom_rect(aes(xmin = a, xmax = b, ymin = 0, ymax = ymax), gap, inherit.aes = FALSE, fill = "#f1f4f8") +
  geom_segment(aes(x, y, xend = xend, yend = yend), pmap_dfr(select(gap, a, b), hatch), colour = "#9fb0c3", linewidth = .25) +
  geom_col(aes(fill = kind), \(d) filter(d, !is.na(rate)), width = .8) +
  geom_segment(aes(x = w40 - .5, xend = w20 + .5, y = 296, yend = 296, linetype = j > N), br, colour = head, linewidth = .5) +
  geom_segment(aes(x = w40 - .5, xend = w40 - .5, y = 296, yend = 284), br, colour = head, linewidth = .5) +
  geom_segment(aes(x = w20 + .5, xend = w20 + .5, y = 296, yend = 284), filter(br, j <= N), colour = head, linewidth = .5) +
  geom_text(aes(mid, 318, label = label), filter(br, j <= N), family = font, fontface = "bold", size = pt(7.5), colour = head) +
  note(max(long$u) + .5, 318, "mùa 2026/27", hjust = 1, fontface = "bold", colour = head) +
  geom_segment(aes(x = u - .5, xend = u - .5, y = 0, yend = ymax), new_year, colour = rule, linewidth = .3) +
  annotate("label", x = mean(unlist(slice_min(filter(gap, a > cut_at$w20[1]), a, n = 1)[c("a", "b")])) + 7, y = 150, label = "không có\nsố liệu", family = font,
           size = pt(7), colour = ink, fill = "white", label.size = 0, label.padding = unit(.6, "mm"), lineheight = 1) +
  scale_fill_manual(values = c(season = cobalt, now = cobalt, between = "#8a9bb0"), guide = "none") +
  scale_linetype_manual(values = c("solid", "22"), guide = "none") +
  scale_x_continuous(breaks = years$mid, labels = years$year, expand = expansion(add = 1)) +
  scale_y_continuous(breaks = c(0, 100, 200), expand = expansion(mult = c(0, .02))) + coord_cartesian(clip = "off") +
  labs(title = "a  Số liệu theo tuần", x = NULL, y = "tỷ suất trên 100.000 dân") + theme_print() + theme(axis.ticks.x = element_blank())
filled <- filter(season, missing)
p1b <- ggplot(season, aes(i, rate)) + geom_vline(xintercept = 13.5, colour = rule, linewidth = .3) +
  geom_col(fill = cobalt, width = .8) + geom_hline(yintercept = 0, colour = axis, linewidth = .3) +
  geom_segment(aes(x = i, xend = i, y = 196, yend = 10), filled, colour = ink, linewidth = .35, arrow = arrow(length = unit(1.2, "mm"), type = "closed")) +
  geom_text(aes(x = 33.5, y = 232), filled, label = "tuần 19: thiếu,\nđược bù bằng 0", hjust = 1, family = font, size = pt(7), lineheight = 1, colour = ink) +
  by_season + week_axis + scale_y_continuous(breaks = c(0, 100, 200), limits = c(0, ymax), expand = expansion(mult = c(0, .02))) +
  labs(title = "b  Sau khi cắt thành từng mùa, từ tuần 40 đến tuần 20", x = "tuần", y = NULL) + theme_print()
save("mem-series", p1a / p1b + plot_layout(heights = c(1, .92)), 87)

# ---- 2. step 1: the best window for each length, and the MAP curve ----------
show_r <- c(3, 7, 11, 15)
one <- filter(season, j == 1)
win <- filter(curves, j == 1, r %in% show_r) |> mutate(end = k + r - 1, top = max(one$rate) * 1.12)
rows <- crossing(r = show_r, select(one, i, rate)) |> left_join(select(win, r, k, end), by = "r") |> mutate(inside = i >= k & i <= end)
p2a <- ggplot(rows) +
  geom_rect(aes(xmin = k - .5, xmax = end + .5, ymin = 0, ymax = top), win, fill = "#e8edf9", colour = cobalt, linewidth = .4) +
  geom_col(aes(i, rate, fill = inside), width = .8) + geom_hline(yintercept = 0, colour = axis, linewidth = .3) +
  geom_text(aes(34, top * .7, label = str_c(vn(p), "%")), win, hjust = 0, family = font, fontface = "bold", size = pt(8), colour = cobalt) +
  geom_text(aes(34, top * .34, label = "của cả mùa"), win, hjust = 0, family = font, size = pt(7), colour = muted) +
  geom_text(aes(-.4, top * .7, label = str_c("r = ", r, " tuần")), win, hjust = 0, family = font, fontface = "bold", size = pt(8), colour = head) +
  geom_text(aes(-.4, top * .34, label = str_c("tuần ", weeks[k], " đến ", weeks[end])), win, hjust = 0, family = font, size = pt(7), colour = muted) +
  facet_wrap(vars(r), ncol = 1) + scale_fill_manual(values = c(pale, cobalt), guide = "none") +
  scale_x_continuous(breaks = c(1, 7, 14, 20, 27, 33), labels = \(b) weeks[b], expand = expansion(add = c(1.6, 8.6))) +
  scale_y_continuous(breaks = NULL, expand = expansion(mult = c(0, .06))) + coord_cartesian(clip = "off") +
  labs(title = "a  Cửa sổ r tuần có tổng lớn nhất trong mùa 1", x = "tuần", y = NULL) + theme_print() +
  theme(strip.text = element_blank(), panel.spacing.y = unit(1.6, "mm"), axis.title.x = element_text(hjust = .4))
p2b <- ggplot(curves, aes(r, p, group = j)) +
  geom_line(data = filter(curves, j > 1), colour = "#93a3b6", linewidth = .4) +
  geom_line(data = filter(curves, j == 1), colour = cobalt, linewidth = .7) +
  geom_point(data = win, colour = cobalt, size = 1.9) +
  geom_text(aes(r + .9, p - 5.5, label = str_c(vn(p), "%")), win, hjust = 0, family = font, fontface = "bold", size = pt(7.5), colour = cobalt) +
  note(.9, 95, "mùa 2, 3, 4", colour = muted, hjust = 0) + note(9.4, 73.5, "mùa 1", colour = cobalt, fontface = "bold", hjust = 0) +
  note(11.4, 40, "Cửa sổ còn nằm trong\nđợt dịch: thêm một tuần,\ntỷ lệ tăng nhiều", hjust = 0, size = 7.2) +
  note(18.6, 71, "Cửa sổ đã bao trọn\nđợt dịch: thêm một\ntuần, tỷ lệ tăng rất ít", hjust = 0, size = 7.2) +
  annotate("segment", x = 11, xend = 5.6, y = 43.5, yend = 53, colour = muted, linewidth = .25) +
  annotate("segment", x = 24, xend = 24, y = 80, yend = 98, colour = muted, linewidth = .25) +
  scale_x_continuous(breaks = c(1, show_r, 20, 25, 30), expand = expansion(mult = c(.02, .02))) +
  scale_y_continuous(breaks = c(0, 50, 100), labels = \(b) str_c(b, "%"), limits = c(0, 103), expand = expansion(mult = c(0, 0))) +
  labs(title = "b  Đường MAP", x = "độ dài cửa sổ r (tuần)", y = NULL) + theme_print() + theme(axis.line.x = element_line(colour = axis, linewidth = .3))
save("mem-map", p2a + p2b + plot_layout(widths = c(1.12, 1)), 75)

# ---- 3. step 1: the length of the epidemic, and three periods in each season -
rs <- period$length[1]
inc <- curves |> filter(j == 1, r <= 20) |> mutate(kind = case_when(r < rs ~ "in", r == rs ~ "stop", TRUE ~ "out"))
p3a <- ggplot(inc, aes(r, step)) +
  geom_col(aes(fill = kind), width = .62) + geom_hline(yintercept = 0, colour = axis, linewidth = .3) +
  geom_hline(yintercept = delta, colour = amber_ink, linewidth = .5, linetype = "42") +
  geom_label(aes(label = vn(step), colour = kind), vjust = 0, nudge_y = .18, family = font, size = pt(7), fill = "white", label.size = 0, label.padding = unit(.4, "mm")) +
  note(20.6, delta + .75, str_c("δ = ", vn(delta), "%"), hjust = 1, colour = amber_ink, fontface = "bold") +
  note(12.6, 8.2, str_c("r = ", rs, ": thêm tuần thứ ", rs + 1, " chỉ tăng ", vn(inc$step[rs]), " điểm,\nlần đầu nhỏ hơn δ, nên đợt dịch dài ", rs, " tuần"), hjust = 0) +
  annotate("segment", x = 12.4, xend = rs + .1, y = 7.6, yend = inc$step[rs] + 1.6, colour = ink, linewidth = .35, arrow = arrow(length = unit(1.2, "mm"), type = "closed")) +
  scale_fill_manual(values = c(`in` = cobalt, stop = amber, out = pale), guide = "none") +
  scale_colour_manual(values = c(`in` = cobalt, stop = amber_ink, out = muted), guide = "none") +
  scale_x_continuous(breaks = 1:20, expand = expansion(add = .6)) + scale_y_continuous(breaks = c(0, 5, 10), limits = c(0, 11.8), expand = expansion(mult = 0)) +
  labs(title = "a  Mức tăng của đường MAP khi thêm một tuần, mùa 1", x = "độ dài cửa sổ r (tuần)", y = "điểm phần trăm") + theme_print()
parts <- period |> reframe(part = c("pre", "epi", "post"), a = c(1, start, end + 1), b = c(start - 1, end, S), length = length, .by = j) |>
  mutate(label = case_match(part, "pre" ~ "trước\ndịch", "epi" ~ "đợt\ndịch", "post" ~ "sau\ndịch"))
split <- season |> left_join(select(period, j, start, end), by = "j") |> mutate(part = case_when(i < start ~ "pre", i <= end ~ "epi", TRUE ~ "post"))
part_fill <- c(pre = "#8fd0d8", epi = cobalt, post = pale)
p3b <- ggplot(split) +
  geom_rect(aes(xmin = a - .45, xmax = b + .45, ymin = -84, ymax = -10, fill = part), parts) +
  geom_text(aes((a + b) / 2, -47, label = label, colour = part), parts, family = font, fontface = "bold", size = pt(7), lineheight = .95) +
  geom_col(aes(i, rate, fill = part), width = .8) +
  geom_text(aes(start, 336, label = str_c(length, " tuần")), period, hjust = 0, family = font, fontface = "bold", size = pt(7.5), colour = cobalt) +
  geom_text(aes(start, 296, label = str_c("tuần ", weeks[start], " đến ", weeks[end])), period, hjust = 0, family = font, size = pt(7.2), colour = cobalt) +
  geom_segment(aes(x = start - .5, xend = start - .5, y = -84, yend = 352), period, colour = cobalt, linewidth = .35, linetype = "22") +
  geom_segment(aes(x = end + .5, xend = end + .5, y = -84, yend = 274), period, colour = cobalt, linewidth = .35, linetype = "22") +
  scale_fill_manual(values = part_fill, guide = "none") + scale_colour_manual(values = c(pre = head, epi = "white", post = head), guide = "none") +
  by_season + week_axis + scale_y_continuous(breaks = c(0, 100, 200), limits = c(-86, 354), expand = expansion(mult = 0)) + coord_cartesian(clip = "off") +
  labs(title = "b  Đợt dịch của bốn mùa với δ = 2,8%", x = "tuần", y = "tỷ suất trên 100.000 dân") + theme_print()
save("mem-opt", p3a / p3b + plot_layout(heights = c(.76, 1)), 97)

# ---- 4. step 2: the epidemic threshold --------------------------------------
# One rate axis for the four seasons and the normal curve, so that the threshold
# is one horizontal line across the whole figure. Each number stands above its
# week, on a white ground where it crosses a line.
in_period <- function(sel, which) split |> filter(part == which) |> left_join(transmute(sel, j, i, top = TRUE), by = c("j", "i")) |> mutate(top = coalesce(top, FALSE))
free_seasons <- facet_grid(cols = vars(j), scales = "free_x", space = "free_x", labeller = as_labeller(\(j) str_c("Mùa ", j)))
every_week <- \(add, by = 2) scale_x_continuous(breaks = \(l) seq(ceiling(l[1] + add), floor(l[2] - add), by = by), labels = \(b) weeks[b], expand = expansion(add = add))
num_size <- 6.4                                   # points
num_mm <- \(label) systemfonts::string_width(label, family = font, size = num_size, res = 72) * 25.4 / 72   # length of the text on paper
lim4 <- c(0, 24); thr4 <- all4$epidemic; per_mm4 <- diff(lim4) / 52
pre <- in_period(all4$pre, "pre") |> mutate(label = vn(rate), y1 = rate + .3, y2 = y1 + (num_mm(label) + .8) * per_mm4)
p4a <- ggplot(pre, aes(i, rate)) +
  geom_hline(yintercept = all4$mean, colour = "#6fb3bc", linewidth = .4) + geom_col(aes(fill = top), width = .78) +
  geom_hline(yintercept = thr4, colour = red_ink, linewidth = .55, linetype = "42") + geom_hline(yintercept = 0, colour = axis, linewidth = .3) +
  geom_rect(aes(xmin = i - .4, xmax = i + .4, ymin = y1, ymax = y2), \(d) filter(d, top), fill = "white") +
  geom_text(aes(x = i - .07, y = y1 + .4 * per_mm4, label = label), \(d) filter(d, top), angle = 90, hjust = 0, family = font, size = pt(num_size), colour = teal_ink) +
  scale_fill_manual(values = c("#a9dbe1", teal_ink), guide = "none") +
  geom_text(aes(x, y, label = label), tibble(j = 2, x = .7, y = thr4 + 2.1, label = str_c("ngưỡng dịch\nt* = ", vn(thr4))),
            hjust = 0, family = font, fontface = "bold", size = pt(7.5), lineheight = 1.05, colour = red_ink) +
  free_seasons + every_week(.3, 4) + scale_y_continuous(breaks = c(0, 5, 10, 15, 20), limits = lim4, expand = expansion(mult = 0)) + coord_cartesian(clip = "off") +
  labs(title = "a  Các tuần trước dịch của bốn mùa", x = "tuần", y = "tỷ suất trên 100.000 dân") + theme_print() + theme(panel.spacing.x = unit(2, "mm"))
curve4 <- tibble(y = seq(0, lim4[2], .02), d = dnorm(y, all4$mean, all4$sd) / dnorm(0, 0, all4$sd))
p4b <- ggplot(curve4) +
  geom_ribbon(aes(y = y, xmin = 0, xmax = d), \(q) filter(q, y <= thr4), fill = "#dcf0f2", orientation = "y") +
  geom_ribbon(aes(y = y, xmin = 0, xmax = d), \(q) filter(q, y >= thr4), fill = "#eda9a4", orientation = "y") +
  geom_hline(yintercept = all4$mean, colour = "#6fb3bc", linewidth = .4) + geom_hline(yintercept = thr4, colour = red_ink, linewidth = .55, linetype = "42") +
  geom_segment(aes(x = 0, xend = .08, y = rate, yend = rate), all4$pre, colour = teal_ink, linewidth = .3) +
  geom_path(aes(d, y), colour = ink, linewidth = .5) +
  note(.13, 7.6, "95%\ndiện tích", colour = teal_ink, fontface = "bold", hjust = 0) + note(.13, 2.6, str_c("trung bình\n", vn(all4$mean, 2)), colour = teal_ink, fontface = "bold", hjust = 0) +
  note(.44, 18, "5%\ndiện tích", colour = red_ink, fontface = "bold", hjust = 0) +
  annotate("segment", x = .41, xend = .17, y = 17.6, yend = 15.2, colour = red_ink, linewidth = .3) +
  annotate("segment", x = 1.02, xend = 1.02, y = all4$mean, yend = thr4, colour = ink, linewidth = .3, arrow = arrow(length = unit(1.1, "mm"), type = "closed", ends = "both")) +
  note(.98, 12.55, str_c("1,645 × ", vn(all4$sd, 2)), hjust = 1, size = 7) +
  scale_x_continuous(breaks = NULL, expand = expansion(mult = 0)) + scale_y_continuous(breaks = NULL, expand = expansion(mult = 0)) +
  coord_cartesian(xlim = c(0, 1.06), ylim = lim4, clip = "off") +
  labs(title = "b  Phân phối chuẩn", x = NULL, y = NULL) + theme_print() + theme(plot.margin = margin(.5, .5, .5, 3, "mm"), axis.line.y = element_line(colour = axis, linewidth = .3))
save("mem-threshold", p4a + p4b + plot_layout(widths = c(3.6, 1)), 69)

# ---- 5. step 3: the intensity thresholds -------------------------------------
# The rate axis is logarithmic, so weeks are points: the length of a bar has no
# meaning on such an axis.
I <- all4$intensity; I_name <- c("I₅₀", "I₉₀", "I₉₅"); I_type <- c("12", "42", "solid")
lim5 <- c(9.5, 540); per_mm5 <- log(lim5[2] / lim5[1]) / 52
cuts <- geom_hline(aes(yintercept = y, linetype = type), tibble(y = I, type = I_type), colour = amber_ink, linewidth = .5)
epi <- in_period(all4$epi, "epi") |> mutate(label = vn(rate), y1 = rate * exp(1.1 * per_mm5), y2 = y1 * exp((num_mm(label) + .8) * per_mm5))
p5a <- ggplot(epi, aes(i, rate)) + cuts + scale_linetype_identity() +
  geom_rect(aes(xmin = i - .4, xmax = i + .4, ymin = y1, ymax = y2), \(d) filter(d, top), fill = "white") +
  geom_line(colour = "#9db3e6", linewidth = .4) + geom_point(aes(fill = top), shape = 21, size = 1.6, stroke = .4, colour = cobalt) +
  geom_text(aes(x = i - .05, y = y1 * exp(.4 * per_mm5), label = label), \(d) filter(d, top), angle = 90, hjust = 0, family = font, size = pt(num_size), colour = cobalt) +
  scale_fill_manual(values = c("white", cobalt), guide = "none") + free_seasons + every_week(.6) +
  scale_y_log10(breaks = c(10, 20, 50, 100, 200, 400), limits = lim5, oob = scales::oob_keep, expand = expansion(mult = 0)) +
  labs(title = "a  Các tuần trong đợt dịch của bốn mùa", x = "tuần", y = "tỷ suất trên 100.000 dân, thang logarit") +
  theme_print() + theme(panel.spacing.x = unit(2, "mm"), axis.line.x = element_line(colour = axis, linewidth = .3))
curve5 <- tibble(y = exp(seq(log(lim5[1]), log(lim5[2]), length.out = 1200)), d = dnorm(log(y), all4$lmean, all4$lsd) / dnorm(0, 0, all4$lsd))
band <- tibble(lo = c(0, I), hi = c(I, Inf), fill = c("#e4eaf8", "#fbe7c3", "#eebb5c", "#b9772a"))
p5b <- ggplot(curve5)
for (q in 1:4) p5b <- p5b + geom_ribbon(aes(y = y, xmin = 0, xmax = d), filter(curve5, y >= band$lo[q], y <= band$hi[q]), fill = band$fill[q], orientation = "y")
p5b <- p5b + cuts + scale_linetype_identity() +
  geom_segment(aes(x = 0, xend = .1, y = rate, yend = rate), all4$epi, colour = cobalt, linewidth = .3) + geom_path(aes(d, y), colour = ink, linewidth = .5) +
  note(.44, exp(all4$lmean - .55 * all4$lsd), "50%", colour = cobalt, fontface = "bold") + note(.44, exp(all4$lmean + .6 * all4$lsd), "40%", colour = amber_ink, fontface = "bold") +
  note(.66, sqrt(I[2] * I[3]) * 1.01, "5%", colour = amber_ink, fontface = "bold", size = 7) + note(.4, exp(all4$lmean + 2.05 * all4$lsd), "5%", colour = amber_ink, fontface = "bold", size = 7) +
  note(1.1, I * c(1, .95, 1.05), str_c(I_name, " = ", vn(I)), colour = amber_ink, fontface = "bold", hjust = 0) +
  scale_x_continuous(breaks = NULL, expand = expansion(mult = 0)) + scale_y_log10(breaks = NULL, expand = expansion(mult = 0)) +
  coord_cartesian(xlim = c(0, 1.05), ylim = lim5, clip = "off") +
  labs(title = "b  Phân phối chuẩn", x = NULL, y = NULL) + theme_print() + theme(plot.margin = margin(.5, 16.5, .5, 3, "mm"), axis.line.y = element_line(colour = axis, linewidth = .3))
save("mem-intensity", p5a + p5b + plot_layout(widths = c(3.3, 1)), 69)

# ---- 6. watching a season with the thresholds of the seasons before it --------
level_name <- c("mức nền", "thấp", "trung bình", "cao", "rất cao")
level_fill <- c("#6ec2cd", "#3d68cf", "#eec578", "#e29b16", "#9a5b00", "#b2dfe4")   # as on the web page; the last one: after the epidemic
watch <- function(t, x) {                         # the season so far: alert, peak, end, level of each week
  alert <- which(t > x$epidemic)[1]; peak <- which.max(t)
  after <- which(seq_along(t) > max(alert, peak) & t < x$post)
  end <- if (length(after)) after[1] else NA
  level <- 1 + (t > x$epidemic) + (t > x$intensity[1]) + (t > x$intensity[2]) + (t > x$intensity[3])
  if (!is.na(end)) level[end:length(t)] <- 6
  list(alert = alert, peak = peak, end = end, week = tibble(i = seq_along(t), rate = t, level = level))
}
panel6 <- function(w, x, top, title, at, week_at) {
  cut <- c(x$epidemic, x$intensity); cut_name <- c("t*", I_name); on <- cut < top; n <- nrow(w$week)
  mid <- (c(0, cut) + pmin(c(cut, Inf), top)) / 2
  ggplot(w$week, aes(i, rate)) +
    geom_hline(aes(yintercept = y, linetype = type, colour = col), tibble(y = cut, type = c("42", I_type), col = c(red_ink, rep(amber_ink, 3)))[on, ], linewidth = .5) +
    geom_col(aes(fill = factor(level, 1:6)), width = .8) + geom_hline(yintercept = 0, colour = axis, linewidth = .3) +
    annotate("text", x = n + .6 + n / 22, y = mid[c(TRUE, on)], label = level_name[c(TRUE, on)], hjust = 0, family = font, size = pt(7.5), colour = ink) +
    scale_fill_manual(values = level_fill, drop = FALSE, guide = "none") + scale_linetype_identity() + scale_colour_identity() +
    scale_x_continuous(breaks = at, labels = week_at[at], expand = expansion(mult = 0)) +
    scale_y_continuous(breaks = c(if (cut[1] > top / 12) 0, cut[on]), labels = c(if (cut[1] > top / 12) "0", str_c(cut_name[on], " = ", vn(cut[on]))), expand = expansion(mult = 0)) +
    coord_cartesian(xlim = c(.4, n + .6), ylim = c(0, top), clip = "off") + labs(title = title, x = "tuần", y = NULL) + theme_print() + theme(axis.text.y = element_text(colour = ink))
}
point_at <- function(x, y, xt, yt, label, hjust = 1) list(
  annotate("segment", x = xt, xend = x, y = yt, yend = y, colour = ink, linewidth = .3, arrow = arrow(length = unit(1.1, "mm"), type = "closed")),
  note(xt + if (hjust == 1) -.25 else .25, yt, label, hjust = hjust))
w3 <- watch(filter(season, j == 4)$rate, first); r3 <- w3$week$rate
p6a <- panel6(w3, first, 285, "a  Mùa 2025/26", c(1, 7, 14, 20, 27, 33), weeks) +
  point_at(w3$alert, r3[w3$alert] + 3, w3$alert - .3, 106, str_c("báo động\ntuần ", weeks[w3$alert], ": ", vn(r3[w3$alert]))) +
  point_at(w3$peak + .5, r3[w3$peak] - 6, w3$peak + 2, r3[w3$peak] - 6, str_c("đỉnh dịch\ntuần ", weeks[w3$peak], ": ", vn(r3[w3$peak])), hjust = 0) +
  point_at(w3$end, r3[w3$end] + 3, w3$end + 1.6, 106, str_c("kết thúc\ntuần ", weeks[w3$end], ": ", vn(r3[w3$end])), hjust = 0)
now <- filter(long, kind == "now"); w4 <- watch(now$rate, all4)
p6b <- panel6(w4, all4, 88, str_c("b  Mùa 2026/27, đến tuần ", max(now$week)), seq(1, nrow(now), 2), now$week) +
  geom_text(aes(y = rate + .9, label = vn(rate)), \(d) filter(d, i != w4$alert), vjust = 0, family = font, size = pt(6.8), colour = ink) +
  point_at(w4$alert - .05, w4$week$rate[w4$alert] + .8, w4$alert - 1.2, 41, str_c("báo động\ntuần ", now$week[w4$alert], ": ", vn(now$rate[w4$alert])))
save("mem-monitor", p6a + theme(plot.margin = margin(.5, 15, .5, 0, "mm")) + p6b + theme(plot.margin = margin(.5, 15.5, .5, 1, "mm")) + plot_layout(widths = c(1.04, 1)), 71)
