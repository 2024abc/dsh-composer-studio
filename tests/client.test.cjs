const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const CLIENT_PATH = path.join(__dirname, '..', 'client.js')

function loadPlugin() {
  let definition = null
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(value) { definition = value },
      },
    },
    console,
  }
  sandbox.globalThis = sandbox
  vm.runInNewContext(fs.readFileSync(CLIENT_PATH, 'utf8'), sandbox, { filename: 'client.js' })
  assert.ok(definition, 'client.js registers one ModuleLoader definition')
  const reactStub = {
    createElement() { return null },
    Fragment: 'Fragment',
    useCallback(fn) { return fn },
    useEffect() {},
    useLayoutEffect() {},
    useMemo(fn) { return fn() },
    useRef(value) { return { current: value } },
    useState(value) { return [value, () => {}] },
    useSyncExternalStore(_subscribe, getSnapshot) { return getSnapshot() },
  }
  const plugin = definition.factory(name => {
    if (name === 'react') return reactStub
    throw new Error(`Unexpected module request: ${name}`)
  })
  return { definition, plugin, sandbox }
}

const { definition, plugin, sandbox } = loadPlugin()
const core = plugin.__testing

configureReady()

function configureReady() {
  definition.factory(() => ({
    createElement() { return null },
    Fragment: 'Fragment',
    useCallback(fn) { return fn },
    useEffect() {},
    useLayoutEffect() {},
    useMemo(fn) { return fn() },
    useRef(value) { return { current: value } },
    useState(value) { return [value, () => {}] },
    useSyncExternalStore(_subscribe, getSnapshot) { return getSnapshot() },
  }))
}

function replaceRange(text, start, end, replacement) {
  return text.slice(0, start) + replacement + text.slice(end)
}

function applyResult(text, result) {
  assert.equal(result.ok, true, JSON.stringify(result))
  return replaceRange(text, result.detectStart, result.detectEnd, result.replacement)
}

function format(text, action, selection, occurrences = []) {
  return core.computeFormat(text, occurrences, selection, action)
}

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial))
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null },
    setItem(key, value) { values.set(key, String(value)) },
    removeItem(key) { values.delete(key) },
    dump() { return Object.fromEntries(values) },
  }
}

function plain(value) {
  return JSON.parse(JSON.stringify(value))
}

test('ModuleLoader metadata and locale dictionaries are complete', () => {
  assert.equal(definition.id, 'dsh-composer-studio')
  assert.equal(typeof plugin.apply, 'function')
  assert.deepEqual(plain(plugin.inject), ['slots', 'locale', 'contextMenus'])
  assert.deepEqual(Object.keys(core.STRINGS.zh).sort(), Object.keys(core.STRINGS.en).sort())
  for (const lang of ['zh', 'en']) {
    for (const [key, value] of Object.entries(core.STRINGS[lang])) {
      assert.equal(typeof value, 'string', `${lang}:${key}`)
      assert.notEqual(value.trim(), '', `${lang}:${key}`)
    }
  }
})

