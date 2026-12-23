# 刘志涛 / Zhitao Liu · 个人学术网站

中英双语学术主页。内容与样式分开维护，无第三方运行依赖；构建只需要 Node.js 24。生成的网页可直接打开，也可部署到 GitHub Pages。

预定发布地址：<https://zhitao-research.github.io/>（英文）、<https://zhitao-research.github.io/zh/>（中文）。地址是否已上线，以 GitHub Actions 的部署结果为准。

## 日常更新

| 更新内容 | 修改文件 |
|---|---|
| 姓名、简介、单位、邮箱、经历、资助与荣誉 | `content/profile.json` |
| 添加论文或修改论文信息 | `content/publications.json` |
| 期刊 IF、JCR 分区、Nature Portfolio 归属及中文数据库收录 | `content/journals.json` |
| 配色、字号与排版 | `assets/style.css` |
| 代表作科研图 | `assets/figures/` 下的 PNG 或 JPG 原图和 WebP 展示图 |
| 图片放大、论文筛选和列表收起 | `assets/site.js` |
| 栏目结构、界面翻译和页面生成方式 | `scripts/build.mjs` |

中文和英文文本分别放在 `zh` 与 `en` 字段。请同步更新两种语言；论文原始标题不翻译。每次内容变化后，更新 `profile.json` 中的 `updated` 日期。

在 GitHub 上打开相应 JSON 文件，点击编辑并提交至 `main` 分支。启用 GitHub Pages 的 GitHub Actions 发布方式后，提交会自动生成、检查并发布新版本；不需要手动修改 `dist` 中的 HTML。

论文条目格式：

```json
{
  "id": "p26",
  "title": "论文原始标题",
  "authors": "作者列表，通讯作者保留 *",
  "year": 2026,
  "journal": "期刊名称",
  "doi": "10.xxxx/真实DOI",
  "citation": "完整书目信息，包括卷期页码或文章编号。",
  "role": "lead",
  "authorship": "first",
  "featured": false,
  "topics": ["settlements"]
}
```

`id` 必须唯一且已有条目不要改动；`role` 仅使用 `lead`（第一或通讯作者）或 `collaborator`（合作作者）。`featured: true` 的论文会展示在首页，当前保留六篇，展示顺序由 `profile.json` 的 `featuredPapers`（论文ID数组）指定。JSON 最后一项后不要加逗号。示例 DOI 是格式说明，不能原样用于真实条目。

对 `lead` 论文，按署名填写 `authorship`，第一作者用 `first`，共同第一作者用 `cofirst`（姓名后保留 `#`），通讯作者用 `corresponding`（姓名后保留 `*`）。合作论文省略该字段。

首页代表作按展示语言填写主题 `highlight` 和图号与说明 `figure`。`figure.file` 填论文 ID 加 `.png` 或 `.jpg`，供放大和原尺寸查看。`figure.preview` 填同 ID 的 `.webp`，仅供首页卡片使用。展示图使用 37∶20 白色画幅，保留完整图件，按原比例居中，最窄白边约为画幅高度的 5%。建议控制在 500 KB 以内。

每个展示图还需提供两档等比例缩略图。例如 `p02.webp` 对应 `p02-740.webp`（740 × 400）和 `p02-1110.webp`（1110 × 600）。两档都从同一份带白边的原始图件导出。首页按卡片宽度和屏幕像素密度选择一档，首图直接加载，后续图片在距离视口 300 像素以内加载。禁用脚本时保留原生图片和放大链接。

更换原图时同步替换展示图及两档缩略图，核对图号和说明后重新构建。若暂时没有新版展示图，删除这篇论文的 `figure.preview` 字段，首页会直接使用原图。修改卡片列数、间距或断点时，同步核对 `scripts/build.mjs` 的 `figureSizes`。

同一研究如有不同语种的论文，在默认条目上用 `editions` 指向对应的论文 ID。例如 `p01` 的 `"editions": { "zh": "p10" }` 让中文首页和研究方向页优先展示中文论文及其图片和期刊信息。另一个版本在研究方向页的折叠列表中保留，学术论文页保留两条书目。

| 图片 | 预览选图 |
|---|---|
| `p02.jpg` | 生物多样性，图 3 |
| `p27.png` | 全球城乡聚落面积，图 5 |
| `p03.png` | 全球聚落数据集，图 7 |
| `p10.png` | 中文版级联耦合，图 1 |
| `p01.jpg` | 英文版级联耦合，图 4 |
| `p04.jpg` | 地球活力，图 2 |
| `p05.png` | 城市演化韧性，图 1 |

