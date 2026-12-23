const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
const manifest = require('../package.json')
const commands = require('../data/commands.json')
const snippets = require('../snippets/mqscript.json')
const { format } = require('../src/format')
const variables = require('../src/scope')

test('扩展入口、图标、语法与配置路径有效', () => {
  const c = manifest.contributes
  for (const file of [
    manifest.main,
    manifest.icon,
    c.languages[0].configuration,
    c.grammars[0].path,
    c.snippets[0].path,
  ]) {
    assert.ok(fs.statSync(path.resolve(root, file)).isFile(), file)
  }
  assert.equal(
    c.configurationDefaults['[mqscript]']['editor.defaultFormatter'],
    manifest.publisher + '.' + manifest.name,
  )
})

test('命令名称唯一，参数表能找到对应的命令', () => {
  const names = new Set(commands.map((x) => x.name.toLowerCase()))
  assert.equal(names.size, commands.length)
  for (const key of ['zm.tap', 'zm.cmpcolorextable', 'tap', 'findpic'])
    assert.ok(names.has(key))
  for (const file of ['params', 'native']) {
    for (const key of Object.keys(require('../data/' + file + '.json'))) {
      assert.ok(names.has(key.toLowerCase()), key)
    }
  }
})

test('快捷词不重复，别名和图色菜单引用有效', () => {
  const keys = new Set(Object.values(snippets).map((x) => x.prefix))
  assert.equal(keys.size, Object.keys(snippets).length)
  for (const [alias, key] of Object.entries(require('../data/aliases.json'))) {
    assert.ok(!keys.has(alias) && keys.has(key), alias)
  }
  for (const item of require('../data/graphics.json')) {
    assert.equal(snippets[item.id].prefix, item.short)
    assert.ok(snippets[item.id].body.join('\n').includes(item.n))
  }
})

test('格式化保护图色、字符串和注释，重复执行结果一致', () => {
  const run = (s) =>
    format(s.split('\n'), { insertSpaces: true, tabSize: 4 })
      .filter((x) => x !== null)
      .join('\n')
  const source =
    'Function 测试(x)\nTracePrint x&"a,b" // a+b\n\nEnd Function\ncall 测试(1)'
  const result = run(source)
  assert.equal(
    result,
    'Function 测试(x)\n    TracePrint x & "a,b" // a+b\nEnd Function\n\nCall 测试(1)',
  )
  assert.equal(run(result), result)
  assert.equal(
    run('t={"1|2|FFFFFF,3|4|FFFFFF",0.9}'),
    't = {"1|2|FFFFFF,3|4|FFFFFF", 0.9}',
  )
})

test('局部变量和形参只在函数体内可见', () => {
  const lines = [
    'Function 示例(x)',
    'Dim 图色(), y = f(1, 2)',
    'TracePrint x',
    'End Function',
    'Call 示例(1)',
  ]
  const doc = {
    version: 1,
    lineCount: lines.length,
    lineAt: (i) => ({ text: lines[i] }),
  }
  const mock = { Location: class {}, Position: class {} }
  const scope = (line) => variables(doc, { line, character: 0 }, mock)
  assert.deepEqual([...scope(2).keys()], ['x', '图色', 'y'])
  assert.equal(scope(4).size, 0)
})

test('相邻函数和子程序之间恰好空一行，连续调用保持相邻', () => {
  const run = (text) =>
    format(text.split('\n'), { insertSpaces: true, tabSize: 4 })
      .filter((line) => line !== null)
      .join('\n')
  const blocks = [
    'Function time(x)\n    zm.Delay(x * 1000)\nEnd Function',
    'Function main()\nEnd Function',
    'Sub 甲()\nEnd Sub',
    'Sub 乙()\nEnd Sub',
    'Function 结束()\nEnd Function',
    'Call main()\nCall main()',
  ]
  const expected = blocks.join('\n\n')
  for (const gap of ['\n', '\n\n', '\n   \n\n\n']) {
    assert.equal(run(blocks.join(gap)), expected)
  }
  assert.equal(run(run(expected)), expected)
})

test('函数前的注释跟随函数，空行放到注释组前', () => {
  const run = (s) =>
    format(s.split('\n'), { insertSpaces: true, tabSize: 4 })
      .filter((line) => line !== null)
      .join('\n')
  const first = 'Function time(x)\n    zm.Delay(x * 1000)\nEnd Function'
  for (const comment of [
    '//高手',
    '//说明\n//高手',
    "'说明",
    'Rem 说明',
    '/*说明\n\n结束*/',
  ]) {
    for (const next of [
      'Function main()\nEnd Function',
      'Sub 主程序()\nEnd Sub',
      'Call main()',
    ]) {
      const expected = first + '\n\n' + comment + '\n' + next
      for (const gap of ['\n', '\n\n', '\n\n\n']) {
        assert.equal(run(first + gap + comment + '\n' + next), expected)
      }
      assert.equal(run(expected), expected)
    }
  }
  const tail = first + '\n//末尾注释'
  assert.equal(run(tail), tail)
  assert.equal(
    run(first + '\n//高手\n\nFunction main()'),
    first + '\n\n//高手\nFunction main()',
  )
})