test('loading the plugin registers formatting and prompt controls in live slots', () => {
  const slots = []
  const dictionaries = []
  const menus = []
  const notices = []
  const effects = []
  const ctx = {
    effect(effect, label) {
      const dispose = effect()
      effects.push({ label, dispose })
      return dispose
    },
    locale: {
      register(ns, value) {
        dictionaries.push({ ns, value })
        return () => {}
      },
      bind(ns) {
        return key => {
          assert.equal(ns, core.NS)
          return core.STRINGS.zh[key] ?? key
        }
      },
    },
    contextMenus: {
      register(contribution) {
        menus.push(contribution)
        return () => {}
      },
      notify(text, success, action) {
        notices.push({ text, success, action })
      },
    },
    inject() {
      return () => {}
    },
    slots: {
      inject(name, callback) {
        const dispose = callback()
        return dispose
      },
      register(options, component) {
        slots.push({ ...options, component })
        return () => {}
      },
    },
  }
  plugin.apply(ctx)
  assert.deepEqual(slots.map(item => [item.name, item.id]), [
    ['conversation.input.left', 'composer-studio'],
    ['conversation.composer.dock', 'composer-studio-hint'],
  ])
  assert.equal(slots[0].order, 40)
  assert.equal(slots[1].order, 50)
  assert.ok(slots.every(item => typeof item.component === 'function'))
  assert.equal(slots[0].label(), '格式')
  assert.equal(dictionaries.length, 1)
  assert.equal(dictionaries[0].ns, core.NS)
  assert.deepEqual(Object.keys(dictionaries[0].value), ['zh', 'en'])
  assert.equal(typeof effects[0].dispose, 'function')
  assert.equal(menus.length, 1)
  assert.equal(menus[0].id, 'composer-studio.selection')
  assert.equal(menus[0].target, core.SELECTION_MENU_TARGET)

  const calls = []
  let formatSucceeds = true
  let lastFailure = null
  const runtime = {
    applyFormat(action, span) { calls.push(['format', action, span]); return formatSucceeds },
    cutSelection(span) { calls.push(['cut', span]); return true },
    pasteTextAtSelection(text, span) { calls.push(['paste', text, span]); return true },
    openXmlFromSelection(span) { calls.push(['xml', span]); return true },
    openFullFormatFromSelection() { calls.push(['full']); return true },
    getLastFailure() { return lastFailure },
  }
  core.selectionMenuRuntimes.set('session-menu', runtime)
  const target = { sessionId: 'session-menu', start: 2, end: 5, draftRev: 7, text: 'wor' }
  const actions = menus[0].resolve(target)
  assert.deepEqual(plain(actions.map(action => action.id)), ['copy', 'cut', 'paste', 'bold', 'italic', 'strike', 'inlineCode', 'xmlTag', 'headings', 'paragraphs', 'fullPanel'])
  assert.equal(actions[3].label, '粗体')
  assert.equal(actions[7].label, 'XML 标签…')
  assert.equal(actions[0].label, '复制')
  assert.equal(actions[1].label, '剪切')
  assert.equal(actions[2].label, '粘贴')
  assert.equal(actions[0].disabled, false)
  assert.equal(actions[1].disabled, false)
  assert.equal(actions[3].disabled, false)
  assert.equal(actions[3].separatorBefore, true)
  assert.equal(actions[8].label, '标题级别')
  assert.equal(actions[8].separatorBefore, true)
  assert.equal(actions[9].label, '段落格式')
  assert.deepEqual(plain(actions[8].children.map(action => action.id)), ['heading1', 'heading2', 'heading3', 'heading4', 'heading5', 'heading6'])
  assert.deepEqual(plain(actions[8].children.map(action => action.label)), ['一级标题', '二级标题', '三级标题', '四级标题', '五级标题', '六级标题'])
  assert.deepEqual(plain(actions[9].children.map(action => action.id)), ['quote', 'bullet', 'ordered', 'codeBlock'])
  actions[3].run()
  actions[7].run()
  actions[8].children.find(action => action.id === 'heading1').run()
  actions[9].children.find(action => action.id === 'quote').run()
  actions[10].run()
  assert.deepEqual(plain(calls), [
    ['format', 'bold', { start: 2, end: 5, draftRev: 7 }],
    ['xml', { start: 2, end: 5, draftRev: 7 }],
    ['format', 'heading1', { start: 2, end: 5, draftRev: 7 }],
    ['format', 'quote', { start: 2, end: 5, draftRev: 7 }],
    ['full'],
  ])
  formatSucceeds = false
  lastFailure = { key: 'status.quoteUnavailable' }
  actions[3].run()
  assert.equal(notices.length, 1)
  assert.equal(notices[0].success, false)
  assert.equal(notices[0].text, core.STRINGS.zh['status.quoteUnavailable'])
  formatSucceeds = true
  lastFailure = null
  const noText = menus[0].resolve({ sessionId: 'session-menu', start: 2, end: 5, draftRev: 7 })
  assert.equal(noText[0].disabled, true)
  assert.equal(noText[1].disabled, true)
  assert.equal(noText[0].label, '复制')
  const disabled = menus[0].resolve({ sessionId: 'missing-menu', start: 0, end: 1, draftRev: 1 })
  assert.equal(disabled.every(action => action.disabled === true), true)
  core.selectionMenuRuntimes.delete('session-menu')
})

test('detect-to-clipboard mapping accounts for reference chips', () => {
  const draft = 'hi [file] next'
  const occurrences = [{ offset: 3, length: 6 }]
  // Clipboard: hi [file] next; detect: hi ￼ next
  assert.equal(core.clipboardToDetect(draft, occurrences, 10), 5)
  assert.equal(core.clipboardToDetect(draft, occurrences, 14), 9)
  assert.equal(core.clipboardToDetect(draft, occurrences, 5), null)
  assert.deepEqual(plain(core.mapDetectToClipboard(draft, occurrences, 5, 9)), { blocked: false, start: 10, end: 14 })
  assert.equal(core.mapDetectToClipboard(draft, occurrences, 3, 4).blocked, true)
  assert.equal(core.mapDetectToClipboard(draft, occurrences, 2, 5).blocked, true)
  assert.deepEqual(plain(core.mapDetectToClipboard(draft, occurrences, 2, 3)), { blocked: false, start: 2, end: 3 })
  assert.deepEqual(plain(core.mapDetectToClipboard(draft, occurrences, 4, 5)), { blocked: false, start: 9, end: 10 })
  assert.equal(core.mapDetectToClipboard(draft, occurrences, 0, 20).blocked, true)
})

test('bold and italic toggle cleanly around selected text', () => {
  let result = format('hello world', 'bold', { start: 6, end: 11 })
  assert.equal(result.mode, 'applied')
  assert.equal(result.replacement, '**world**')
  assert.equal(result.detectStart, 6)
  assert.equal(result.detectEnd, 11)
  assert.equal(applyResult('hello world', result), 'hello **world**')

  result = format('hello **world**', 'bold', { start: 8, end: 13 })
  assert.equal(result.mode, 'removed')
  assert.equal(result.replacement, 'world')
  assert.equal(result.detectStart, 6)
  assert.equal(result.detectEnd, 15)
  assert.equal(applyResult('hello **world**', result), 'hello world')

  result = format('*hello*', 'bold', { start: 1, end: 6 })
  assert.equal(result.replacement, '**hello**')
  assert.equal(applyResult('*hello*', result), '***hello***')

  result = format('***hello***', 'bold', { start: 3, end: 8 })
  assert.equal(result.mode, 'removed')
  assert.equal(applyResult('***hello***', result), '*hello*')

  result = format('**hello**', 'italic', { start: 2, end: 7 })
  assert.equal(result.replacement, '*hello*')
  assert.equal(applyResult('**hello**', result), '***hello***')

  result = format('***hello***', 'italic', { start: 3, end: 8 })
  assert.equal(result.mode, 'removed')
  assert.equal(applyResult('***hello***', result), '**hello**')
})

