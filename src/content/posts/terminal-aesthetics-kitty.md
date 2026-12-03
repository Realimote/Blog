---
title: 'Kitty 终端的字体、透明度与配色'
description: '记录 Kitty 的实际配置。字体和留白在终端里设置，配色由 Matugen 生成，窗口位置和模糊由 Niri 管理。'
pubDate: 2026-08-05
updatedDate: 2026-12-02
category: Linux
tags: [Kitty, Niri, Matugen]
issue: '001'
reading: 2
draft: false
---

我的桌面给 Kitty 留了两个入口。普通终端在滚动布局里打开，临时终端以浮动窗口打开。两者共用一份字体与配色，差别来自 [Niri 的窗口规则](/blog/arch-niri-shorin-desktop/)。

## 字体与窗口留白

下面几行摘自 `~/.config/kitty/kitty.conf`。字体是 JetBrains Maple Mono，字号设为 `13.5`，窗口内边距是 `5`。光标用方块，启动的 Shell 是 Fish。

```ini
window_padding_width 5
hide_window_decorations yes
background_opacity 0.8
font_family JetBrains Maple Mono
font_size 13.5
shell fish
cursor_shape block
```

`background_opacity` 管的是 Kitty 自己的背景，Niri 还有一层窗口不透明度和背景模糊规则。普通终端和浮动终端可以放在同一张壁纸上比较，确认文字在不同背景下都看得清。

## 配色从 Matugen 生成

`kitty.conf` 引入 `themes/matugen.conf`，末尾的主题段还会加载 `current-theme.conf`。我核对时，这两份文件的颜色内容相同。Matugen 的 Kitty 模板会写入前一份文件，再通过 Kitty 的主题命令重新加载配色。

要调整选中文字、终端背景或命令输出的颜色，入口在 Matugen 的 `templates/kitty-colors.conf`。调整字体、内边距或光标时，直接改 `kitty.conf`。下次重新生成配色时，字号和布局偏好仍留在原来的配置里。
