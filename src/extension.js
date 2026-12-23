const variables = require('./scope')
const params = require('./params')
const v = require('vscode'),
  db = require('../data/commands.json')
const index = new Map(db.map((x) => [x.name.toLowerCase(), x]))
const lang = 'mqscript'
const templates = new Map(
  Object.entries(require('../snippets/mqscript.json')).map(([title, x]) => [
    x.prefix,
    { title, ...x },
  ]),
)
const aliases = new Map(Object.entries(require('../data/aliases.json')))
const blockCommands = new Set([
  'If',
  'Do',
  'For',
  'While',
  'Select Case',
  'Dim',
])
// Native VS Code snippets own the primary shortcuts and Tab expansion.
// Keep legacy spellings out of partial matches and requery as the user types.
function legacyCompletion(typed, p) {
  const primary = aliases.get(typed)
  if (!primary || primary.startsWith(typed)) return
  const x = templates.get(primary)
  const item = new v.CompletionItem(
    { label: typed, description: x.title },
    v.CompletionItemKind.Snippet,
  )
  item.range = new v.Range(p.translate(0, -typed.length), p)
  item.insertText = new v.SnippetString(x.body.join('\n'))
  item.detail = x.description || x.title
  item.sortText = '!' + typed
  item.preselect = true
  return item
}
const cache = new WeakMap()
function functions(d) {
  const old = cache.get(d)
  if (old?.version === d.version) return old.list
  const list = []
  for (let i = 0; i < d.lineCount; i++) {
    const line = d.lineAt(i).text
    const m = line.match(
      /^\s*(?:(?:public|private|global)\s+)?(function|sub)\s+([\p{L}_][\p{L}\p{N}_]*)\s*(?:\(([^)]*)\))?/iu,
    )
    if (!m) continue
    const name = m[2],
      args = (m[3] || '').trim()
    const loc = new v.Location(
      d.uri,
      new v.Position(
        i,
        line.indexOf(
          name,
          m[0].toLowerCase().indexOf(m[1].toLowerCase()) + m[1].length,
        ),
      ),
    )
    list.push({
      name,
      sig: name + '(' + args + ')',
      args,
      loc,
      desc:
        m[1] +
        ' · ' +
        d.fileName.split(/[\\/]/).pop() +
        ' 第 ' +
        (i + 1) +
        ' 行',
      group: '自定义',
    })
  }
  cache.set(d, { version: d.version, list })
  return list
}
function locals(d) {
  const result = new Map()
  for (const file of [
    d,
    ...v.workspace.textDocuments.filter(
      (f) => f !== d && f.languageId === lang,
    ),
  ]) {
    for (const x of functions(file)) {
      const key = x.name.toLowerCase()
      if (!result.has(key)) result.set(key, x)
    }
  }
  return result
}
function word(d, p) {
  const r = d.getWordRangeAtPosition(p, /[\w\u3400-\u9fff]+(?:\.\w+)?/)
  if (!r) return {}
  const k = d.getText(r).toLowerCase()
  return { r, x: variables(d, p, v).get(k) || locals(d).get(k) || index.get(k) }
}
function mask(s) {
  let t = '',
    quoted = false
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '"') quoted = !quoted
    if (!quoted && (s[i] === "'" || s.startsWith('//', i)))
      return { comment: true }
    t += quoted || s[i] === '"' ? '_' : s[i]
  }
  return { t, quoted }
}
function activate(ctx) {
  const add = (x) => ctx.subscriptions.push(x)
  add(
    v.languages.registerDocumentFormattingEditProvider(lang, {
      provideDocumentFormattingEdits(d, options) {
        const lines = Array.from(
          { length: d.lineCount },
          (_, i) => d.lineAt(i).text,
        )
        const formatted = require('./format').format(lines, options)
        return formatted.flatMap((line, i) => {
          if (line === lines[i]) return []
          const original = d.lineAt(i)
          return [
            line === null
              ? v.TextEdit.delete(original.rangeIncludingLineBreak)
              : v.TextEdit.replace(original.range, line),
          ]
        })
      },
    }),
  )
  add(
    v.languages.registerCompletionItemProvider(
      lang,
      {
        provideCompletionItems(d, p, token, context) {
          const { t: s, quoted } = mask(
            d.lineAt(p.line).text.slice(0, p.character),
          )
          if (s === undefined || quoted) return []
          const call = /^\s*Call\s+[\w\u3400-\u9fff.]*$/i.test(s)
          const vars = call ? new Map() : variables(d, p, v)
          const onlyVars =
            context.triggerCharacter === ' ' && !/\bCall $/i.test(s)
          if (
            onlyVars &&
            (!vars.size ||
              !s.trim() ||
              /^\s*(?:dim|function|sub|end)\b/i.test(s))
          )
            return []
          const ns =
            s.match(/([a-z0-9_]+\.)[a-z0-9_]*$/i)?.[1]?.toLowerCase() || ''
          const n = s.match(/[\w\u3400-\u9fff]*$/)[0].length
          const custom = locals(d)
          const entries = ns
            ? db.filter((x) => x.name.toLowerCase().startsWith(ns))
            : onlyVars
              ? [...vars.values()]
              : [
                  ...vars.values(),
                  ...custom.values(),
                  ...db.filter((x) => !custom.has(x.name.toLowerCase())),
                ].filter((x) => x.variable || !vars.has(x.name.toLowerCase()))
          const start =
            !ns &&
            !s.slice(0, s.length - n).trim() &&
            !d.lineAt(p.line).text.slice(p.character).trim()
          const typed = s.slice(s.length - n).toLowerCase()
          const items = entries
            .filter((x) => !start || x.loc || !blockCommands.has(x.name))
            .map((x) => {
              const label = x.name.slice(ns.length),
                item = new v.CompletionItem(
                  label,
                  v.CompletionItemKind.Function,
                )
              item.range = new v.Range(p.translate(0, -n), p)
              item.detail = x.loc
                ? x.sig + ' · ' + x.desc
                : x.group + ' · ' + x.desc
              item.documentation = doc(x)
              item.sortText = (x.loc ? '0' : '1') + label
              item.insertText = label
              if (x.variable) {
                item.kind = v.CompletionItemKind.Variable
                item.label = { label, description: x.group + ' · ' + x.desc }
                item.sortText = '!' + label
                item.preselect =
                  n > 0 && s.slice(-n).toLowerCase() === label.toLowerCase()
                return item
              }
              if (params.known(x)) {
                item.detail = x.sig + ' · ' + x.desc
                item.label = {
                  label,
                  detail: params.hint(x),
                  description: x.desc,
                }
                const tail = d.lineAt(p.line).text.slice(p.character)
                if (!/^\s*\(/.test(tail) && !/^\s+\S/.test(tail)) {
                  item.insertText = params.snippet(x, label)
                  if (params.rows[x.name].length)
                    item.command = {
                      command: 'editor.action.triggerParameterHints',
                      title: '参数提示',
                    }
                }
              }
              if (x.loc) {
                item.label = {
                  label,
                  detail: '(' + x.args + ')',
                  description: '自定义',
                }
                const tail = d.lineAt(p.line).text.slice(p.character)
                const head = s.slice(0, s.length - n).trimEnd()
                const invocation =
                  call ||
                  !head ||
                  /[=(, +*/&<>-]$/.test(head) ||
                  /\b(?:if|elseif|while|until|then|and|or|not)$/i.test(head)
                if (
                  invocation &&
                  !/^\s*\(/.test(tail) &&
                  !/^\s+\S/.test(tail)
                ) {
                  const snippet = new v.SnippetString().appendText(label + '(')
                  if (x.args)
                    x.args.split(',').forEach((part, i) => {
                      if (i) snippet.appendText(', ')
                      snippet.appendPlaceholder(part.trim())
                    })
                  item.insertText = snippet.appendText(')').appendTabstop(0)
                  if (x.args)
                    item.command = {
                      command: 'editor.action.triggerParameterHints',
                      title: '参数提示',
                    }
                }
              }
              return item
            })
          if (start && !onlyVars) {
            const alias = legacyCompletion(typed, p)
            if (alias) items.push(alias)
            if ([...aliases.keys()].some((a) => a.startsWith(typed)))
              return new v.CompletionList(items, true)
          }
          return items
        },
      },
      '.',
      ' ',
    ),
  )
  add(
    v.window.onDidChangeTextEditorSelection((event) => {
      const e = event.textEditor,
        d = e.document
      if (
        d.languageId !== lang ||
        e !== v.window.activeTextEditor ||
        !e.selection.isEmpty ||
        event.selections.length !== 1
      )
        return
      if (
        event.kind !== v.TextEditorSelectionChangeKind.Keyboard &&
        event.kind !== v.TextEditorSelectionChangeKind.Mouse
      )
        return
      const p = e.selection.active,
        line = d.lineAt(p.line).text
      if (!/^\s*\)/.test(line.slice(p.character))) return
      const { t, quoted } = mask(line.slice(0, p.character))
      if (
        !t ||
        quoted ||
        /^\s*(?:(?:private|public|global)\s+)?(?:function|sub)\s/i.test(t)
      )
        return
      const m = t.match(/([\w\u3400-\u9fff]+)\s*\(\s*$/)
      if (
        m &&
        locals(d).get(m[1].toLowerCase())?.args &&
        v.workspace
          .getConfiguration('editor', d)
          .get('parameterHints.enabled', true)
      )
        void v.commands.executeCommand('editor.action.triggerParameterHints')
    }),
  )
  add(
    v.languages.registerHoverProvider(lang, {
      provideHover(d, p) {
        const { x, r } = word(d, p)
        if (x) return new v.Hover(doc(x), r)
      },
    }),
  )
  add(
    v.languages.registerDefinitionProvider(lang, {
      provideDefinition(d, p) {
        return word(d, p).x?.loc
      },
    }),
  )
  add(
    v.languages.registerSignatureHelpProvider(
      lang,
      {
        provideSignatureHelp(d, p) {
          let { t: s } = mask(d.lineAt(p.line).text.slice(0, p.character)),
            last
          if (!s || /^\s*(Function|Sub)\s/i.test(s)) return
          do {
            last = s
            s = s.replace(/\([^()]*\)|\[[^[\]]*\]|\{[^{}]*\}/g, ' ')
          } while (last !== s)
          const match =
            s.match(/([\w.\u3400-\u9fff]+)\s*\(([^()]*)$/) ||
            s.match(/^\s*(?:Call\s+)?([\w.\u3400-\u9fff]+)\s+([^()]*)$/i)
          if (!match || match[1].toLowerCase() === 'call') return
          const key = match[1].toLowerCase(),
            x = locals(d).get(key) || index.get(key)
          if (!x?.sig) return
          if (!x.loc && params.rows[x.name]?.length) {
            const raw = d
              .lineAt(p.line)
              .text.slice(0, p.character)
              .slice(match.index)
              .replace(/^[\w.]+\s*\(?/, '')
            return params.help(x, match[2], raw)
          }
          const h = new v.SignatureHelp(),
            info = new v.SignatureInformation(x.sig, x.desc)
          if (x.args) {
            let start = x.name.length + 1
            for (const a of x.args.split(',')) {
              info.parameters.push(
                new v.ParameterInformation(
                  [
                    start + a.length - a.trimStart().length,
                    start + a.trimEnd().length,
                  ],
                  a.trim(),
                ),
              )
              start += a.length + 1
            }
          }
          h.signatures = [info]
          h.activeSignature = 0
          h.activeParameter = Math.max(
            0,
            Math.min(
              match[2].split(',').length - 1,
              info.parameters.length - 1,
            ),
          )
          return h
        },
      },
      '(',
      ',',
      ' ',
    ),
  )
  add(
    v.commands.registerCommand('mqscript.graphics', async () => {
      const e = v.window.activeTextEditor
      if (!e || e.document.languageId !== lang) return
      const choices = require('../data/graphics.json').map((x) => ({
        label: x.title,
        description: x.short + ' · ' + x.n,
        id: x.id,
      }))
      const choice = await v.window.showQuickPick(choices, {
        matchOnDescription: true,
        placeHolder: '按功能、快捷词或命令名查找，点击版匹配后会自动点击',
      })
      if (choice && e === v.window.activeTextEditor)
        await e.insertSnippet(
          new v.SnippetString(
            require('../snippets/mqscript.json')[choice.id].body.join('\n'),
          ),
        )
    }),
  )
  add(
    v.commands.registerCommand('mqscript.lookup', async () => {
      const e = v.window.activeTextEditor
      const item = await v.window.showQuickPick(
        db.map((x) => ({
          label: x.name,
          description: x.desc + ' · ' + x.group,
          detail: x.sig || '仅命令名',
        })),
        {
          matchOnDescription: true,
          placeHolder: '输入命令或中文功能，回车插入名称',
        },
      )
      if (!item) return
      if (!e || e.document.languageId !== lang) {
        await v.env.openExternal(
          v.Uri.parse(index.get(item.label.toLowerCase()).url),
        )
        return
      }
      const r = e.selection.isEmpty
        ? e.document.getWordRangeAtPosition(e.selection.active, /[\w.]+/)
        : null
      const replace =
        r &&
        item.label.toLowerCase().startsWith(e.document.getText(r).toLowerCase())
      const x = index.get(item.label.toLowerCase())
      const range = replace ? r : e.selection
      if (
        params.known(x) &&
        !/^\s*\(/.test(
          e.document.lineAt(range.end.line).text.slice(range.end.character),
        )
      ) {
        await e.insertSnippet(params.snippet(x, x.name), range)
        await v.commands.executeCommand('editor.action.triggerParameterHints')
      } else await e.edit((b) => b.replace(range, item.label))
    }),
  )
}
module.exports = { activate }
function doc(x) {
  const m = new v.MarkdownString()
  m.appendText(x.group + ' · ' + x.desc)
  if (x.sig) m.appendCodeblock(x.sig, lang)
  else m.appendMarkdown('\n\n仅收录名称，参数请核对本机帮助。')
  if (params.rows[x.name]?.length)
    m.appendText(
      '\n\n' + params.rows[x.name].map(([n, t]) => n + ' · ' + t).join('  /  '),
    )
  if (x.url) m.appendMarkdown('\n\n[查看来源](' + x.url + ')')
  return m
}
