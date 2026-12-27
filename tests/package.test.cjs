const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const ROOT = path.join(__dirname, '..')

function read(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), 'utf8')
}

test('package manifest is a runnable DSH bundle with complete display exports', () => {
  const manifest = JSON.parse(read('package.json'))
  assert.equal(manifest.name, 'dsh-composer-studio')
  assert.equal(manifest.private, undefined)
  assert.equal(manifest.license, 'MIT')
  assert.equal(manifest.type, 'module')
  assert.equal(manifest.engines.dsh, '^0.3.0-rc.5')
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.equal(manifest.dsh.client.immediately, true)
  assert.ok(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-conversation'))
  assert.ok(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-locale'))
  for (const target of ['.', './client', './locale/*.json', './icon']) {
    assert.ok(manifest.exports[target], `missing export ${target}`)
  }
  for (const file of manifest.files) {
    if (file.includes('*')) continue
    assert.ok(fs.existsSync(path.join(ROOT, file)), `missing files entry ${file}`)
  }
  assert.ok(fs.existsSync(path.join(ROOT, 'client.js')))
  assert.ok(fs.existsSync(path.join(ROOT, 'locale', 'en.json')))
  assert.ok(fs.existsSync(path.join(ROOT, 'locale', 'zh.json')))
  assert.ok(fs.statSync(path.join(ROOT, 'icon.svg')).size < 256 * 1024)
})

test('locale metadata describes both the capability and its usage', () => {
  for (const lang of ['en', 'zh']) {
    const data = JSON.parse(read(`locale/${lang}.json`))
    assert.equal(typeof data.meta.title, 'string')
    assert.ok(data.meta.title.length > 2)
    assert.ok(data.meta.description.length > 60)
    assert.equal('detail' in data.meta, false, 'no feature document is declared when none is shipped')
  }
  const zh = JSON.parse(read('locale/zh.json'))
  assert.match(zh.meta.description, /Enter/u)
  assert.match(zh.meta.description, /提示词/u)
})

test('bundle patch inserts the package-root plugin once', () => {
  const patch = read('cordis.patch.yml')
  assert.match(patch, /^- insert:/m)
  assert.match(patch, /id: composer-studio/m)
  assert.match(patch, /name: 'dsh-composer-studio'/m)
  assert.equal((patch.match(/name: 'dsh-composer-studio'/g) || []).length, 1)
})

test('client UI styles only use declared theme color tokens and local classes', () => {
  const source = read('client.js')
  const cssMatch = source.match(/const STYLE = `([\s\S]*?)`\n\n    return \{/)
  assert.ok(cssMatch, 'STYLE constant found')
  const css = cssMatch[1]
  assert.equal(/#[0-9a-f]{3,8}\b/i.test(css), false, 'no literal hex colors in UI CSS')
  assert.equal(/\brgba?\(/i.test(css), false, 'no literal rgb colors in UI CSS')
  assert.equal(/\bhsla?\(/i.test(css), false, 'no literal hsl colors in UI CSS')
  const allowedColors = [
    '--dsw-alias-bg-base',
    '--dsw-alias-bg-layer-1',
    '--dsw-alias-bg-layer-2',
    '--dsw-alias-bg-overlay',
    '--dsw-alias-border-l1',
    '--dsw-alias-border-l2',
    '--dsw-alias-brand-primary',
    '--dsw-alias-label-primary',
    '--dsw-alias-label-secondary',
    '--dsw-alias-state-error-primary',
    '--dsw-alias-state-idle-primary',
    '--dsw-alias-state-success-primary',
    '--dsw-alias-state-warn-primary',
    '--dsw-specific-sidebar-fill',
  ]
  for (const token of allowedColors) {
    assert.ok(token.startsWith('--dsw-alias-') || token === '--dsw-specific-sidebar-fill')
  }
  for (const match of css.matchAll(/var\((--dsw-[a-z0-9-]+)/g)) {
    if (match[1].startsWith('--dsw-alias-')) assert.ok(allowedColors.includes(match[1]), `undeclared color token ${match[1]}`)
  }
  for (const match of source.matchAll(/--dsw-alias-[a-z0-9-]+/g)) {
    assert.ok(allowedColors.includes(match[0]), `unexpected alias token ${match[0]}`)
  }
  assert.match(css, /prefers-reduced-motion/u)
  assert.doesNotMatch(source, /@deepseek-ai\/dsh-client-ui-primitives/u)
  assert.doesNotMatch(source, /document\.body\.append|document\.head\.append/u)
})

test('icon is a small self-contained, original vector asset', () => {
  const icon = read('icon.svg')
  assert.match(icon, /<svg[^>]*width="36"[^>]*height="36"[^>]*viewBox="0 0 36 36"/u)
  assert.match(icon, /<title>Composer Studio<\/title>/u)
  assert.doesNotMatch(icon, /<(script|style|image|foreignObject|text)\b/iu)
  assert.doesNotMatch(icon, /\son[a-z]+\s*=/iu)
  assert.doesNotMatch(icon.replace('xmlns="http://www.w3.org/2000/svg"', ''), /https?:\/\//u)
  assert.doesNotMatch(icon, /<rect[^>]*width="(?:36|100%)"/u, 'no background tile')
  assert.ok(icon.length < 8 * 1024)
})

test('README states the key behaviors and limits without overclaiming cloud sync', () => {
  const readme = read('README.md')
  assert.match(readme, /Enter/u)
  assert.match(readme, /提示词/u)
  assert.match(readme, /浏览器/u)
  assert.match(readme, /暂时/u)
})

test('host half registers a local prompt-summary skill that writes into the studio inbox', async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'index.js')).href + '?host-test=' + Date.now())
  assert.equal(mod.name, 'composer-studio')
  assert.deepEqual(mod.inject, ['skills'])
  const registered = []
  const effects = []
  const ctx = {
    effect(effect) {
      const dispose = effect()
      effects.push(dispose)
      return dispose
    },
    skills: {
      register(skill) {
        registered.push(skill)
        return () => {}
      },
    },
  }
  mod.apply(ctx)
  assert.equal(registered.length, 1)
  const skill = registered[0]
  assert.equal(skill.name, 'composer-prompt-summary')
  assert.equal(skill.invocation.modelInvocable, true)
  assert.equal(skill.invocation.userInvocable, true)
  assert.match(skill.description, /提示词总结/u)
  assert.match(skill.content, /\.composer-studio\/prompts-inbox\.json/u)
  assert.match(skill.content, /dsh-composer-studio\.prompts/u)
  assert.match(skill.content, /\{\{占位符\}\}/u)
  assert.equal(typeof effects[0], 'function')
})
