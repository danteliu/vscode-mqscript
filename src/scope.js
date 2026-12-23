// Preserve source offsets while excluding strings and comments.
const cache = new WeakMap()
function parse(d) {
  const existing = cache.get(d)
  if (existing?.version === d.version) return existing.scopes
  let block = false,
    scope
  const scopes = []
  for (let i = 0; i < d.lineCount; i++) {
    const raw = d.lineAt(i).text
    let text = '',
      quote = false
    for (let j = 0; j < raw.length; j++) {
      const c = raw[j],
        pair = raw.slice(j, j + 2)
      if (block) {
        if (pair === '*/') {
          block = false
          text += '  '
          j++
        } else text += ' '
      } else if (!quote && pair === '/*') {
        block = true
        text += '  '
        j++
      } else if (!quote && (pair === '//' || c === "'")) break
      else {
        if (c === '"') quote = !quote
        text += quote || c === '"' ? ' ' : c
      }
    }
    if (/^\s*end\s*(?:function|sub)\b/i.test(text)) {
      if (scope) scope.end = i
      scope = null
      continue
    }
    const head = text.match(
      /^\s*(?:(?:public|private|global)\s+)?(?:function|sub)\s+([\p{L}_][\p{L}\p{N}_]*)\s*/iu,
    )
    const dim = text.match(/^\s*dim\s+/i)
    let offset
    if (head) {
      if (scope) scope.end = i
      scope = { name: head[1], start: i, end: d.lineCount, vars: [] }
      scopes.push(scope)
      offset = head[0].length
      if (text[offset] !== '(') continue
      offset++
    } else if (scope && dim) offset = dim[0].length
    else continue
    let depth = 0,
      start = offset
    for (let j = offset; j <= text.length; j++) {
      const c = text[j] || ','
      if ('([{'.includes(c)) depth++
      else if (')]}'.includes(c) && depth > 0) depth--
      else if (!depth && (c === ',' || c === ')')) {
        const m = text
          .slice(start, j)
          .match(
            /^\s*(?:(?:byval|byref|optional)\s+)*([\p{L}_][\p{L}\p{N}_]*)/iu,
          )
        if (m)
          scope.vars.push({
            name: m[1],
            line: i,
            col: start + m[0].length - m[1].length,
            kind: head ? '参数' : '局部变量',
          })
        if (c === ')') break
        start = j + 1
      }
    }
  }
  cache.set(d, { scopes, version: d.version })
  return scopes
}
module.exports = function variables(d, p, v) {
  const result = new Map(),
    scope = parse(d).find((s) => s.start <= p.line && p.line < s.end)
  if (!scope) return result
  for (const { name, line, col, kind } of scope.vars) {
    if (line > p.line || (line === p.line && p.character < col)) continue
    result.set(name.toLowerCase(), {
      name,
      variable: true,
      group: kind,
      desc: scope.name + ' · 第 ' + (line + 1) + ' 行',
      sig: d.lineAt(line).text.trim(),
      loc: new v.Location(d.uri, new v.Position(line, col)),
    })
  }
  return result
}
