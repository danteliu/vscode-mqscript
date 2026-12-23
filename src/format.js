const commands = new Set(
  require('../data/commands.json').map((x) => x.name.toLowerCase()),
)
// Keep all text inside strings and comments, including colors and coordinates.
function scan(line, state) {
  let code = '',
    out = '',
    i = 0,
    protectedStart = state.block || state.quote
  while (i < line.length) {
    if (state.block) {
      let end = line.indexOf('*/', i)
      if (end < 0) {
        out += line.slice(i)
        break
      }
      out += line.slice(i, end + 2)
      i = end + 2
      state.block = false
      code += ' '
      continue
    }
    const ch = line[i]
    if (state.quote) {
      out += ch
      i++
      if (ch === '"') {
        if (line[i] === '"') {
          out += '"'
          i++
        } else state.quote = false
      }
      continue
    }
    if (
      ch === "'" ||
      line.startsWith('//', i) ||
      (!code.trim() && /^rem(?:\s|$)/i.test(line.slice(i)))
    ) {
      out += line.slice(i)
      break
    }
    if (line.startsWith('/*', i)) {
      state.block = true
      out += '/*'
      i += 2
      continue
    }
    if (ch === '"') {
      state.quote = true
      code += 'Q'
      out += ch
      i++
      continue
    }
    // Consume literals before operators so signs inside exponents stay attached.
    if (!/[0-9.,(&=<>+*\/\\^%!|-]/.test(ch)) {
      out += ch
      code += ch
      i++
      continue
    }
    const tail = line.slice(i)
    const before = code.trimEnd()
    const prefix =
      !before ||
      /[(\[{:,+\-*/\\^&=<>%!]$/.test(before) ||
      /\b(?:and|or|not|mod|to|step|then|else|case|if|while|until|return)$/i.test(
        before,
      ) ||
      (/\s$/.test(code) &&
        (commands.has(before.toLowerCase()) ||
          /^call\s+[\p{L}_][\p{L}\p{N}_.]*$/iu.test(before)))
    const literal =
      ch === '&' && prefix
        ? tail.match(/^&(?:h[0-9a-f]+|o[0-7]+)\b/i)
        : /[0-9.]/.test(ch) && !/[\p{L}\p{N}_]$/u.test(code)
          ? tail.match(/^(?:0x[0-9a-f]+|(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/i)
          : null
    if (literal) {
      out += literal[0]
      code += literal[0]
      i += literal[0].length
      continue
    }
    const op = tail.match(/^(?:<>|<=|>=|==|!=|&&|\|\||[&=<>+*\/\\^%-])/)
    if (op) {
      const token = op[0]
      const unary = (token === '-' || token === '+') && prefix
      if (unary) out += token
      else out = out.trimEnd() + ' ' + token + ' '
      code += token
      i += token.length
      while (/[ \t]/.test(line[i] || '')) i++
      continue
    }
    if (
      ch === '(' &&
      /^(?:if|elseif|else\s+if|while|do\s+(?:while|until)|loop\s+(?:while|until)|select\s+case)$/i.test(
        before,
      )
    ) {
      out = out.trimEnd() + ' '
    }
    if (ch === ',') {
      out = out.trimEnd() + ','
      i++
      while (/[ \t]/.test(line[i] || '')) i++
      if (i < line.length && !/[,)}\]]/.test(line[i])) out += ' '
    } else {
      out += ch
      i++
    }
    code += ch
  }
  return { code: code.trim().toLowerCase(), out, protectedStart }
}
function format(lines, options) {
  const unit = options.insertSpaces ? ' '.repeat(options.tabSize) : '\t'
  const stack = [],
    state = { block: false, quote: false }
  function close(kind) {
    const pos = stack.lastIndexOf(kind)
    if (pos >= 0) stack.length = pos
  }
  // null marks a whole physical line for removal, keeping other edit offsets stable.
  const edits = []
  let pending = 0,
    afterHeader = true,
    routineEnd = -1
  for (const line of lines) {
    const { code, out, protectedStart } = scan(line, state)
    const end = code.match(/^end\s*(if|select|function|sub|while)(?=\s|$)/)
    const branch = /^else(?:\s*if)?(?=\s|$|\()/.test(code)
    const isCase = /^case(?:\s|$)/.test(code)
    if (!protectedStart && !line.trim()) {
      pending++
      continue
    }
    const call = !protectedStart && /^call\s+[\p{L}_]/u.test(code)
    const opener = code.match(
      /^(?:(?:public|private|global)\s+)?(function|sub|do|for|while)(?=\s|$|\()/,
    )
    const routine = opener?.[1] === 'function' || opener?.[1] === 'sub'
    // Delay separation until we know whether the comments introduce a routine.
    const followsRoutine = routineEnd >= 0 && !stack.length && (routine || call)
    const withComments = followsRoutine && edits.length > routineEnd + 1
    if (withComments && edits[routineEnd + 1] !== '') {
      edits[routineEnd + 1] = '\n' + edits[routineEnd + 1]
    }
    const separate = followsRoutine && !withComments && !pending
    const boundary =
      end || branch || isCase || /^(loop|next|wend)(?=\s|$)/.test(code)
    if (pending) {
      if (!afterHeader && !boundary && !withComments) {
        edits.push('')
        pending--
      }
      while (pending > 0) {
        edits.push(null)
        pending--
      }
    }
    if (code) {
      routineEnd =
        end && ['function', 'sub'].includes(end[1]) ? edits.length : -1
    }
    if (end) close(end[1])
    else if (branch) close('if')
    else if (isCase && stack.at(-1) === 'case') stack.pop()
    else if (/^loop(?:\s|$)/.test(code)) close('do')
    else if (/^next(?:\s|$)/.test(code)) close('for')
    else if (/^wend(?:\s|$)/.test(code)) close('while')
    const depth = stack.length
    const beforeOpen = stack.length
    if (opener) stack.push(opener[1])
    else if (/^select\s+case(?:\s|$)/.test(code)) stack.push('select')
    else if (isCase && stack.at(-1) === 'select') stack.push('case')
    else if (branch || (/^if(?=\s|\()/.test(code) && /\bthen$/.test(code)))
      stack.push('if')
    afterHeader = stack.length > beforeOpen
    if (protectedStart) {
      edits.push(line)
      continue
    }
    let body = (state.quote || state.block ? out : out.trimEnd()).trimStart()
    if (call) {
      body = body
        .replace(/^call\s+/i, 'Call ')
        .replace(/^(Call [\p{L}_][\p{L}\p{N}_.]*)\s*\(\s*/u, '$1(')
    }
    edits.push(body ? (separate ? '\n' : '') + unit.repeat(depth) + body : '')
  }
  // Keep the final line break when present without adding one to single-line files.
  if (pending) {
    while (pending > 1) {
      edits.push(null)
      pending--
    }
    edits.push('')
  }
  return edits
}
module.exports = { format }
