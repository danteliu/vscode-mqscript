<p align="center">
  <img src="assets/icon.png" width="100" height="100" alt="MQScript">
</p>

<h1 align="center">按键精灵移动脚本助手</h1>

<p align="center">在 VS Code 里编写按键精灵手机版 MQScript 脚本</p>
<p align="center">
  <a href="https://github.com/danteliu/vscode-mqscript/raw/refs/heads/main/downloads/vscode-mqscript.vsix"><strong>下载 VSIX</strong></a> ·
  <a href="https://github.com/danteliu/vscode-mqscript/blob/main/docs/snippets.md">快捷词速查</a> ·
  <a href="https://github.com/danteliu/vscode-mqscript/blob/main/docs/commands.md">命令索引</a> ·
  <a href="https://github.com/danteliu/vscode-mqscript/blob/main/CHANGELOG.md">更新日志</a> ·
  <a href="https://github.com/danteliu/vscode-mqscript/issues">反馈问题</a>
</p>

输入 `zm.` 查找紫猫命令，按 Tab 逐项填写参数，用 F12 跳到自定义函数。忘了英文命令名时，也可以直接搜「多点比色」。

**735 个命令与语法条目 · 61 个代码块 · 27 个超级图色模板**

本项目是第三方编辑扩展，支持离线补全、检索和格式化。编译、运行及真机调试仍需使用按键精灵手机助手。

## 安装

1. 下载仓库中的 [vscode-mqscript.vsix](https://github.com/danteliu/vscode-mqscript/raw/refs/heads/main/downloads/vscode-mqscript.vsix)。
2. 在 VS Code 1.85 或更高版本中打开「扩展」，点击右上角的 **… → 从 VSIX 安装**，选择下载的文件。
3. 新建 `main.mq`，确认编辑器右下角的语言模式为 **MQScript**。

如果已配置 `code` 命令，也可以在安装包所在目录运行以下命令。

```sh
code --install-extension ./vscode-mqscript.vsix
```

支持 `.mq`、`.mqs`、`.mqscript` 和 `.mql` 纯文本文件。若其他扩展也使用同一后缀，点击右下角手动切换语言模式。

## 试试中文函数补全

把下面的函数放进 `main.mq`，再在函数外输入 `Call 问`。选中「问候」后，编辑器会选中参数占位符。输入 `"MQScript"`，保存即可看到格式化效果。

```vb
Function 问候(名字)
    TracePrint "你好，" & 名字
End Function

Call 问候("MQScript")
```

[基础示例](examples/hello.mq) 只用手机版内置命令。[多点比色示例](examples/colors.mq) 需要另行安装 [紫猫插件](https://zimaoxy.com/docs/mqscript/zm.about/)，运行前请替换示例坐标和颜色。

## 日常用法

| 需求 | 操作 |
| --- | --- |
| 查看参数 | 输入 `zm.Tap(`，或把鼠标停在命令上查看类型与文档链接 |
| 搜索中文功能 | 在命令面板中运行 **MQScript: 搜索并插入命令** |
| 插入图色模板 | 在命令面板中运行 **MQScript: 插入超级图色代码块** |
| 完成代码块 | 输入快捷词并选择建议，按 Tab 前进、Shift + Tab 后退 |
| 查找定义 | 在自定义函数调用或局部变量上按 F12 |
| 整理代码 | 保存或运行「格式化文档」，调整缩进、空行、拼接符和逗号间距 |

### 常用快捷词

| 类别 | 快捷词 |
| --- | --- |
| 声明 | `func` 函数 · `dimv` 赋初值 · `dimxy` 坐标 · `dimt` 键值表 |
| 分支 | `if` 单分支 · `ife` 双分支 · `ifei` 多条件 · `select` 按值选择 |
| 循环 | `for` 计数 · `foreach` 遍历表 · `dow` 条件循环 · `dox` 按条件退出 |
| 紫猫 | `zminit` 初始化 · `ddbsbl` 遍历比色 · `ddzs` 多点找色 · `zt` 找图 · `zz` 找字 |

带 `dj` 后缀的图色模板匹配后会点击。调试时可先使用普通模板核对坐标。查看[全部快捷词和别名](docs/snippets.md)。

## 设置与限制

- 默认仅对 MQScript 启用保存格式化。需要手动格式化时，把下方配置合并到 VS Code 的 `settings.json`。
- 自定义函数索引覆盖当前及其他已打开的 MQScript 文件，支持单行声明。尚未打开的文件不会被扫描。
- 索引包含语法、手机版命令和插件条目，部分条目只有名称。可变参数按常用顺序提示，运行前请核对设备上的引擎和插件版本。

```json
{
  "[mqscript]": {
    "editor.formatOnSave": false
  }
}
```

## 本地开发

使用 Node.js 22 或更高版本及 npm。在仓库根目录执行以下命令。

```sh
npm ci
npm test
npm run package
```

按 F5 启动扩展开发宿主并打开示例。打包命令会先运行测试，再生成 `downloads/vscode-mqscript.vsix`。详见[开发与打包说明](docs/development.md)。

## 资料来源

命令资料参考[紫猫学园 · 按键精灵手机版宝典](https://zimaoxy.com/docs/mqscript/)和[按键精灵官方更新日志](https://m.anjian.com/log.shtml)。[命令索引](docs/commands.md)列出了各条目的来源。

本项目与按键精灵、紫猫学园无官方隶属关系。仓库未包含按键精灵运行环境、紫猫插件或字库。项目采用 [MIT 许可证](LICENSE)。第三方资料与商标的权利归各自权利人所有。
