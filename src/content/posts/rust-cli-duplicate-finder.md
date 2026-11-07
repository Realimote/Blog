---
title: '用 Rust 写一个真正会用到的 CLI：重复文件检查器'
description: '从 clap 参数解析、SHA-256 指纹到按大小分组，完整实现一个小而实用的命令行工具。'
pubDate: 2026-10-12
category: 开发
tags:
  - Rust
  - CLI
  - Cargo
  - 工具
issue: '005'
reading: 10
draft: false
---

我写命令行工具的原则很简单：**它必须解决我今天真的遇到的问题。**

这个月的问题来自一块快满的移动硬盘。里面有大量重复的照片、安装包和下载文件，`du` 能告诉我目录很大，却不能告诉我哪些文件是在互相复制。于是我写了一个很小的工具：`ddup`。

它只做一件事：扫描目录，找出内容完全相同的文件。

## 先定义边界

在写代码之前，先决定不做什么：

- 不扫描网络文件系统；
- 不跟随符号链接；
- 不自动删除任何东西；
- 不追求图形化；
- 不做跨机器的近似匹配。

只比较文件内容，优先使用文件大小过滤，再对大小相同的文件计算 SHA-256。这个算法足够快，也足够简单。

## 依赖与骨架

```bash
cargo new ddup
cd ddup

cargo add anyhow clap --features clap/derive
cargo add sha2 walkdir
cargo add --dev tempfile
```

`Cargo.toml` 里可以顺手打开 release 优化：

```toml
[package]
name = "ddup"
version = "0.1.0"
edition = "2024"

[dependencies]
anyhow = "1"
clap = { version = "4", features = ["derive"] }
sha2 = "0.10"
walkdir = "2"

[profile.release]
lto = "thin"
codegen-units = 1
strip = true
```

`anyhow` 用来给错误加上下文，`clap` 的 derive 模式省去手写参数解析，`walkdir` 负责递归遍历。

## 收集候选文件

先用 `clap` 定义命令行接口：

```rust
use clap::Parser;
use std::path::PathBuf;

#[derive(Parser, Debug)]
#[command(version, about = "Find duplicate files by content")]
struct Cli {
    /// Directory to scan
    #[arg(default_value = ".")]
    root: PathBuf,

    /// Ignore files smaller than this many bytes
    #[arg(long, default_value_t = 1024)]
    min_size: u64,
}
```

接着只保留「大小相同且出现过两次以上」的文件组。大小不同的文件不可能内容相同，这一步能避免大量无意义的哈希计算。

```rust
use anyhow::{Context, Result};
use std::collections::BTreeMap;
use std::path::PathBuf;
use walkdir::WalkDir;

fn collect_by_size(root: &PathBuf, min_size: u64) -> Result<BTreeMap<u64, Vec<PathBuf>>> {
    let mut by_size = BTreeMap::new();

    for entry in WalkDir::new(root).follow_links(false) {
        let entry = entry.context("failed to read directory entry")?;
        if !entry.file_type().is_file() {
            continue;
        }

        let metadata = entry.metadata().context("failed to stat file")?;
        if metadata.len() < min_size {
            continue;
        }

        by_size
            .entry(metadata.len())
            .or_insert_with(Vec::new)
            .push(entry.into_path());
    }

    Ok(by_size)
}
```

## 计算内容指纹

真正的比较发生在同一大小组内。对每个文件读一遍完整内容，算 SHA-256。这里用固定大小的缓冲区，避免一次性把大文件读进内存。

```rust
use sha2::{Digest, Sha256};
use std::fs::File;
use std::io::{BufReader, Read};

fn digest(path: &std::path::Path) -> Result<[u8; 32]> {
    let file = File::open(path)
        .with_context(|| format!("failed to open {}", path.display()))?;
    let mut reader = BufReader::new(file);
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 64 * 1024];

    loop {
        let n = reader.read(&mut buf)?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }

    Ok(hasher.finalize().into())
}
```

把哈希结果按 `[u8; 32]` 存进 `BTreeMap`。同一个哈希下超过一个文件，就是重复文件。这里使用确定性排序，是为了让输出在不同机器、不同文件系统下都保持可读。

```rust
fn find_duplicates(by_size: BTreeMap<u64, Vec<PathBuf>>) -> Result<Vec<Vec<PathBuf>>> {
    let mut groups = Vec::new();

    for (_, paths) in by_size {
        if paths.len() < 2 {
            continue;
        }

        let mut by_hash: BTreeMap<[u8; 32], Vec<PathBuf>> = BTreeMap::new();
        for path in paths {
            by_hash.entry(digest(&path)?).or_default().push(path);
        }

        for (_, files) in by_hash {
            if files.len() > 1 {
                groups.push(files);
            }
        }
    }

    Ok(groups)
}
```

## 把输出做得有一点用

一个 CLI 的可组合性，很大程度取决于输出。文件路径放在标准输出里，统计信息写在标准错误里，这样其他程序就可以直接消费结果。

```rust
fn main() -> Result<()> {
    let cli = Cli::parse();
    let by_size = collect_by_size(&cli.root, cli.min_size)?;
    let groups = find_duplicates(by_size)?;

    if groups.is_empty() {
        eprintln!("no duplicates found");
        return Ok(());
    }

    let mut wasted = 0u64;
    for (index, files) in groups.iter().enumerate() {
        println!("\n#{}", index + 1);
        for file in files {
            println!("  {}", file.display());
        }
        wasted += std::fs::metadata(&files[0])?.len() * (files.len() as u64 - 1);
    }

    eprintln!("\n{} groups, {:.1} MiB could be reclaimed",
        groups.len(), wasted as f64 / 1024.0 / 1024.0);
    Ok(())
}
```

注意最后一行写到 `stderr`，这样把标准输出重定向给其他程序时，不会把统计信息混进数据里。

## 测试、安装与约束

为哈希逻辑写一个临时目录测试，已经能覆盖 80% 的风险：

```rust
#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn finds_same_content() {
        let dir = tempfile::tempdir().unwrap();
        fs::write(dir.path().join("a.txt"), b"same").unwrap();
        fs::write(dir.path().join("b.txt"), b"same").unwrap();
        fs::write(dir.path().join("c.txt"), b"different").unwrap();

        let by_size = collect_by_size(&dir.path().to_path_buf(), 1).unwrap();
        let groups = find_duplicates(by_size).unwrap();
        assert_eq!(groups.len(), 1);
        assert_eq!(groups[0].len(), 2);
    }
}
```

安装到 `~/.cargo/bin`：

```bash
cargo install --path . --locked
ddup ~/Downloads
```

最后的约束依然重要：**不要自动删除**。删除是不可逆的，而 `ddup` 的职责只是提供事实。如果需要回收空间，可以先把输出交给 `fdupes`、脚本或人工确认。

一个小工具不需要改变世界。它只需要在某个下午，帮你省下二十分钟，以及一次误删的后悔。
