import { execFile } from 'node:child_process';
import { constants } from 'node:fs';
import { access, cp, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const npm = process.env.npm_execpath;
const remote = process.env.PUBLISH_REMOTE || 'origin';
const branch = process.env.PUBLISH_BRANCH || 'main';
const commandEnv = { ...process.env };
delete commandEnv.CLOUDFLARE_API_TOKEN;
const gitEnv = { ...commandEnv, GIT_TERMINAL_PROMPT: '0' };
for (const name of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR']) delete gitEnv[name];

async function run(command, args, cwd, message, env = commandEnv) {
  try {
    const { stdout } = await exec(command, args, { cwd, env, maxBuffer: 2 * 1024 * 1024, timeout: 5 * 60_000 });
    return stdout.trim();
  } catch (error) {
    const output = [error.stderr, error.stdout].filter(Boolean).join('\n');
    const detail = output.replace(/\x1b\[[0-9;]*m/g, '').replace(/https?:\/\/[^\s]+/g, '[网址]').trim().slice(-8_000);
    throw new Error(message, { cause: detail });
  }
}

const git = (cwd, args, message) => run('git', args, cwd, message, gitEnv);
const runNpm = (cwd, args, message) => npm
  ? run(process.execPath, [npm, ...args], cwd, message)
  : run('npm', args, cwd, message);

function remoteUrl(root, url) {
  return /^[^/\\]+:/.test(url) ? url : resolve(root, url);
}

async function copyDependencies(root, workingDir) {
  const modules = await realpath(join(root, 'node_modules'));
  for (const file of ['package.json', 'package-lock.json']) {
    const [local, remote] = await Promise.all([readFile(join(root, file)), readFile(join(workingDir, file))]);
    if (!local.equals(remote)) return false;
  }
  const { packages: expected } = JSON.parse(await readFile(join(root, 'package-lock.json'), 'utf8'));
  const { packages: installed } = JSON.parse(await readFile(join(modules, '.package-lock.json'), 'utf8'));
  if (Object.entries(installed).some(([path, entry]) => entry.version !== expected[path]?.version)) return false;
  await runNpm(root, ['ls', '--all', '--omit=optional'], '本地构建依赖有缺失。');

  const generated = new Set(['.astro', '.vite', '.vite-temp', '.cache']);
  await cp(modules, join(workingDir, 'node_modules'), {
    recursive: true,
    verbatimSymlinks: true,
    mode: constants.COPYFILE_FICLONE,
    filter: (source) => !generated.has(relative(modules, source)),
  });
  return true;
}

export async function pushArticle(root, { article, markdown }, update) {
  await git(root, ['check-ref-format', '--branch', branch], '生产分支名称无效。');
  const fetchUrl = await git(root, ['remote', 'get-url', '--', remote], '找不到 Git 远端。请先配置博客的 GitHub 仓库。');
  const pushUrl = await git(root, ['remote', 'get-url', '--push', '--', remote], '无法读取 Git 远端的推送地址。');
  const workingDir = await mkdtemp(join(tmpdir(), 'realimote-publish-'));

  try {
    await git(root, ['clone', '--depth', '1', '--single-branch', '--branch', branch, '--', remoteUrl(root, fetchUrl), workingDir],
      '无法检出生产分支。请检查 Git 权限及远端分支。');

    const path = `src/content/posts/${article.slug}.md`;
    try {
      await writeFile(join(workingDir, path), markdown, { flag: 'wx' });
    } catch (error) {
      if (error.code === 'EEXIST') throw new Error('已有同名文章。请改用新的文件名。');
      throw error;
    }

    update('installing', '正在准备构建环境。');
    if (!await copyDependencies(root, workingDir).catch(() => false)) {
      await runNpm(workingDir, ['ci', '--prefer-offline', '--no-audit', '--no-fund'], '安装构建依赖失败。');
    }
    update('fonts', '正在生成字体子集。');
    await runNpm(workingDir, ['run', 'fonts'], '字体生成失败。请检查完整字体文件及其路径。');
    update('checking', '正在检查文章和站点。');
    await runNpm(workingDir, ['run', 'check'], '站点检查失败。');
    update('building', '正在构建站点。');
    await runNpm(workingDir, ['run', 'build'], '站点构建失败。');
    await access(join(workingDir, 'dist', 'blog', article.slug, 'index.html')).catch(() => {
      throw new Error('构建产物中找不到这篇文章。请检查草稿状态和文章地址。');
    });

    update('pushing', '正在提交并推送文章。');
    await git(workingDir, ['add', '--', path, 'public/fonts/wenkai.woff2', 'public/fonts/jetbrains-maple-mono.woff2'], '加入 Git 提交失败。');
    const author = await Promise.all(['user.name', 'user.email'].map(async (key) => {
      const value = await git(root, ['config', '--get', key], '读取 Git 作者信息失败。').catch(() => '');
      return value ? ['-c', `${key}=${value}`] : [];
    }));
    await git(workingDir, [...author.flat(), 'commit', '-m', `post: ${article.slug}`], '提交失败。请检查 Git 作者信息。');
    const commit = await git(workingDir, ['rev-parse', 'HEAD'], '无法获取文章提交编号。');
    await git(workingDir, ['push', '--', remoteUrl(root, pushUrl), `HEAD:refs/heads/${branch}`],
      '推送失败。请检查写入权限和生产分支是否已更新，然后重试。');
    return commit;
  } finally {
    await rm(workingDir, { recursive: true, force: true }).catch((error) => console.warn(error.message));
  }
}
