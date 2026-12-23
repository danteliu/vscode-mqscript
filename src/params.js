const native = require('../data/native.json')
const values = {
  横坐标x: 'x',
  纵坐标y: 'y',
  横坐标x1: 'x1',
  纵坐标y1: 'y1',
  横坐标x2: 'x2',
  纵坐标y2: 'y2',
  左上角x: 'x1',
  左上角y: 'y1',
  右下角x: 'x2',
  右下角y: 'y2',
  返回x坐标: 'intX',
  返回y坐标: 'intY',
  颜色值: '"FFFFFF"',
  第一点颜色: '"FFFFFF"',
  偏移颜色组: '"20|20|000000"',
  对比颜色组: '"100|200|FFFFFF,120|220|000000"',
  图片: '"Attachment:按钮.png"',
  信息1: '"信息"',
}
function known(x) {
  return !x.loc && (rows[x.name]?.length || native[x.name]?.parens)
}
function bare(x) {
  return native[x.name]?.parens === false
}
function hint(x) {
  const a = forms(x)[0] || [],
    names = a.map((p) => p[0]).join(', ')
  return bare(x) ? ' ' + names : '(' + names + ')'
}
const v = require('vscode'),
  rows = require('../data/params.json')
for (const [n, m] of Object.entries(native)) rows[n] = m.args
const notes = {
  返回x坐标: '填写接收横坐标的变量名，使用前先声明',
  返回y坐标: '填写接收纵坐标的变量名，使用前先声明',
  划动耗时: '划动持续时间，单位毫秒',
  延时毫秒: '点击后等待的毫秒数',
  相似度: '匹配阈值，例如 0.9',
  颜色相似度: '颜色匹配阈值，例如 0.9',
  超时时间: '最长等待时间，单位毫秒',
  对象table: '以目标名称为键的参数表，例如图色',
  x: '横坐标',
  y: '纵坐标',
  x1: '区域左上角横坐标',
  y1: '区域左上角纵坐标',
  x2: '区域右下角横坐标',
  y2: '区域右下角纵坐标',
  文字: '要查找的文字，多个候选用 | 分隔',
  是否点击: 'True 表示命中后点击',
  颜色: '颜色字符串，可带偏色',
  字库文件名: '附件中的字库文件名',
}
const defaults = {
  颜色: '"FFFFFF-101010"',
  相似度: '0.9',
  颜色相似度: '0.9',
  延时毫秒: '1000',
  对象table: '图色',
  偏色: '"000000"',
  图片: '"按钮.png"',
  划动耗时: '500',
  颜色组: '"100|200|FFFFFF"',
}
function forms(x) {
  const all = rows[x.name]
  if (!all?.length) return []
  const names = all.map((a) => a[0])
  const select = (list) =>
    list.map((n) => all[names.indexOf(n)]).filter(Boolean)
  let main = all.slice(
      0,
      Math.max(
        1,
        all.findIndex((a) => a[2]) < 0
          ? all.length
          : all.findIndex((a) => a[2]),
      ),
    ),
    more = []
  if (native[x.name]) {
    if (['Swipe', 'File.Append', 'File.Write', 'Thread.Start'].includes(x.name))
      main = all
    if (/^Url[.]Http/.test(x.name)) {
      main = all.slice(1, x.name === 'Url.HttpGet' ? 2 : 3)
      return [main, all.slice(1), all]
    }
    return main.length === all.length ? [all] : [main, all]
  }
  if (x.name === 'zm.Tap') {
    main = select(['x', 'y', '延时毫秒'])
    more = [
      select(['x', 'y', 'rx', 'ry', '延时毫秒']),
      select(['坐标字符串', '延时毫秒']),
    ]
  } else if (names[0] === '对象') {
    const useful = select([
      '文字',
      '颜色',
      '第一点颜色',
      '偏移颜色组',
      '颜色组',
      '颜色相似度',
      '图片',
      '偏色',
      '图色数据',
      '元素特征',
      '相似度',
      '网址',
      '保存路径',
      '提交数据',
      '按键',
    ])
    if (useful.length) main = useful
    if (names[1] === 'x1') more.push([...all.slice(1, 5), ...main])
    more.push([all[0]])
  } else if (x.name === 'zm.Swipe') main = all.slice(0, 5)
  return [main, ...more, ...(main.length === all.length ? [] : [all])]
}
function snippet(x, label) {
  const a = forms(x)[0]
  if (!a) return label + (native[x.name]?.parens ? '()' : '')
  const s = new v.SnippetString().appendText(label + (bare(x) ? ' ' : '('))
  a.forEach(([n, t], i) => {
    if (i) s.appendText(', ')
    let sample
    if (native[x.name]) {
      sample = values[n]
      if (n === '方向' && /Find/.test(x.name)) sample = '0'
      if (x.name === 'Delay') sample = '500'
      if (x.name === 'Import') sample = '"zm.luae"'
      if (x.name === 'Goto') sample = '标记'
      if (n === '图片路径') sample = '"图片路径"'
      if (n === '颜色值' && !/字符串/.test(t)) sample = n
    }
    s.appendPlaceholder(
      sample ??
        defaults[n] ??
        (/^(字符串|字符串型|string)$/i.test(t) ? '"' + n + '"' : n),
    )
  })
  return s.appendText(bare(x) ? '' : ')').appendTabstop(0)
}
function help(x, body, raw) {
  const variants = forms(x)
  if (!variants.length) return
  const h = new v.SignatureHelp()
  const idx = body.split(',').length - 1
  let chosen = 0
  if (x.name === 'zm.Tap') {
    if (/^\s*"/.test(raw)) chosen = 2
    else if (idx >= 3) chosen = 1
  } else if (variants[1]?.[0][0] === 'x1' && /^\s*(?:-?\d+\b|x1\b)/i.test(raw))
    chosen = 1
  if (idx >= variants[chosen].length) chosen = variants.length - 1
  h.signatures = variants.map((a) => {
    let text = x.name + (bare(x) ? ' ' : '('),
      ps = []
    for (const [n, t, opt] of a) {
      if (ps.length) text += ', '
      let start = text.length
      text += n
      ps.push(
        new v.ParameterInformation(
          [start, text.length],
          [n, t, opt ? '可选' : '', notes[n]].filter(Boolean).join(' · '),
        ),
      )
    }
    const info = new v.SignatureInformation(
      text + (bare(x) ? '' : ')'),
      x.desc + ' · 完整语法 ' + x.sig,
    )
    info.parameters = ps
    return info
  })
  h.activeSignature = chosen
  h.activeParameter = Math.min(idx, variants[chosen].length - 1)
  return h
}
module.exports = { forms, help, snippet, rows, known, hint }
