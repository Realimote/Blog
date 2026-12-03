---
title: 'Arch Linux 上的 Niri 桌面笔记'
description: '从当前的 Shorin-Niri 配置出发，记录滚动分栏、快捷键、浮动终端，以及 Waybar 和 Matugen 各自负责的部分。'
pubDate: 2026-10-22
updatedDate: 2026-12-02
category: Linux
tags: [Arch Linux, Niri, Shorin-Niri, Waybar]
issue: '002'
reading: 4
draft: false
---

我的桌面运行在 Arch Linux 上，窗口交给 Shorin-Niri，面板交给 Waybar。我整理这份配置时，先看的是打开终端、切换窗口和调整列宽这几件事。它们散在几份文件里，但顺着快捷键往下找，基本就能读懂桌面是怎么运转的。

## 从入口读起

`~/.config/niri/config.kdl` 是入口，保留输入设备、总览和自启动的设置。快捷键、窗口规则和布局分别拆出，调整某一项时可以直接找到对应文件。

```text
~/.config/niri/
  config.kdl
  binds.kdl
  layout.kdl
  rule.kdl
  blur.kdl
  colors.kdl
  output.kdl
  animations.kdl
  debug.kdl
```

排查按键先看 `binds.kdl`，排查应用的初始位置和显示方式先看 `rule.kdl`。`layout.kdl` 管列宽和间距，`blur.kdl` 管背景模糊。焦点环的颜色由单独引入的 `colors.kdl` 提供。

## 在列之间移动

同一工作区里的列沿水平方向铺开。默认新列占一半宽度，列间留 `10` 个逻辑像素。`Mod+R` 在约三分之一、二分之一和三分之二的列宽之间切换。`center-focused-column` 设为 `never`，切换焦点时不会强制把每一列推到屏幕中央。

方向键和 `H J K L` 沿用同一套方向。加上 `Ctrl`，操作就从切换焦点变成移动列或窗口。

| 快捷键 | 动作 |
| --- | --- |
| `Mod+H` / `Mod+L` | 聚焦左列或右列 |
| `Mod+J` / `Mod+K` | 聚焦同列中下方或上方的窗口 |
| `Mod+Ctrl+H` / `Mod+Ctrl+L` | 向左或向右移动当前列 |
| `Mod+1` 至 `Mod+9` | 切换到对应编号的工作区 |
| `Mod+Ctrl+1` 至 `Mod+Ctrl+9` | 把当前列移到对应工作区 |
| `Mod+O` | 打开或关闭工作区总览 |
| `Alt+Tab` | 在 Fuzzel 的列表里查找窗口 |

## 给临时窗口留个位置

`Mod+Enter` 启动独立的 Kitty 实例，`Mod+T` 以 `--single-instance` 启动普通终端。`Mod+/` 也打开 Kitty，但额外指定了 `quickterminal` 类名。`rule.kdl` 会把它匹配为浮动窗口，放在屏幕上方。临时查一条命令时，原来的列顺序可以留在原地。

窗口外观也按用途分开。全局规则设了 `0.97` 的窗口不透明度和 `8` 的圆角，画中画和播放器有单独的浮动或不透明规则。模糊配置对普通窗口使用 `xray`，Fuzzel 的启动器层则关闭 `xray`，保留背景模糊。终端内部的字体与透明度写在[另一篇 Kitty 笔记](/blog/terminal-aesthetics-kitty/)里。

## 面板和配色各有入口

`config.kdl` 启动 Waybar、Mako 和 Fcitx5，分别负责面板、通知和输入法。壁纸由 `awww-daemon` 提供，普通桌面和总览各有一个实例。改面板内容时直接看 Waybar 的配置，改窗口行为时回到 Niri。

配色交给 Matugen。它的模板分别为 Niri、Waybar 和 Kitty 生成颜色文件。Niri 的焦点环颜色可以跟着这套配色走，布局和按键仍然留在自己的文件里。

## 改完先验证

这次记录使用的版本是 `niri 26.04-shorin`。调整过 `include`、窗口规则或快捷键后，可以在终端里校验当前配置。

```bash
niri validate
```

验证通过后，再按实际使用顺序试一遍。先打开普通终端和浮动终端，再切换列宽和工作区。这样既能发现配置格式的问题，也能确认规则确实匹配到了预期的窗口。
