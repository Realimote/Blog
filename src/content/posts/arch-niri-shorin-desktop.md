---
title: 'Arch Linux + Shorin-Niri：把桌面收成一套工作流'
description: '我的日常环境是 Arch Linux + Shorin-Niri + Kitty，而不是 NixOS + Hyprland。记录 Niri 的滚动分栏、DMS 顶栏、Kitty 终端和 KDE Plasma 视觉实验之间的分工。'
pubDate: 2026-10-22
category: Linux
tags:
  - Arch Linux
  - Niri
  - Shorin-Niri
  - Kitty
issue: '006'
reading: 12
draft: false
---

先把现在的组合说清楚：**Arch Linux + Shorin-Niri + Kitty**。

不是 NixOS，也不是 Hyprland。Shorin-Niri 是一套围绕 Niri 和 DMS 的 Arch 桌面预设，Niri 负责窗口和滚动分栏，DMS 负责顶栏与控制中心，Kitty 负责终端。KDE Plasma 则被我留在了另一块画布上，专门做视觉实验和美化日记。

这不是一份“从零安装 Arch”的完整教程。更像一次配置盘点：哪些东西真的每天在用，哪些只是为了截图存在。

## 为什么最后是 Niri

Niri 最特别的地方不是“又一个平铺窗口管理器”，而是它把窗口组织成一条**可横向滚动的列**。

传统平铺 WM 里，窗口数量一多，屏幕就会被切碎；你会开始计算比例、挪动窗口、给不同工作区分配角色。Niri 不要求你同时看见所有东西：一列一列排好，需要时横向滚动过去。窗口多并不等于信息密度必须变高。

对我来说，这解决了三个问题：

- 写代码时，编辑器和终端可以并排，文档或浏览器在右边一列，需要时滚过去；
- 多显示器不再是“把窗口搬到另一个屏幕”，而是把工作区放在另一块物理画布上；
- 很少需要手动调整窗口大小，因为布局本身就决定了阅读顺序。

它不像 KDE Plasma 那样把“桌面”作为一个完整产品提供，而是把窗口管理抽成一套非常小的规则。你可以只关心窗口、工作区和快捷键，剩下的交给别的程序。

## Shorin-Niri 提供了什么

Shorin-Niri 可以理解成一套针对 Arch Linux 的 Niri 起步配置：它把 Niri、DMS 和一组默认设置打包起来，省掉了第一次搭 Niri 时最繁琐的那一段。

我会把它当作**起点**，而不是不可修改的发行版：

- 它提供的默认键位和视觉风格可以先跑起来；
- 真正属于我的改动放在独立的 dotfiles 里；
- Shorin 的管理命令只维护它自己的部分，自己的覆盖要自己负责；
- 升级前先看 diff，不要把上游配置和自己的修改混在一起。

具体包名和安装步骤会随 Shorin 的文档变化，这里不复制一份可能过期的安装清单。重要的不是“一键脚本跑完了”，而是之后能不能说清楚每个文件属于谁。

## 我的配置文件结构

Niri 的配置是可读的 KDL，不需要编译，也不需要把系统状态写成一棵巨大的表达式。我的 dotfiles 大致是这样：

```text
~/dotfiles/
├── niri/
│   ├── config.kdl
│   └── binds.kdl
├── kitty/
│   └── kitty.conf
├── nvim/
│   └── init.lua
├── plasma/
│   └── notes.md
├── wallpapers/
└── README.md
```

`niri/` 和 `kitty/` 通过 GNU Stow 链接到 `~/.config`，这样配置可以在不同机器之间复制，也不会把整个 home 目录塞进 git。

```bash
stow --target="$HOME" niri kitty nvim
```

`plasma/` 不是另一套 dotfiles。它保存的是主题笔记、颜色记录和恢复步骤，因为 Plasma 的配置经常跨越多个文件，还可能包含二进制资源。这部分后面再说。

## Niri 的配置只做三件事

我尽量不让 `config.kdl` 变成第二个操作系统。它只负责输入、布局和快捷键，其他东西能交给应用就交给应用。

```kdl
input {
  keyboard {
    xkb { layout "us,cn" }
  }

  touchpad {
    natural-scroll
  }
}

layout {
  gaps 8
  center-focused-column "never"
}

binds {
  Mod+Return { spawn "kitty"; }
  Mod+Q { close-window; }

  Mod+H { focus-column-left; }
  Mod+L { focus-column-right; }
  Mod+J { focus-window-down; }
  Mod+K { focus-window-up; }

  Mod+1 { focus-workspace 1; }
  Mod+2 { focus-workspace 2; }
  Mod+Shift+1 { move-column-to-workspace 1; }
}
```

