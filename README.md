# 星原工坊 · 蓝色星原家园计算器

[打开计算器](https://lanasildark.github.io/promilia-home/) · [工种图鉴](https://lanasildark.github.io/promilia-home/#lookup) · [计算依据](https://lanasildark.github.io/promilia-home/#method)

选择家园设施和产物，录入两只奇波的工种评分、适用天赋与等级，即可比较长期预期产出，查看各自反超对方所需的最低分。设施设置中可勾选已建野外设施和生效的家园心得。

- 25 个设施选项、36 处野外设施、215 条奇波记录和 100 档评分。
- 每只奇波最多选择一项适用天赋。部分采集规则仍缺少国服实测，页面会列出不同假设下的结果。
- 计算在浏览器本地运行，无需登录。更换浏览器或域名后需重新填写配置。

## 离线使用

下载仓库的 ZIP 并解压，保留文件夹结构，使用浏览器打开 `docs/index.html` 即可。页面不依赖在线字体、外部脚本或服务端接口。

## 开发与验证

使用 Node.js 运行 `node verify.cjs`，无需安装第三方依赖。GitHub Pages 的发布源为 `main` 分支的 `/docs` 目录。

## 数据和限制

非官方玩家工具。数据依据国服公开配置 [3217420](https://github.com/Promilia-Repositories/APData/tree/26438bd0bb418dc3031add905218ba7234ae7520/table) 和 [3292500](https://github.com/X-Zero-L/AzurPromiliaData/tree/9af959edb37ddbd432402ade149afcbf05c15963/CN/tables)，另参考[公开客户端实现](https://github.com/P0pola/Azur-Promilia-SourceCode/tree/cfa5582a265dff41a2858598f8cde47371297d15)。服务器结算可能随版本更新，估算不保证实际收益。
