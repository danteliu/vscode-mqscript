# MQScript 快捷词速查

输入主快捷词选择代码块，按 Tab 切换占位符。旧别名请完整输入。图色数据和坐标需要按实际界面修改。

## 基础

| 快捷词 | 用途 | 兼容别名 |
|---|---|---|
| `zminit` | 紫猫初始化 | — |
| `func` | 函数 | — |

## 图色与文字

| 快捷词 | 用途 | 兼容别名 |
|---|---|---|
| `ddbsbl` | 多点比色遍历 | `zmcmpcolorextable`、`cmp` |
| `zz` | 超级找字 | `zmfindstr`、`zfindstr` |
| `ddbs` | 多点比色 | `zmcmpcolorex`、`zcmp` |
| `ddzs` | 多点找色 | `zmfindmulticolor`、`zfindmulti` |
| `ddzsq` | 区域多点找色 | `qyddzs` |
| `ddbsdj` | 多点比色点击 | `zmcmpcolorextap` |
| `ts` | 查找对比图色 | `zmfindcmppc` |
| `tsbl` | 查找对比图色遍历 | `zmfindcmppctable` |
| `tsdj` | 查找对比图色点击 | `zmfindcmppctap` |
| `zs` | 找色 | `zmfindcolor` |
| `zsall` | 找色全部坐标 | `zmfindcolorex` |
| `zsbl` | 找色遍历 | `zmfindcolortable` |
| `zsdj` | 找色点击 | `zmfindcolortap` |
| `ddzsall` | 多点找色全部坐标 | `zmfindmulticolorex` |
| `ddzsbl` | 多点找色遍历 | `zmfindmulticolortable` |
| `ddzsdj` | 多点找色点击 | `zmfindmulticolortap` |
| `zt` | 找图 | `zmfindpic` |
| `ztall` | 找图全部坐标 | `zmfindpicex` |
| `ztalla` | 找图全部坐标 Image版 | `zmfindpicexa` |
| `ztbl` | 找图遍历 | `zmfindpictable` |
| `ztdj` | 找图点击 | `zmfindpictap` |
| `zzbl` | 找字遍历 | `zmfindstrtable` |
| `zzdj` | 找字点击 | `zmfindstrtap` |
| `ddbssz` | 多点比色默认设置 | `zmsetcmpcolorex` |
| `zssz` | 找色默认设置 | `zmsetfindcolor` |
| `ddzssz` | 多点找色默认设置 | `zmsetfindmulticolor` |
| `ztsz` | 找图默认设置 | `zmsetfindpic` |
| `zzsz` | 找字默认设置 | `zmsetfindstr` |

## 变量与表

| 快捷词 | 用途 | 兼容别名 |
|---|---|---|
| `dim` | 声明变量 | — |
| `dimv` | 声明并赋值 | — |
| `dimn` | 数值变量 | — |
| `dims` | 字符串变量 | — |
| `dimb` | 布尔开关 | — |
| `dimxy` | 坐标变量 | — |
| `dimm` | 多个变量 | — |
| `dima` | 数组或空表 | — |
| `dimt` | 键值表 | `dimtab` |
| `dimts` | 图色表 | — |

## 判断与循环

| 快捷词 | 用途 | 兼容别名 |
|---|---|---|
| `if` | 条件成立时执行 | — |
| `ife` | 条件成立或不成立，二选一 | `ifelse` |
| `ifei` | 依次判断多个条件 | `ifelseif` |
| `elseif` | 追加一个判断分支 | — |
| `if1` | 单行判断并退出函数 | — |
| `ifdo` | 条件成立时退出 Do | — |
| `iffor` | 条件成立时退出 For | — |
| `select` | 按变量值选择分支 | `selectcase` |
| `for` | 计数循环（从 1 到 10） | — |
| `forn` | 固定次数循环（无下标） | — |
| `fors` | 按指定步长循环 | `forstep` |
| `forr` | 倒序循环（从 10 到 1） | — |
| `foreach` | 遍历表的键和值 | `fore` |
| `fora` | 按下标遍历数组 | — |
| `do` | 无限循环（带延时） | `doloop` |
| `dow` | 先判断，成立时循环 | `dowhile` |
| `loopw` | 先执行，成立时继续 | `loopwhile` |
| `dou` | 先判断，成立时停止 | `dountil` |
| `loopu` | 先执行，成立时停止 | `loopuntil` |
| `dox` | 循环中按条件退出 | — |
| `while` | 条件成立时循环（Wend） | — |