test('selecting the whole wrapped token toggles emphasis off', () => {
  let result = format('**hello**', 'bold', { start: 0, end: 9 })
  assert.equal(result.mode, 'removed')
  assert.equal(applyResult('**hello**', result), 'hello')

  result = format('**hello**', 'italic', { start: 0, end: 9 })
  assert.equal(result.mode, 'applied')
  assert.equal(applyResult('**hello**', result), '***hello***')

  result = format('*hello*', 'bold', { start: 0, end: 7 })
  assert.equal(result.mode, 'applied')
  assert.equal(applyResult('*hello*', result), '***hello***')
})

test('surrounding whitespace stays outside inline markers', () => {
  const result = format('say hello now', 'italic', { start: 3, end: 10 })
  assert.equal(result.replacement, '*hello*')
  assert.equal(result.detectStart, 4)
  assert.equal(result.detectEnd, 9)
  assert.equal(applyResult('say hello now', result), 'say *hello* now')
})

test('strikethrough wraps and unwraps', () => {
  let result = format('old value', 'strike', { start: 0, end: 3 })
  assert.equal(result.replacement, '~~old~~')
  assert.equal(applyResult('old value', result), '~~old~~ value')

  result = format('~~old~~ value', 'strike', { start: 2, end: 5 })
  assert.equal(result.mode, 'removed')
  assert.equal(applyResult('~~old~~ value', result), 'old value')

  result = format('~~old~~ value', 'strike', { start: 0, end: 7 })
  assert.equal(result.mode, 'removed')
  assert.equal(applyResult('~~old~~ value', result), 'old value')
})

test('inline code uses a safe fence and toggles it off', () => {
  let result = format('run npm test now', 'inlineCode', { start: 4, end: 12 })
  assert.equal(result.replacement, '`npm test`')
  assert.equal(applyResult('run npm test now', result), 'run `npm test` now')

  result = format('run `npm test` now', 'inlineCode', { start: 5, end: 13 })
  assert.equal(result.mode, 'removed')
  assert.equal(applyResult('run `npm test` now', result), 'run npm test now')

  result = format('a`b', 'inlineCode', { start: 0, end: 3 })
  assert.equal(result.replacement, '``a`b``')
  const wrapped = applyResult('a`b', result)
  assert.equal(wrapped, '``a`b``')
  result = format(wrapped, 'inlineCode', { start: 0, end: wrapped.length })
  assert.equal(result.mode, 'removed')
  assert.equal(applyResult(wrapped, result), 'a`b')
})

test('inline formatting rejects empty or unusable selections', () => {
  assert.equal(format('hello', 'bold', { start: 2, end: 2 }).reason, 'selection')
  assert.equal(format('   ', 'bold', { start: 0, end: 3 }).reason, 'empty')
  assert.equal(format('a\nb', 'inlineCode', { start: 0, end: 3 }).reason, 'singleLine')
})

test('XML tag names accept common XML forms and reject unsafe names', () => {
  assert.equal(core.normalizeXmlTagName('mark'), 'mark')
  assert.equal(core.normalizeXmlTagName('  <note>  '), 'note')
  assert.equal(core.normalizeXmlTagName('ns:item'), 'ns:item')
  assert.equal(core.normalizeXmlTagName('_x-1.a'), '_x-1.a')
  assert.equal(core.normalizeXmlTagName('中文标签'), '中文标签')
  assert.equal(core.normalizeXmlTagName(''), '')
  assert.equal(core.normalizeXmlTagName('   '), '')
  assert.equal(core.normalizeXmlTagName('1tag'), null)
  assert.equal(core.normalizeXmlTagName('tag name'), null)
  assert.equal(core.normalizeXmlTagName('tag>'), null)
  assert.equal(core.normalizeXmlTagName('<tag attr>'), null)
  assert.equal(core.normalizeXmlTagName('</tag>'), null)
  assert.equal(core.normalizeXmlTagName(null), null)
})

test('XML tag wrapping keeps outer whitespace outside the tags', () => {
  const result = core.computeXmlTagFormat('say hello now', [], { start: 3, end: 10 }, 'mark')
  assert.equal(result.ok, true)
  assert.equal(result.action, 'xmlTag')
  assert.equal(result.mode, 'applied')
  assert.equal(result.tag, 'mark')
  assert.equal(result.replacement, '<mark>hello</mark>')
  assert.equal(result.detectStart, 4)
  assert.equal(result.detectEnd, 9)
  assert.equal(applyResult('say hello now', result), 'say <mark>hello</mark> now')

  const nameWithBrackets = core.computeXmlTagFormat('hello', [], { start: 0, end: 5 }, ' <note> ')
  assert.equal(nameWithBrackets.replacement, '<note>hello</note>')
  assert.equal(nameWithBrackets.tag, 'note')
})

test('XML tag formatting toggles off whether the tags are inside or around the selection', () => {
  let result = core.computeXmlTagFormat('<mark>hello</mark>', [], { start: 0, end: 18 }, 'mark')
  assert.equal(result.ok, true)
  assert.equal(result.mode, 'removed')
  assert.equal(result.tag, 'mark')
  assert.equal(applyResult('<mark>hello</mark>', result), 'hello')

  result = core.computeXmlTagFormat('<mark>hello</mark>', [], { start: 6, end: 11 }, 'mark')
  assert.equal(result.mode, 'removed')
  assert.equal(result.replacement, 'hello')
  assert.equal(result.detectStart, 0)
  assert.equal(result.detectEnd, 18)
  assert.equal(applyResult('<mark>hello</mark>', result), 'hello')

  // Only the matching tag is toggled; different tags wrap again.
  result = core.computeXmlTagFormat('<note>hello</note>', [], { start: 6, end: 11 }, 'mark')
  assert.equal(result.mode, 'applied')
  assert.equal(applyResult('<note>hello</note>', result), '<note><mark>hello</mark></note>')
})