我最常用的其实只有四类动作：

1. 打开终端；
2. 在列之间移动；
3. 在列内部选择窗口；
4. 把当前列送到另一个工作区。

`Mod+J/K` 和 `Mod+H/L` 分开，是为了避免“移动焦点”和“移动窗口”抢同一组键。按键数量多一点没关系，肌肉记忆建立起来之后，桌面会变得非常安静。

## DMS：信息应该按需出现

Shorin-Niri 使用 DMS 提供顶栏和桌面控制。它比传统的“把所有系统信息堆在屏幕上”更适合我：

- 常驻的只有时间、网络、音量和电池；
- CPU、内存和天气收进控制中心；
- 需要专注时，顶栏可以隐藏；
- 顶栏的视觉规则与 Kitty 保持一致，而不是另做一套。

DMS 的配置我尽量少改。一个桌面 shell 的默认布局通常已经考虑了可读性，真正需要调整的是信息出现的优先级，而不是再加三个监控模块。

## Kitty 只负责终端

Kitty 是这套桌面里最稳定的部分。Niri 可以换、顶栏可以重写、主题可以推翻，但终端只需要可靠地打开、支持真彩色、显示 Nerd Font 图标，并保持舒适的行高。

```ini
# ~/.config/kitty/kitty.conf
font_family      Maple Mono NF
font_size        12.5
background_opacity 0.94
background_blur    16
window_padding_width 16
disable_ligatures never
```

这套配置的原则和桌面一样：字体的可读性优先于透明度和装饰；透明度只做到“能感受到壁纸”，不做到“能看见壁纸内容”。更完整的字体和配色取舍写在[终端也要有审美](/blog/terminal-aesthetics-kitty/)里。

## KDE Plasma 在桌面上留下了什么

KDE Plasma 仍然值得保留。它是我第一次认真折腾桌面美化的地方，也是目前最适合做视觉实验的环境：全局主题、Kvantum、面板、窗口装饰、SDDM 都能独立替换，失败一次也不会让整个工作流停摆。

现在它和 Niri 分工明确：

- **Niri**：日常工作、写代码、阅读、终端；
- **Plasma**：主题搭配、透明度、模糊、面板和登录界面的实验；
- **dotfiles**：保存 Niri、Kitty 和 Neovim 的可复用配置；
- **plasma notes**：保存 Plasma 的主题记录和恢复步骤，而不是假装它完全声明式。

如果你也同时使用两个桌面，最重要的不是让它们看起来一样，而是让它们各自有清晰的责任。Niri 不需要拥有 Plasma 的面板，Plasma 也不需要模仿 Niri 的滚动分栏。

Plasma 的具体美化流程，我写在了[第一篇 Plasma 美化日记](/blog/kde-plasma-beautification-diary-01/)里。

## 系统更新的边界

Arch 的滚动更新给了我很大的自由，也让“上次是怎么修好的”变得更重要。

我的更新顺序是：

```bash
# 1. 先看新闻和待更新的包
sudo pacman -Syu

# 2. 重启后再确认 Niri、Kitty 和输入法
# 3. 如果有新的配置改动，先在 dotfiles 里提交
git -C ~/dotfiles status --short
```

我不会再为了“保持最新”去追每一个 AUR 包，也不会把系统更新和桌面实验放在同一个晚上。一次只改一层：系统更新是一层，Niri 配置是一层，主题是一层。出问题时，至少知道应该先回退哪一层。

## 现在的桌面

它不追求让每个像素都出现在同一张截图里。

Niri 的滚动列把窗口收成一条工作流，DMS 把状态收进一个低调的顶栏，Kitty 把终端变成一块稳定的工作区。KDE Plasma 留在旁边，继续提醒我：桌面美化不是把所有颜色都打开，而是知道每一层什么时候应该退后。

接下来我会继续补 Plasma 的美化日记，也会把 Niri 的按键和 DMS 配置整理成可以分享的 dotfiles。桌子还在变，但它已经不再需要靠重装来维持了。

> 如果你也在 Arch 上使用 Niri 或 Plasma，欢迎写信交换配置思路。比起“最终截图”，我更想知道你为什么保留某个设置。
