---
title: 'Neovim 作为 IDE：一份尽量简单的 Lua 配置'
description: '不追求插件数量，也不重新发明 VS Code。记录我如何用原生 LSP、Treesitter 和少量插件保持编辑器的轻快。'
pubDate: 2026-09-10
category: 开发
tags:
  - Neovim
  - Lua
  - LSP
  - 工具链
issue: '003'
reading: 8
draft: false
---

我曾经拥有一份非常庞大的 Neovim 配置。

它有四十多个插件、自定义的 dashboard、telescope 的十种 picker、看起来像航空控制台的 lualine，以及每次启动都要加载 200ms 的 treesitter。它很酷，但每次升级 Neovim 都会有几个插件坏掉，而我甚至说不清它们各自负责什么。

现在这份配置只有六个插件，启动时间回到了 60ms 以内。

## 为什么不用发行版

LazyVim、NvChad 和 AstroNvim 都做得很好。如果你刚接触 Neovim，它们能帮你很快进入工作状态。但对我来说，最大的收获往往来自决定「什么不该装」。发行版的默认行为是一个很好的起点，却不是必须长期保留的房子。

我保留了 `lazy.nvim` 作为插件管理器。它足够稳定，也允许我一眼看到每个插件的加载条件。

```lua
-- ~/.config/nvim/lua/plugins.lua
require("lazy").setup({
  { "neovim/nvim-lspconfig" },
  { "nvim-treesitter/nvim-treesitter", build = ":TSUpdate" },
  { "stevearc/conform.nvim" },
  { "saghen/blink.cmp", version = "1.*" },
  { "ibhagwan/fzf-lua" },
  { "folke/which-key.nvim" },
})
```

> 如果你使用的是较新的 Neovim，内置的 `vim.pack` 已经可以满足大部分需求。不要因为一个包管理器很流行，就把它当成必选项。

## 先把编辑器本身调顺

Neovim 的默认配置并不差。先处理真正影响日常操作的东西：搜索、缩进、剪贴板、撤销历史。

```lua
-- ~/.config/nvim/init.lua
vim.g.mapleader = " "
vim.opt.number = true
vim.opt.relativenumber = true
vim.opt.expandtab = true
vim.opt.shiftwidth = 2
vim.opt.tabstop = 2
vim.opt.smartindent = true
vim.opt.ignorecase = true
vim.opt.smartcase = true
vim.opt.undofile = true
vim.opt.clipboard = "unnamedplus"
vim.opt.scrolloff = 6
vim.opt.signcolumn = "yes"

vim.keymap.set("n", "<leader>w", ":write<CR>", { desc = "Save file" })
vim.keymap.set("n", "<leader>q", ":quit<CR>", { desc = "Quit" })
vim.keymap.set("n", "<leader>h", ":nohlsearch<CR>", { desc = "Clear search" })
vim.keymap.set("n", "<leader>e", ":Explore<CR>", { desc = "Open netrw" })
```

`scrolloff = 6` 是我不能放弃的一项。它让光标永远离屏幕边缘有一点距离，读代码时眼睛不需要贴着底部分辨下一个函数。

## LSP：用原生能力

过去配置 LSP 需要 `nvim-lspconfig` 配合 `mason`，再写一大段 setup。现在常见语言可以直接使用 Neovim 的原生客户端：

```lua
vim.lsp.config("gopls", {
  settings = {
    gopls = {
      analyses = { unusedparams = true },
      staticcheck = true,
    },
  },
})

vim.lsp.enable({ "gopls", "rust_analyzer", "ts_ls", "lua_ls" })
```

我只需要语言服务器已经在 PATH 里。Go 和 Rust 的工具链通过系统包管理器安装；Node 和 Lua 的服务器则按项目或全局安装。

补全、诊断和文档浮窗的能力，最终映射成几个同时按得顺手的快捷键：

```lua
vim.api.nvim_create_autocmd("LspAttach", {
  callback = function(event)
    local map = function(mode, lhs, rhs, desc)
      vim.keymap.set(mode, lhs, rhs, { buffer = event.buf, desc = desc })
    end

    map("n", "gd", vim.lsp.buf.definition, "Definition")
    map("n", "gr", vim.lsp.buf.references, "References")
    map("n", "K", vim.lsp.buf.hover, "Hover")
    map("n", "<leader>rn", vim.lsp.buf.rename, "Rename")
    map("n", "<leader>ca", vim.lsp.buf.code_action, "Code action")
    map("n", "[d", vim.diagnostic.goto_prev, "Previous diagnostic")
    map("n", "]d", vim.diagnostic.goto_next, "Next diagnostic")
  end,
})
```

`K` 用来查看文档，`gd` 跳转定义。不要为了模仿 VS Code 把每个 LSP 方法都绑一遍。记住四个，剩下交给命令面板。

## 保存时格式化

格式化交给 `conform.nvim`，而不是让每个语言服务器自己做。这样可以把格式化和补全解耦，也更容易为不同项目指定不同的格式化器。

```lua
require("conform").setup({
  formatters_by_ft = {
    go = { "gofmt" },
    rust = { "rustfmt" },
    javascript = { "prettier" },
    typescript = { "prettier" },
    lua = { "stylua" },
  },
  format_on_save = {
    timeout_ms = 500,
    lsp_format = "fallback",
  },
})
```

`lsp_format = "fallback"` 很关键：如果项目没有配置格式化器，至少还能使用语言服务器自带的能力，而不是悄悄什么也不做。

## 搜索与文件跳转

`fzf-lua` 只做两件事：找文件和搜文本。我的用法也很朴素：

```lua
vim.keymap.set("n", "<leader>ff", "<cmd>FzfLua files<CR>", { desc = "Find files" })
vim.keymap.set("n", "<leader>fg", "<cmd>FzfLua live_grep<CR>", { desc = "Live grep" })
vim.keymap.set("n", "<leader>fb", "<cmd>FzfLua buffers<CR>", { desc = "Buffers" })
```

搜索工具使用 `ripgrep`。如果项目很大，可以直接从 `.gitignore` 中排除依赖目录，没必要让 `node_modules` 参与索引。

## 看起来舒服，但不能变慢

界面我只保留三样东西：行号、诊断符号和轻量的状态栏。

- 关闭不必要的插件状态；
- 不把文件树常驻在侧边栏，避免压缩编辑区；
- 需要看目录时用 `netrw` 或 `fzf-lua`；
- 终端里运行 `git`，编辑器只负责编辑；
- 状态栏只显示模式、Git 分支、文件类型和光标位置。

这份配置的启动时间可以用一条命令确认：

```bash
nvim --startuptime /tmp/nvim-startup.log +q
sort -k2 -nr /tmp/nvim-startup.log | head -n 15
```

每次觉得编辑器变慢，先看数字，再决定删哪个插件。直觉很擅长把问题归咎于最近安装的东西。

## 编辑器的边界

最后一条经验：编辑器不是操作系统。

Git、测试、构建、容器和数据库都应该有独立、可复现的工作流。Neovim 负责快速移动、理解代码和做出修改，剩下的交给终端里那些更擅长它们的工具。

一份好的配置不是插件列表，而是你对自己工作方式的描述。它应该足够小，小到半年后还能读懂；也足够顺手，顺手到你不再意识到它的存在。