test('XML tag formatting reports missing, invalid, empty, and blocked input', () => {
  assert.equal(core.computeXmlTagFormat('hello', [], { start: 0, end: 5 }, '').reason, 'tagRequired')
  assert.equal(core.computeXmlTagFormat('hello', [], { start: 0, end: 5 }, '   ').reason, 'tagRequired')
  assert.equal(core.computeXmlTagFormat('hello', [], { start: 0, end: 5 }, 'bad tag').reason, 'tagInvalid')
  assert.equal(core.computeXmlTagFormat('hello', [], { start: 2, end: 2 }, 'mark').reason, 'selection')
  assert.equal(core.computeXmlTagFormat('   ', [], { start: 0, end: 3 }, 'mark').reason, 'empty')

  const draft = 'hi [file] next'
  const occurrences = [{ offset: 3, length: 6 }]
  assert.equal(core.computeXmlTagFormat(draft, occurrences, { start: 3, end: 4 }, 'mark').reason, 'blocked')
  const result = core.computeXmlTagFormat(draft, occurrences, { start: 5, end: 9 }, 'tag')
  assert.equal(result.ok, true)
  assert.equal(result.replacement, '<tag>next</tag>')
  assert.equal(result.detectStart, 5)
  assert.equal(result.detectEnd, 9)
})

test('format panel exposes the XML tag button alongside the existing block formats', () => {
  assert.equal(core.BLOCK_BUTTONS.includes('xmlTag'), true)
  assert.equal(core.BLOCK_BUTTONS.length, 6)
  assert.equal(core.BLOCK_BUTTONS.filter(item => item === 'xmlTag').length, 1)
})

test('headings and quotes add, normalize, and remove line prefixes', () => {
  let result = format('hello', 'heading', { start: 2, end: 2 })
  assert.equal(result.replacement, '## hello')
  assert.equal(result.mode, 'applied')
  assert.equal(applyResult('hello', result), '## hello')

  result = format('## hello', 'heading', { start: 4, end: 4 })
  assert.equal(result.mode, 'removed')
  assert.equal(applyResult('## hello', result), 'hello')

  result = format('# hello', 'heading', { start: 0, end: 0 })
  assert.equal(result.replacement, '## hello')
  assert.equal(applyResult('# hello', result), '## hello')

  result = format('', 'heading', { start: 0, end: 0 })
  assert.equal(result.replacement, '## ')

  result = format('a\n\nb', 'heading', { start: 0, end: 4 })
  assert.equal(result.replacement, '## a\n\n## b')

  result = format('one\ntwo', 'quote', { start: 0, end: 7 })
  assert.equal(result.replacement, '> one\n> two')
  assert.equal(result.mode, 'applied')

  result = format('> one\n> two', 'quote', { start: 0, end: 11 })
  assert.equal(result.replacement, 'one\ntwo')
  assert.equal(result.mode, 'removed')

  result = format('one\ntwo', 'quote', { start: 5, end: 5 })
  assert.equal(result.replacement, '> two')
})

test('heading levels 1 through 6 can be chosen, converted, and toggled independently', () => {
  for (const level of [1, 2, 3, 4, 5, 6]) {
    const action = 'heading' + level
    const prefix = '#'.repeat(level)
    let result = format('hello', action, { start: 2, end: 2 })
    assert.equal(result.mode, 'applied')
    assert.equal(result.replacement, prefix + ' hello')
    const applied = applyResult('hello', result)
    result = format(applied, action, { start: 1, end: 1 })
    assert.equal(result.mode, 'removed')
    assert.equal(applyResult(applied, result), 'hello')
  }

  let result = format('## hello', 'heading3', { start: 0, end: 0 })
  assert.equal(result.mode, 'applied')
  assert.equal(applyResult('## hello', result), '### hello')
  result = format('#### hello', 'heading3', { start: 2, end: 2 })
  assert.equal(applyResult('#### hello', result), '### hello')
  assert.equal(format('## hello', 'heading', { start: 2, end: 2 }).mode, 'removed')

  result = format('# a\nplain\n###### c', 'heading4', { start: 0, end: 18 })
  assert.equal(result.replacement, '#### a\n#### plain\n#### c')
})

test('heading level detection reports only a shared active heading level for the selection', () => {
  assert.equal(core.headingLevelAtSelection('hello', [], { start: 0, end: 0 }), null)
  assert.equal(core.headingLevelAtSelection('# hello', [], { start: 2, end: 5 }), 1)
  assert.equal(core.headingLevelAtSelection('### hello', [], { start: 0, end: 0 }), 3)
  assert.equal(core.headingLevelAtSelection('## a\n### b', [], { start: 0, end: 10 }), null)
  assert.equal(core.headingLevelAtSelection('## a\n## b', [], { start: 0, end: 9 }), 2)
  assert.equal(core.headingLevelAtSelection('hello', [], null), null)
})