`topics` 只填一个主要研究方向：`settlements`（城乡聚落演变与土地利用）、`ecology`（城乡发展的资源环境效应）、`sustainability`（城乡协调、韧性与可持续性）。每个方向的两篇常显论文仍在 `profile.json` 的 `topics[].papers` 中指定，其余同方向论文自动放入默认收起的列表。每篇论文在研究方向页只出现一次。首页研究关注与研究方向页共用名称和简介；科研资助位于关于我页的部分荣誉之前。

`journals.json` 按期刊名称集中维护指标，同一期刊的全部论文同步使用该记录。IF 和 JCR 的 `year` 为指标年份，不是报告发布年份；JCR 同时存储学科和来源，页面仅展示最近指标年份的最高分区（如 Q2 优于 Q3），保留全部学科记录供维护核对。中文收录区分 CSSCI 来源/扩展版、CSCD 核心/扩展库；未明确目录年份时 `edition` 保留 `null`，页面不添加后缀，但保留来源链接，不能自行补年。Nature Portfolio 仅用于该出版品牌旗下期刊，不泛指 Springer Nature 的所有期刊。

2026-09-28核对：英文指标以2025年为主，Science of the Total Environment 使用明确标年的2024年历史值。部分 JCR/IF 来自公开二手目录，未经订阅数据库逐项复核；网页可点击每个指标查看来源。中文 CSCD 使用2025–2026目录；地理学报、城市问题的 CSSCI 官方网页没有确认当前目录版次，页面不标该版次。

## 本地检查与预览

在本目录运行：

```powershell
node scripts/build.mjs
node scripts/check.mjs
node scripts/serve.mjs
```

最后一条命令输出一个本地地址；浏览器打开该地址即可预览，中文页面在 `/zh/`。服务器默认使用临时空闲端口，也可运行 `node scripts/serve.mjs 8481` 指定本项目常用端口；按 Ctrl+C 停止。网页导航、语言切换、论文链接和折叠列表不依赖 JavaScript。

## 版本存档与论文排序

- 当前发布无照片版本，关于我页面保留联系卡，不发布照片图片或交互脚本。
- 含照片版本对应提交 `ba94f7c`，本地标签为 `archive/with-photos-2026-09-28`，完整 ZIP 存档保存在 `.local/archives/with-photos-ba94f7c.zip`（不随网站发布）。
- 研究方向保留两篇常显论文并显示作者角色；其余列表按第一/通讯作者优先、同角色按年份倒序排列。
- 关于我页面已移除公开简历下载入口；生成的公开版 Markdown 简历仍保留在 `dist/files/`。

检查覆盖论文必需字段、DOI 重复、页面内部链接、语言路径、公开内容边界和两种语言的论文完整性。此检查不等于外部 DOI 已逐一核验，也不等于视觉检查。

## 首次发布到 GitHub Pages

1. 使用 `zhitao-research` 账号创建公开仓库 `zhitao-research.github.io`。
2. 把本项目源码提交至该仓库的 `main` 分支。
3. 在仓库 `Settings → Pages → Build and deployment` 中选择 `GitHub Actions`。
4. 打开 `Actions → Build and publish website`，必要时点击 `Run workflow`。
5. 等待 `build` 和 `deploy` 成功，再访问网站地址。

工作流仅发布 `dist/`，不会把项目根目录、维护记录和构建脚本作为网站文件提供。但公开仓库中的已提交文件仍可被任何人查看，因此原始私人简历、账号凭证和未公开材料不应进入仓库。

GitHub 官方流程：[Using custom workflows with GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。工作流使用最小发布权限，没有第三方平台账户或数据库。

## 长期维护与回退

- 每次更新形成一个 Git 提交，并写清变化，例如 `Add 2027 settlement paper`。
- 发布失败时查看 Actions 的失败步骤；修正后重新提交即可。
- 内容有误时恢复相应 JSON 的上一个版本再提交，网站会自动重新生成。
- 更换域名时，同时更新 `scripts/build.mjs` 的 `base`，并在 GitHub Pages 配置新域名。
- 静态网站不需要常驻服务器维护。新增论文、职务变更及数据发布时更新内容；不自动从学术平台抓取或编造更新。

当前版依据作者提供的2026年9月10日简历制作，网站保留首页、研究方向、学术论文、关于我四个栏目。基金矛盾和书目统计口径见本地 `CONTENT_REVIEW.md`。公开页面未展示手机号、私人邮箱。依作者要求展示国家自然科学基金青年项目（C），执行期2027—2029年，注明2027年启动；尚未确认的具体项目名称、编号和主持身份暂不公开。公开版 Markdown 简历由同一份内容自动生成。

论文页统计由书目和期刊记录自动计算。第一（含共一）／通讯作者按 `role: lead` 计数，Q1与中文核心仅统计这部分论文；JCR采用各期刊最近已记录年份的最高学科分区，中文核心单独采用注明版次和来源的北大中文核心记录，不以CSSCI或CSCD替代。中英文版本与在线发表论文按页面书目口径计入。
