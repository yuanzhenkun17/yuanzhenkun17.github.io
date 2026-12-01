import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';

const read = (path) => readFile(path, 'utf8');
const home = await read('dist/index.html');

test('首页只有介绍、头像和四个独立页面入口', () => {
  assert.match(home, /class="home-hero"/);
  assert.doesNotMatch(home, /class="site-footer"|近期文章|BEIJING|PERSONAL SPACE/);
  for (const [href, label] of [['/projects/', '项目'], ['/articles/', '文章'], ['/about/', '关于我'], ['/tools/', '小工具']]) {
    assert.match(home, new RegExp(`class="home-link[^" ]*(?: [^"]*)?" href="${href}"[^>]*>${label}`));
  }
});

test('关于我通过列表进入两篇独立相册文章', async () => {
  const about = await read('dist/about/index.html');
  assert.equal((about.match(/class="photo-frame"/g) ?? []).length, 0);
  for (const [slug, title, count, folder] of [
    ['life', '生活中的我', 4, 'about'],
    ['photography', '摄影照片', 5, 'photography'],
  ]) {
    assert.ok(about.includes(`href="/about/${slug}/"`));
    const article = await read(`dist/about/${slug}/index.html`);
    assert.ok(article.includes(`<h1>${title}</h1>`));
    assert.ok(article.includes('href="/about/"'));
    assert.equal((article.match(/class="photo-frame"/g) ?? []).length, count);
    for (let i = 1; i <= count; i++) {
      assert.ok(article.includes(`/images/${folder}/photo-${i}.jpg`));
      await access(`dist/images/${folder}/photo-${i}.jpg`);
    }
    assert.ok(!(await read('dist/articles/index.html')).includes(`/about/${slug}/`));
  }
  await access('dist/images/avatar.png');
});

test('旅行音乐和录音只在关于我中列出，原网址仍可访问', async () => {
  const about = await read('dist/about/index.html');
  const articles = await read('dist/articles/index.html');
  for (const slug of ['云南旅行', '喜欢的音乐', '录音']) {
    const href = `/articles/${slug}/`;
    assert.ok(about.includes(`href="${href}"`), `${slug} 在关于我列表中`);
    assert.ok(!articles.includes(`href="${href}"`), `${slug} 不在文章列表中`);
    const detail = await read(`dist/articles/${slug}/index.html`);
    assert.match(detail, /class="back-link" href="\/about\/">← 返回关于我/);
  }
  assert.ok(articles.includes('href="/articles/送外卖/"'));
});

test('文章列表展示新游戏随笔与送外卖，不混入个人记录', async () => {
  const list = await read('dist/articles/index.html');
  assert.ok(list.includes('关于《英雄联盟》游戏环境与内容的一些思考'));
  assert.ok(list.includes('href="/articles/英雄联盟游戏环境与内容/"'));
  assert.ok(list.includes('href="/articles/送外卖/"'));
  const detail = await read('dist/articles/英雄联盟游戏环境与内容/index.html');
  assert.ok(detail.includes('我的游戏经历'));
  assert.ok(detail.includes('对游戏内容的看法'));
  assert.ok(detail.includes('2026年11月29日'));
});

test('项目首页只有三个图标入口，分类页展示对应文章', async () => {
  const index = await read('dist/projects/index.html');
  assert.equal((index.match(/class="project-entry"/g) ?? []).length, 3);
  assert.ok(!index.includes('class="article-card"'));
  for (const slug of ['personal', 'unisound', 'openbayes']) {
    assert.ok(index.includes(`href="/projects/${slug}/"`));
    await access(`dist/projects/${slug}/index.html`);
  }
  const personal = await read('dist/projects/personal/index.html');
  assert.ok(personal.includes('Night Council'));
  assert.ok(!personal.includes('CHIP 智能病历质控'));
  const unisound = await read('dist/projects/unisound/index.html');
  assert.ok(unisound.includes('CHIP 智能病历质控'));
  assert.ok(!unisound.includes('Night Council'));
  assert.ok((await read('dist/projects/openbayes/index.html')).includes('暂无项目'));
});

test('所有原Markdown路径与正文媒体结构保留', async () => {
  for (const directory of ['articles', 'projects']) {
    for (const file of await readdir(`src/pages/${directory}`)) {
      if (!file.endsWith('.md')) continue;
      const html = await read(join('dist', directory, file.slice(0, -3), 'index.html'));
      assert.match(html, /class="prose"/);
      const source = await read(`src/pages/${directory}/${file}`);
      for (const tag of ['audio', 'video', 'details', 'table']) {
        const count = (source.match(new RegExp(`<${tag}[ >]`, 'g')) ?? []).length;
        assert.ok((html.match(new RegExp(`<${tag}[ >]`, 'g')) ?? []).length >= count, `${file}: ${tag}`);
      }
    }
  }
});

test('小工具列表与随机选择表单可访问', async () => {
  assert.ok(home.includes('href="/tools/"'));
  const list = await read('dist/tools/index.html');
  assert.ok(list.includes('href="/tools/random/"'));
  const tool = await read('dist/tools/random/index.html');
  assert.ok(tool.includes('data-random-tool'));
  assert.ok(tool.includes('name="start"'));
  assert.ok(tool.includes('name="options"'));
  assert.ok(tool.includes('aria-live="polite"'));
});

test('小彩蛋按顺序展示三图一文线索', async () => {
  assert.ok((await read('dist/tools/index.html')).includes('href="/tools/easter-egg/"'));
  const html = await read('dist/tools/easter-egg/index.html');
  assert.ok(html.includes('谜底4个数字（每个都是个位数），猜到之后vx发给坤，领取奖励'));
  assert.ok(html.includes('顺次[20][21][22][23]表情相同的地方，再少一点'));
  assert.equal((html.match(/class="egg-clue"/g) ?? []).length, 4);
  for (const n of [1, 2, 4]) assert.ok(html.includes(`clue-${n}.png`));
});

test('人体图谱入口、模型与许可可用且停用鼠标特效', async () => {
  assert.ok((await read('dist/tools/index.html')).includes('href="/tools/anatomy/"'));
  const html = await read('dist/tools/anatomy/index.html');
  assert.ok(html.includes('data-anatomy'));
  assert.ok(html.includes('data-group="DeepMuscles"'));
  assert.ok(html.includes('LICENSE_AND_ATTRIBUTION.txt'));
  assert.ok(!html.includes('src="/scripts/space.js"'));
  await access('dist/models/anatomy/anatomy.glb');
  await access('dist/models/anatomy/LICENSE_AND_ATTRIBUTION.txt');
});

test('公共布局提供渐进增强导航与独立互动层', async () => {
  assert.match(home, /class="skip-link"/);
  assert.match(home, /scripts\/space.js/);
  assert.match(home, /data-space-canvas/);
  assert.match(await read('dist/404.html'), /这一页还不存在。可能被kun吃掉了/);
});