test('bullet and ordered lists toggle and convert into each other', () => {
  const original = 'one\ntwo\nthree'
  let result = format(original, 'bullet', { start: 0, end: original.length })
  assert.equal(result.replacement, '- one\n- two\n- three')
  let next = applyResult(original, result)

  result = format(next, 'bullet', { start: 0, end: next.length })
  assert.equal(result.mode, 'removed')
  assert.equal(applyResult(next, result), original)

  result = format(original, 'ordered', { start: 0, end: original.length })
  assert.equal(result.replacement, '1. one\n2. two\n3. three')
  next = applyResult(original, result)

  result = format(next, 'bullet', { start: 0, end: next.length })
  assert.equal(result.replacement, '- one\n- two\n- three')

  result = format('- one\n- two', 'ordered', { start: 0, end: 11 })
  assert.equal(result.replacement, '1. one\n2. two')

  result = format('  one\n  two', 'bullet', { start: 0, end: 11 })
  assert.equal(result.replacement, '  - one\n  - two')

  result = format('', 'bullet', { start: 0, end: 0 })
  assert.equal(result.replacement, '- ')
  result = format('', 'ordered', { start: 0, end: 0 })
  assert.equal(result.replacement, '1. ')
})

test('fenced code blocks wrap selected lines and toggle off', () => {
  const original = 'const a = 1\nconst b = 2'
  let result = format(original, 'codeBlock', { start: 0, end: original.length })
  assert.equal(result.replacement, '```\nconst a = 1\nconst b = 2\n```')
  const wrapped = applyResult(original, result)
  assert.equal(wrapped, '```\nconst a = 1\nconst b = 2\n```')

  result = format(wrapped, 'codeBlock', { start: 0, end: wrapped.length })
  assert.equal(result.mode, 'removed')
  assert.equal(applyResult(wrapped, result), original)

  result = format(original, 'codeBlock', { start: 3, end: 14 })
  assert.equal(result.replacement, '```\nconst a = 1\nconst b = 2\n```')

  result = format(original, 'codeBlock', { start: 3, end: 8 })
  assert.equal(result.replacement, '```\nconst a = 1\n```')

  const withNewline = 'before\nafter\n'
  result = format(withNewline, 'codeBlock', { start: 0, end: 7 })
  assert.equal(result.replacement, '```\nbefore\n```')
  assert.equal(format('x', 'codeBlock', { start: 0, end: 0 }).reason, 'selection')
})

test('tilde fences are recognized too', () => {
  const original = '~~~\ncode\n~~~'
  const result = format(original, 'codeBlock', { start: 0, end: original.length })
  assert.equal(result.mode, 'removed')
  assert.equal(applyResult(original, result), 'code')
})

test('formatting refuses selections and lines that contain reference chips', () => {
  const draft = 'hi [file] next'
  const occurrences = [{ offset: 3, length: 6 }]
  assert.equal(format(draft, 'bold', { start: 3, end: 4 }, occurrences).reason, 'blocked')
  assert.equal(format(draft, 'heading', { start: 4, end: 4 }, occurrences).reason, 'blocked')

  let result = format(draft, 'bold', { start: 5, end: 9 }, occurrences)
  assert.equal(result.ok, true)
  assert.equal(result.replacement, '**next**')
  assert.equal(result.detectStart, 5)
  assert.equal(result.detectEnd, 9)

  // A chip on an earlier line does not block a line operation on this line.
  const twoLines = '[file]\nhello'
  result = format(twoLines, 'heading', { start: 2, end: 7 }, [{ offset: 0, length: 6 }])
  assert.equal(result.ok, true)
  assert.equal(result.replacement, '## hello')
  assert.equal(result.detectStart, 2)
  assert.equal(result.detectEnd, 7)
  const detectText = '\uFFFC\nhello'
  assert.equal(replaceRange(detectText, result.detectStart, result.detectEnd, result.replacement), '\uFFFC\n## hello')
})

test('line helpers leave blank selected lines alone and format only non-blank lines', () => {
  const result = format('a\n\nb', 'bullet', { start: 0, end: 4 })
  assert.equal(result.replacement, '- a\n\n- b')
})

test('unknown actions fail without changing anything', () => {
  assert.deepEqual(plain(format('hello', 'underline', { start: 0, end: 5 })), { ok: false, reason: 'noop' })
})

test('preset normalizers validate, cap, and de-duplicate stored data', () => {
  assert.equal(core.normalizePreset(null), null)
  assert.equal(core.normalizePreset({ title: 'x', body: '   ' }), null)
  const normalized = core.normalizePreset({
    id: 'one',
    title: '  Title  ',
    body: 'line 1\r\nline 2',
  })
  assert.equal(normalized.title, 'Title')
  assert.equal(normalized.body, 'line 1\nline 2')

  const long = core.normalizePreset({ title: 'x'.repeat(200), body: 'y'.repeat(20000) })
  assert.equal(long.title.length, core.MAX_TITLE)
  assert.equal(long.body.length, core.MAX_BODY)

  const duplicate = core.normalizePresets([
    { id: 'same', title: 'A', body: 'first' },
    { id: 'same', title: 'B', body: 'second' },
  ])
  assert.equal(duplicate.length, 2)
  assert.notEqual(duplicate[0].id, duplicate[1].id)

  const many = Array.from({ length: core.MAX_PRESETS + 5 }, (_, index) => ({
    id: `id-${index}`,
    title: `Prompt ${index}`,
    body: `Body ${index}`,
  }))
  assert.equal(core.normalizePresets(many).length, core.MAX_PRESETS)
})

