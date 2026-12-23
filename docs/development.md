# 开发与打包

## 目录

| 路径 | 内容 |
| --- | --- |
| `src/extension.js` | 扩展入口、命令、提示和跳转 |
| `src/format.js` | 格式化规则 |
| `src/scope.js` | 函数形参与局部变量 |
| `src/params.js` | 参数占位符和签名 |
| `data/` | 命令、参数、别名与图色菜单 |
| `snippets/`、`syntaxes/` | VS Code 原生片段及语法高亮 |
| `test/`、`examples/` | 回归测试和示例脚本 |
| `downloads/` | 供直接安装的 VSIX |

## 验证改动

1. 使用 Node.js 22+ 在仓库根目录执行 `npm ci`。运行时只依赖 VS Code 提供的 API。
2. 执行 `npm test`，检查清单路径、命令索引、模板、作用域和格式化。
3. 在 VS Code 打开仓库根目录，按 F5。在新窗口里输入 `Call 问`、`zm.` 和 `ddbsbl`，检查补全、参数切换和 F12 跳转。运行 MQ 脚本需要另行使用手机助手。
4. 修改代码块或命令数据后，同步更新对应的 `docs/` 索引。图色菜单通过模板名称引用代码块，改名时请检查 `data/graphics.json`。

## 更新安装包

更新 `package.json` 的版本号和 `CHANGELOG.md`，执行 `npm install --package-lock-only` 同步锁文件，再执行 `npm run package`。验证生成的 VSIX 后，将它与对应源码一同提交，保持 README 的下载链接有效。

仓库名为 `vscode-mqscript`。VS Code 扩展 ID 沿用 `local-mqtools.mqscript-mobile-cn`，以便覆盖安装旧版并保留格式化器配置。若调整 ID，请同步修改 `configurationDefaults`。
