---
title: '终端也要有审美：Kitty、字体与一套克制的配色'
description: 'Ricing 不只是截图。从字体、透明度到颜色语义，记录我如何把终端调成适合长时间阅读的样子。'
pubDate: 2026-08-05
category: Linux
tags:
  - Kitty
  - 终端
  - 字体
  - 配色
issue: '001'
reading: 6
draft: false
---

我的终端配置被重写了很多次。刚开始追求炫酷：全透明、背景图、发光的提示符、十二个颜色同时出现在状态栏里。后来我每天要在里面待八个小时，审美标准就变了。

现在这套配置的目标很简单：**不抢内容，也不将就。**

## 字体是第一优先级

代码的主体是字符。字体的可读性、标点的区分度、等宽数字，直接决定你读代码的疲劳程度。

我使用的是 Maple Mono NF，12.5px，行高 1.2。选择它的原因很具体：

- 标点符号有足够区分度，`i`、`l`、`1` 不容易混淆；
- Nerd Font 图标完整，能显示 Git 状态和文件类型；
- 字重偏中等，在深色背景上不会显得过细；
- 圆润但不影响代码的垂直对齐。

```ini
# ~/.config/kitty/kitty.conf
font_family      Maple Mono NF
bold_font        auto
italic_font      auto
bold_italic_font auto
font_size        12.5
disable_ligatures never
```

我保留字体连字，但只在代码里使用。日志和文本编辑时，连字会让某些符号难以直接搜索，这一点需要自己权衡。

## 透明度：可以有一点，但不能太多

透明终端很漂亮。但当背景内容是一条亮色网页横幅时，任何透明度都会变成噪音。

```ini
background_opacity 0.94
background_blur    16
window_padding_width 16
```

0.94 是我找到的平衡点：能感觉到窗口与壁纸的关系，又不影响文字的对比度。`background_blur` 让背景不至于变成完全不可读的色块，也不会把壁纸的细节带进代码里。

## 颜色应该是一套语义

最省心的办法不是手动挑选十六个颜色，而是使用一份 Base16 或 Base24 方案，然后只覆盖必要项。我的主题基于 Everforest，搭配一个酸绿色的强调色。

```ini
# ~/.config/kitty/theme.conf
background            #1b211b
foreground            #d3d8ce

selection_background  #38463a
selection_foreground  #f2f4ee
cursor                #c9f75b
cursor_text_color     #10140f

color0  #232b23
color8  #4d584d

color1  #d17a72
color9  #e09288

color2  #9dbb7a
color10 #b3d08e

color3  #d7b66d
color11 #e6c984

color4  #7d9daf
color12 #94b5c6

color5  #b79abf
color13 #cfb3d5

color6  #7fb0a3
color14 #96c9bc

color7  #d3d8ce
color15 #eef1e9
```

使用颜色的规则：

- 红色只用于错误和删除；
- 绿色只用于成功和新增；
- 黄色只用于警告；
- 蓝色只用于链接和信息；
- 强调色只用于光标和当前活动项。

当颜色数量变少，状态反而变得更清楚。你不需要记住第 12 个 ANSI 色代表什么。

## Shell 提示符应该提供上下文

我从 Powerlevel10k 换成了 Starship，并把它压缩成两行。

```toml
# ~/.config/starship.toml
format = """
[╭─](fg:#5b665b)[$username](fg:#9dbb7a)[ at ](fg:#5b665b)[$hostname](fg:#7d9daf)
[ in ](fg:#5b665b)[$directory](fg:#d3d8ce)[ ](fg:#5b665b)$git_branch$git_status
[╰─](fg:#5b665b)[❯](fg:#c9f75b) """

right_format = """[$time](fg:#5b665b)"""

add_newline = false
command_timeout = 500

[git_branch]
format = "[$branch](fg:#d7b66d)"
```

第一行告诉我在哪里，第二行留给我输入命令。Git 分支只在该目录是仓库时出现。没有需要被持续展示的 Node 版本，也没有把整个 CPU 温度曲线塞进提示符。

## 几个每天都会用到的命令

```bash
# 模糊跳转
z dotfiles

# 搜索文本，尊重 .gitignore
rg -n "TODO" --hidden --glob '!node_modules'

# 看目录
eza --long --header --git --icons

# 查看文件
bat --style=plain --paging=never README.md

# 历史搜索
history | fzf --tac --no-sort
```

我把这些设为别名，但不把它们包装成更复杂的脚本。命令的原始语义很重要，尤其是当你需要把它们复制到远程服务器或 CI 里时。

## 一张好看的截图不是终点

Ricing 很容易变成对截图的追求。背景、边框、字体、模糊，每一项都可以无限调整。最终你会发现，真正每天使用的配置往往比截图里的简单：

- 没有会动的背景；
- 没有满屏的系统监控；
- 没有三个互相竞争的高亮色；
- 没有你从未看过第二次的面板。

终端应该让你更快地知道自己在哪、在做什么。除此之外的美，才是有意义的。

我的 `~/.config/kitty` 和 `~/.config/starship.toml` 还在持续变化，但改动越来越小。这可能是成熟的标志：你不再寻找下一套主题，而是开始认真对待眼前这一套。