test('default presets exist in both locales and end with room for the user text', () => {
  for (const lang of ['zh', 'en']) {
    const t = key => core.STRINGS[lang][key] ?? key
    const presets = core.buildDefaultPresets(t)
    assert.equal(presets.length, core.DEFAULT_SEEDS.length)
    for (const preset of presets) {
      assert.ok(preset.title.trim().length > 0)
      assert.ok(preset.body.trim().length > 0)
      assert.ok(preset.body.endsWith('\n\n'))
    }
  }
  const zh = core.buildDefaultPresets(key => core.STRINGS.zh[key] ?? key)
  const en = core.buildDefaultPresets(key => core.STRINGS.en[key] ?? key)
  assert.notEqual(zh[0].title, en[0].title)
})

test('draft backups round-trip per session and are removed when empty', () => {
  const storage = memoryStorage()
  assert.equal(core.writeDraftBackup('session-a', '写了一半的提示词', storage), true)
  assert.equal(core.readDraftBackup('session-a', storage), '写了一半的提示词')
  assert.equal(core.readDraftBackup('session-b', storage), null)
  assert.equal(storage.getItem(core.DRAFT_BACKUP_PREFIX + 'session-a'), storage.getItem(core.draftBackupKey('session-a')))

  const stored = JSON.parse(storage.getItem(core.draftBackupKey('session-a')))
  assert.equal(stored.version, 1)
  assert.equal(stored.text, '写了一半的提示词')
  assert.equal(typeof stored.savedAt, 'number')

  assert.equal(core.writeDraftBackup('session-a', '', storage), true)
  assert.equal(core.readDraftBackup('session-a', storage), null)
  assert.equal(storage.getItem(core.draftBackupKey('session-a')), null)

  // Session ids are encoded so unusual ids cannot collide with the key prefix.
  assert.equal(core.writeDraftBackup('a b/c', 'kept', storage), true)
  assert.equal(core.draftBackupKey('a b/c'), core.DRAFT_BACKUP_PREFIX + 'a%20b%2Fc')
  assert.equal(core.readDraftBackup('a b/c', storage), 'kept')
  assert.equal(core.writeDraftBackup('a b/c', '', storage), true)
})

test('draft backups reject corrupted data and unavailable storage without throwing', () => {
  const storage = memoryStorage()
  storage.setItem(core.draftBackupKey('bad-json'), '{oops')
  assert.equal(core.readDraftBackup('bad-json', storage), null)
  storage.setItem(core.draftBackupKey('bad-version'), JSON.stringify({ version: 2, text: 'old' }))
  assert.equal(core.readDraftBackup('bad-version', storage), null)
  storage.setItem(core.draftBackupKey('empty'), JSON.stringify({ version: 1, text: '' }))
  assert.equal(core.readDraftBackup('empty', storage), null)
  storage.setItem(core.draftBackupKey('old'), JSON.stringify({ version: 1, text: 'plain string format still allowed' }))
  assert.equal(core.readDraftBackup('old', storage), 'plain string format still allowed')
  assert.equal(core.readDraftBackup('', storage), null)
  assert.equal(core.writeDraftBackup('', 'text', storage), false)
  assert.equal(core.clearDraftBackup('', storage), false)
  assert.equal(core.readDraftBackup('session-a', null), null)
  assert.equal(core.writeDraftBackup('session-a', 'text', null), false)
  assert.equal(core.clearDraftBackup('session-a', null), false)

  const throwing = {
    getItem() { throw new Error('denied') },
    setItem() { throw new Error('denied') },
    removeItem() { throw new Error('denied') },
  }
  assert.equal(core.readDraftBackup('session-a', throwing), null)
  assert.equal(core.writeDraftBackup('session-a', 'text', throwing), false)
  assert.equal(core.clearDraftBackup('session-a', throwing), false)
})

test('prompt libraries export as versioned JSON and round-trip through import', () => {
  const presets = [
    { id: 'p1', title: '润色周报', body: '请润色下面这段周报：\n\n' },
    { id: 'p2', title: 'Code review', body: 'Review this code carefully:\n\n' },
  ]
  const raw = core.buildPromptExport(presets, new Date('2026-12-27T00:00:00.000Z'))
  const exported = JSON.parse(raw)
  assert.equal(exported.format, core.PROMPT_EXPORT_FORMAT)
  assert.equal(exported.version, 1)
  assert.equal(exported.exportedAt, '2026-12-27T00:00:00.000Z')
  assert.equal(exported.prompts.length, 2)
  assert.deepEqual(plain(exported.prompts[0]), { title: '润色周报', body: '请润色下面这段周报：\n\n' })

  const parsed = core.parsePromptImport(raw)
  assert.equal(parsed.ok, true)
  assert.equal(parsed.prompts.length, 2)
  assert.equal(parsed.prompts[0].title, '润色周报')
  assert.notEqual(parsed.prompts[0].id, 'p1')

  const rawArray = JSON.stringify([{ title: 'From an array', body: 'Body' }])
  const arrayParsed = core.parsePromptImport(rawArray)
  assert.equal(arrayParsed.ok, true)
  assert.equal(arrayParsed.prompts[0].title, 'From an array')
})

