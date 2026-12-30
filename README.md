# 英语下一章

在历史故事里练习英语的轻量网页应用。包含8篇带中文辅助的原创短文、分句朗读、阅读小测、词汇复习、英文输出、兴趣反馈和学习报告。可用手机或电脑浏览器访问，无需注册或模型 API 密钥。

## 使用与更新

仓库根目录可直接作为静态网站发布；`index.html` 使用相对资源路径，支持 GitHub Pages 的仓库子路径。下载后也可直接打开 `index.html`；朗读、剪贴板和存储能力以当前浏览器支持情况为准。

GitHub Pages 使用 **Deploy from a branch → main → / (root)**。根目录的 `.nojekyll` 让页面按静态文件提供，无需 npm 安装、打包服务或额外工作流。

修改文章时编辑 `content.json`，再用已安装的 Node.js 执行：

```text
node build.mjs
node build.mjs --check
```

构建脚本仅更新本项目根目录的 `content.js`，可以从其他目录调用，不依赖本机绝对路径。浏览器运行本身无需 Node.js。界面与样式分别在 `app.js`、`style.css`，页面入口是 `index.html`。

## 学习记录与隐私

- 学习进度、练习结果和英文草稿保存在当前浏览器的 `localStorage` 中。应用没有账号、学习数据后端或自动上传逻辑；网站托管方仍可能保留正常访问日志。
- 换浏览器、换设备、换域名或清理浏览器数据后，原记录不会自动出现。迁移前请在「学习轨迹」导出 JSON 备份，在新设备或新网站导入。
- 导入会替换当前浏览器中的记录，请先备份。备份含个人学习内容，请保存在自己设备上，勿提交到公开仓库。
- 「生成给教练的学习报告」只生成文字。检查报告后，自行复制到所用的对话或服务；网站不会自动联系教练、发送报告或同步聊天。
- 站内朗读依赖浏览器和设备的英文语音。部分语音可能由设备服务提供商在线处理，是否联网取决于所选语音；它不是人工录音，也不提供发音评分。若不可用，可阅读文字或打开材料库原站音频。
- 外部资源由对应网站提供，视频、音频、登录要求和可用性可能随地区、网络与平台规则变化。

## 内容与来源

「逻辑选句课」提供四句本站原创练习，按陈述、量词、条件句、反例的顺序学习。每句配有朗读、释义、拼写和理解题。原创课程维护在 `content.json` 的 `logicCourse.originalLessons` 中。

「我的书中选句」记录学习者指定的欧文 M. 柯匹《逻辑学导论》第 15 版英文原版。可在浏览器中录入选句、页码或章节、中文释义和难度。个人选句及其进度随本机学习备份导出和导入，请将备份留在个人设备上。

短文为面向学习者重新编写的练习材料，不是史料逐字译文或考试真题。每篇正文下方有对应的史实来源链接；来源由 `content.json` 的 `sourceTitle`、`sourceUrl` 保存。外部文章、图片、音视频等权利归原作者或机构。

部分学习入口：

- [The Metropolitan Museum of Art：艺术与历史专题](https://www.metmuseum.org/essays/timeline-of-art-history)
- [Smarthistory：唐代墓俑视频与英文稿](https://smarthistory.org/tomb-figurines-tang-dynasty/)
- [Fondation Napoléon：Young Historians](https://www.napoleon.org/en/young-historians/up-to-10/)
- [World History Encyclopedia：Holy Roman Empire](https://www.worldhistory.org/Holy_Roman_Empire/)
- [British Council：A1 听力](https://learnenglish.britishcouncil.org/free-resources/listening/a1)
- [Java 官方教程](https://dev.java/learn/)

## 项目文件

发布应用：`index.html`、`style.css`、`app.js`、`content.js`、`.nojekyll`。

维护内容：`content.json`、`build.mjs`、`README.md`、`.gitignore`。

项目不包含个人学习备份、聊天记录、托管账号配置或旧项目 Git 历史。
