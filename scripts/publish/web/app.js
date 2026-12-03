const form = document.querySelector('#publish-form');
const fileInput = document.querySelector('#article-file');
const dropArea = document.querySelector('#drop-area');
const uploadStatus = document.querySelector('#upload-status');
const preview = document.querySelector('#article');
const tagsInput = document.querySelector('#article-tags');
const publishButton = document.querySelector('#publish-button');
const jobPanel = document.querySelector('#job');
const jobStatus = document.querySelector('#job-status');
const jobCommit = document.querySelector('#job-commit');
const jobLink = document.querySelector('#job-link');
const jobDetails = document.querySelector('#job-details');
const jobLog = document.querySelector('#job-log');

let selected = null;
let latestSelection = 0;
let statusRevision = 0;
let job = null;
let sending = false;

async function request(path, data) {
  const response = await fetch(path, data && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function updateButton() {
  const alreadyPushed = selected?.article.slug === job?.slug && Boolean(job?.commit);
  publishButton.disabled = !selected || selected.article.draft || sending || Boolean(job?.running) || alreadyPushed;
}

function showUploadStatus(message = '') {
  uploadStatus.textContent = message;
  uploadStatus.hidden = !message;
}

async function selectFile(files) {
  const selection = ++latestSelection;
  selected = null;
  preview.hidden = true;
  updateButton();
  showUploadStatus();
  if (files.length !== 1) {
    showUploadStatus('一次请选择一篇 Markdown。');
    return;
  }

  const file = files[0];
  try {
    if (file.size > 4 * 1024 * 1024) throw new Error('上传文件太大。');
    const input = { filename: file.name, markdown: await file.text() };
    const article = await request('/api/inspect', input);
    if (selection !== latestSelection) return;
    selected = { input, article };
    document.querySelector('#article-title').textContent = article.title;
    document.querySelector('#article-name').textContent = file.name;
    document.querySelector('#article-date').textContent = article.pubDate;
    document.querySelector('#article-path').textContent = new URL(article.articleUrl).pathname;
    tagsInput.value = article.tags.join('\n');
    preview.hidden = false;
    if (article.draft) showUploadStatus('这篇文章是草稿。请修改文件后重新选择。');
    updateButton();
  } catch (error) {
    if (selection === latestSelection) showUploadStatus(error.message);
  }
}

function showJob(next) {
  job = next;
  jobPanel.hidden = !job;
  updateButton();
  if (!job) return;

  jobStatus.textContent = job.message;
  jobPanel.classList.toggle('publisher__result--error', ['failed', 'deploy-failed'].includes(job.state));
  jobCommit.textContent = job.commit ? `提交 ${job.commit.slice(0, 12)}` : '';
  jobCommit.hidden = !job.commit;
  jobLink.hidden = !job.commit;
  jobLink.href = job.articleUrl;
  jobLink.textContent = job.state === 'published' ? '查看已上线文章' : '目标文章地址';
  jobDetails.hidden = !job.detail;
  jobLog.textContent = job.detail ?? '';
}

async function refreshJob() {
  if (sending) return;
  const revision = ++statusRevision;
  try {
    const nextJob = await request('/api/status');
    if (revision !== statusRevision) return;
    showJob(nextJob);
  } catch {
    if (revision !== statusRevision) return;
    jobPanel.hidden = false;
    jobStatus.textContent = '暂时无法读取推送状态。';
  }
  if (job?.running) setTimeout(refreshJob, 1_000);
}

fileInput.addEventListener('change', () => void selectFile(fileInput.files));
document.addEventListener('dragover', (event) => {
  if (event.dataTransfer?.types.includes('Files')) event.preventDefault();
});
document.addEventListener('drop', (event) => {
  if (event.dataTransfer?.types.includes('Files')) event.preventDefault();
});
dropArea.addEventListener('dragover', () => dropArea.classList.add('publisher__upload--active'));
dropArea.addEventListener('dragleave', (event) => {
  if (!dropArea.contains(event.relatedTarget)) dropArea.classList.remove('publisher__upload--active');
});
dropArea.addEventListener('drop', (event) => {
  dropArea.classList.remove('publisher__upload--active');
  const files = event.dataTransfer?.files;
  if (!files?.length) return;
  if (files.length === 1) fileInput.files = files;
  else fileInput.value = '';
  void selectFile(files);
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (publishButton.disabled) return;
  statusRevision += 1;
  sending = true;
  updateButton();
  showUploadStatus();
  try {
    const tags = tagsInput.value.split('\n');
    showJob(await request('/api/publish', { ...selected.input, tags }));
  } catch (error) {
    showUploadStatus(error.message);
  } finally {
    sending = false;
    updateButton();
    void refreshJob();
  }
});

void refreshJob();