test('prompt imports reject invalid files and ignore malformed prompt entries', () => {
  assert.equal(core.parsePromptImport('not json').reason, 'invalid')
  assert.equal(core.parsePromptImport(JSON.stringify({ format: 'other', prompts: [] })).reason, 'invalid')
  assert.equal(core.parsePromptImport(JSON.stringify({ format: core.PROMPT_EXPORT_FORMAT, version: 2, prompts: [] })).reason, 'invalid')
  assert.equal(core.parsePromptImport(JSON.stringify({ format: core.PROMPT_EXPORT_FORMAT, version: 1, prompts: [] })).reason, 'empty')
  const partial = core.parsePromptImport(JSON.stringify({
    format: core.PROMPT_EXPORT_FORMAT,
    version: 1,
    prompts: [{ title: 'Good', body: 'Keep me' }, null, { title: 'Blank', body: '  ' }, { title: 123, body: 'Number title' }],
  }))
  assert.equal(partial.ok, true)
  assert.equal(partial.prompts.length, 2)
  assert.equal(partial.prompts[0].title, 'Good')
  assert.equal(partial.prompts[1].title, 'Number title')
})

test('imported prompts are merged without overwriting or duplicating existing prompts', () => {
  const existing = [{ id: 'existing-1', title: '润色', body: 'Do it well' }]
  const imported = [
    { title: '润色', body: 'Do it well' },
    { title: 'New one', body: 'Fresh body' },
    { title: 'New one', body: 'Fresh body' },
  ]
  const merged = core.mergeImportedPresets(existing, imported)
  assert.equal(merged.added, 1)
  assert.equal(merged.duplicates, 2)
  assert.equal(merged.skippedOverLimit, 0)
  assert.equal(merged.presets.length, 2)
  assert.equal(merged.presets[0].title, 'New one')
  assert.equal(merged.presets[1].id, 'existing-1')
  assert.notEqual(merged.presets[0].id, undefined)
})

test('prompt merging respects the 100-prompt limit and reports skipped entries', () => {
  const existing = Array.from({ length: core.MAX_PRESETS - 1 }, (_, index) => ({
    id: `existing-${index}`, title: `Existing ${index}`, body: `Body ${index}`,
  }))
  const imported = [
    { title: 'Fits', body: 'Yes' },
    { title: 'Overflow A', body: 'No' },
    { title: 'Overflow B', body: 'No' },
  ]
  const merged = core.mergeImportedPresets(existing, imported)
  assert.equal(merged.added, 1)
  assert.equal(merged.skippedOverLimit, 2)
  assert.equal(merged.presets.length, core.MAX_PRESETS)
  assert.equal(merged.presets[0].title, 'Fits')
  assert.equal(merged.presets.some(preset => preset.title === 'Overflow A'), false)
})

test('a maximal exported prompt library still fits the import size limit and round-trips', () => {
  const body = '字'.repeat(core.MAX_BODY)
  const presets = Array.from({ length: core.MAX_PRESETS }, (_, index) => ({
    id: `max-${index}`, title: `Maximal prompt ${index}`, body,
  }))
  const raw = core.buildPromptExport(presets)
  assert.ok(Buffer.byteLength(raw, 'utf8') < core.PROMPT_IMPORT_MAX_BYTES, 'worst-case export must fit the import limit')
  const parsed = core.parsePromptImport(raw)
  assert.equal(parsed.ok, true)
  assert.equal(parsed.prompts.length, core.MAX_PRESETS)
  assert.equal(parsed.prompts[0].body.length, core.MAX_BODY)
})

test('composer height preference is clamped, validated, persisted, and reset', () => {
  const storage = memoryStorage()
  assert.equal(core.readComposerHeight(storage), null)
  assert.equal(core.clampComposerHeight(10, 900), core.COMPOSER_HEIGHT_MIN)
  assert.equal(core.clampComposerHeight(4000, 2000), core.COMPOSER_HEIGHT_MAX)
  assert.equal(core.clampComposerHeight(500, 700), 460)
  assert.equal(core.clampComposerHeight('nonsense', 900), core.COMPOSER_HEIGHT_MIN)

  assert.equal(core.writeComposerHeight(456, storage), true)
  assert.equal(storage.getItem(core.COMPOSER_HEIGHT_KEY), '456')
  assert.equal(core.readComposerHeight(storage), 456)
  storage.setItem(core.COMPOSER_HEIGHT_KEY, '-10')
  assert.equal(core.readComposerHeight(storage), null)
  storage.setItem(core.COMPOSER_HEIGHT_KEY, '9999')
  assert.equal(core.readComposerHeight(storage), null)
  core.writeComposerHeight(640, storage)
  assert.equal(core.readComposerHeight(storage), 640)
  assert.equal(core.clearComposerHeight(storage), true)
  assert.equal(core.readComposerHeight(storage), null)

  assert.equal(core.readComposerHeight(null), null)
  assert.equal(core.writeComposerHeight(300, null), false)
  assert.equal(core.clearComposerHeight(null), false)
})

