import { setTimeout as wait } from 'node:timers/promises';

const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_PAGES_PROJECT, CLOUDFLARE_API_TOKEN } = process.env;

export async function observeDeployment(commit, update) {
  const settings = [CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_PAGES_PROJECT, CLOUDFLARE_API_TOKEN];
  if (settings.every((value) => !value)) {
    update('pushed', '已推送。可在 Cloudflare Pages 查看部署进度。');
    return;
  }
  if (settings.some((value) => !value)) {
    update('pushed', '已推送。请补齐 Cloudflare 配置后查看部署状态。');
    return;
  }

  const account = encodeURIComponent(CLOUDFLARE_ACCOUNT_ID);
  const project = encodeURIComponent(CLOUDFLARE_PAGES_PROJECT);
  const url = `https://api.cloudflare.com/client/v4/accounts/${account}/pages/projects/${project}/deployments?env=production`;
  const deadline = Date.now() + 5 * 60_000;
  update('deploying', '已推送，正在等待 Cloudflare Pages 部署。');

  try {
    while (Date.now() < deadline) {
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${CLOUDFLARE_API_TOKEN}` },
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const { result } = await response.json();
      const deployment = result.find(({ deployment_trigger }) => deployment_trigger?.metadata?.commit_hash === commit);
      const stage = deployment?.latest_stage;

      if (stage?.name === 'deploy' && stage.status === 'success') {
        update('published', '文章已上线。');
        return;
      }
      if (deployment?.is_skipped || ['failure', 'canceled'].includes(stage?.status)) {
        update('deploy-failed', '文章已提交。请在 Cloudflare Pages 查看部署结果并重试。');
        return;
      }
      await wait(5_000);
    }
    update('pushed', '已推送。部署仍在等待确认，请查看 Cloudflare Pages。');
  } catch {
    update('pushed', '已推送。暂时无法读取部署状态，请查看 Cloudflare Pages。');
  }
}