test('prompt inbox bookkeeping uses compact stable hashes and keeps earlier entries', () => {
  const first = core.inboxPromptHash({ title: '摘要', body: '正文' })
  const second = core.inboxPromptHash({ title: '摘要', body: '另一个正文' })
  assert.match(first, /^[0-9a-f]{16}$/u)
  assert.equal(first, core.inboxPromptHash({ title: '摘要', body: '正文' }))
  assert.notEqual(first, second)

  const storage = memoryStorage()
  assert.equal(core.readPromptInboxSeen(storage).size, 0)
  assert.equal(core.rememberPromptInboxSeen(['a\u0000one', 'b\u0000two'], storage), true)
  let seen = core.readPromptInboxSeen(storage)
  assert.equal(seen.has('a\u0000one'), true)
  assert.equal(seen.has('b\u0000two'), true)
  core.rememberPromptInboxSeen(['a\u0000one'], storage)
  seen = core.readPromptInboxSeen(storage)
  assert.equal(seen.size, 2)
  const many = Array.from({ length: 500 }, (_, index) => `key\u0000${index}`)
  core.rememberPromptInboxSeen(many, storage)
  seen = core.readPromptInboxSeen(storage)
  assert.equal(seen.size, 502)
  assert.equal(seen.has('key\u0000' + (many.length - 1)), true)
  assert.equal(seen.has('a\u0000one'), true)
  storage.setItem(core.PROMPT_INBOX_SEEN_KEY, '{broken')
  assert.equal(core.readPromptInboxSeen(storage).size, 0)
  assert.equal(core.rememberPromptInboxSeen(['x'], null), false)
})

test('the shared store defaults to Enter-newline and persists changes', () => {
  const storage = memoryStorage()
  const store = core.createEnhancerStore(storage)
  assert.equal(store.getSnapshot().sendMode, 'newline')
  assert.equal(store.getSnapshot().presets, null)
  assert.equal(store.getSnapshot().sendPersisted, true)
  assert.equal(store.getSnapshot().presetsPersisted, true)

  let notifications = 0
  const unsubscribe = store.subscribe(() => { notifications += 1 })
  assert.equal(store.setSendMode('send'), true)
  assert.equal(store.getSnapshot().sendMode, 'send')
  assert.equal(storage.getItem(core.STORAGE_SEND_MODE), 'send')
  assert.equal(store.setSendMode('invalid'), false)
  assert.equal(notifications, 1)

  const presets = [{ id: 'p1', title: 'Hello', body: 'World\n\n' }]
  assert.equal(store.replacePresets(presets), true)
  assert.deepEqual(plain(store.getSnapshot().presets), presets)
  assert.equal(notifications, 2)
  unsubscribe()

  const reopened = core.createEnhancerStore(storage)
  assert.equal(reopened.getSnapshot().sendMode, 'send')
  assert.deepEqual(plain(reopened.getSnapshot().presets), presets)
})

test('the shared UI store tracks draft backup notices without duplicate notifications', () => {
  const store = core.createEnhancerStore(memoryStorage())
  assert.deepEqual(plain(store.getSnapshot().draftStatus), {})
  let notifications = 0
  store.subscribe(() => { notifications += 1 })
  store.setDraftStatus('session-a', { kind: 'conflict', backupText: 'older local text' })
  store.setDraftStatus('session-a', { kind: 'conflict', backupText: 'older local text' })
  assert.equal(notifications, 1)
  assert.deepEqual(plain(store.getSnapshot().draftStatus['session-a']), { kind: 'conflict', backupText: 'older local text' })
  store.setDraftStatus('session-b', { kind: 'unavailable' })
  assert.equal(notifications, 2)
  assert.equal(store.getSnapshot().draftStatus['session-b'].kind, 'unavailable')
  store.setDraftStatus('session-a', null)
  store.setDraftStatus('session-a', null)
  assert.equal(notifications, 3)
  assert.equal('session-a' in store.getSnapshot().draftStatus, false)
  assert.equal('session-b' in store.getSnapshot().draftStatus, true)
})

test('stored corrupt data falls back while real write failures stay in memory with a warning', () => {
  const corrupt = memoryStorage({
    [core.STORAGE_SEND_MODE]: 'not-a-mode',
    [core.STORAGE_PRESETS]: '{oops',
  })
  const fallback = core.createEnhancerStore(corrupt)
  assert.equal(fallback.getSnapshot().sendMode, 'newline')
  assert.equal(fallback.getSnapshot().presets, null)
  assert.equal(fallback.getSnapshot().presetsPersisted, true)

  const throwing = {
    getItem() { throw new Error('denied') },
    setItem() { throw new Error('denied') },
  }
  const store = core.createEnhancerStore(throwing)
  assert.equal(store.getSnapshot().sendMode, 'newline')
  assert.equal(store.getSnapshot().presets, null)
  assert.equal(store.getSnapshot().sendPersisted, false)
  assert.equal(store.getSnapshot().presetsPersisted, false)
  assert.equal(store.setSendMode('send'), false)
  assert.equal(store.getSnapshot().sendMode, 'send')
  assert.equal(store.getSnapshot().sendPersisted, false)
  assert.equal(store.replacePresets([{ title: 'A', body: 'B' }]), false)
  assert.equal(store.getSnapshot().presets.length, 1)
  assert.equal(store.getSnapshot().presetsPersisted, false)

  const memoryOnly = core.createEnhancerStore(null)
  assert.equal(memoryOnly.getSnapshot().sendPersisted, false)
  assert.equal(memoryOnly.setSendMode('send'), false)
  assert.equal(memoryOnly.getSnapshot().sendMode, 'send')
})

test('loading the plugin with missing storage does not throw', () => {
  sandbox.window = { __ModuleLoader__: { load() {} } }
  const ctx = {
    effect(effect) { return effect() },
    locale: {
      register() { return () => {} },
      bind() { return key => key },
    },
    contextMenus: {
      register() { return () => {} },
    },
    inject() {
      return () => {}
    },
    slots: {
      inject(_name, callback) { return callback() },
      register() { return () => {} },
    },
  }
  assert.doesNotThrow(() => plugin.apply(ctx))
})
