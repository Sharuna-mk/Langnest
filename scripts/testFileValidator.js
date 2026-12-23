// Run with: npm run test:file-validator
const test = require('node:test')
const assert = require('node:assert')
const { validateFile, validateSnippet, getCategory, SIZE_LIMITS } = require('../utils/fileValidator')

const MB = 1024 * 1024
const check = (originalname, mimetype, size = 1024) => validateFile({ originalname, mimetype, size })

test('accepts every allowed type', () => {
  const good = [
    ['a.jpg', 'image/jpeg'], ['a.jpeg', 'image/jpeg'], ['a.png', 'image/png'],
    ['a.webp', 'image/webp'], ['a.gif', 'image/gif'],
    ['a.mp4', 'video/mp4'], ['a.webm', 'video/webm'], ['a.mov', 'video/quicktime'],
    ['a.pdf', 'application/pdf'], ['a.txt', 'text/plain'],
    ['a.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    ['a.js', 'text/javascript'], ['a.py', 'text/x-python'], ['a.json', 'application/json'],
    ['a.md', 'text/markdown'], ['a.tsx', 'text/plain']
  ]
  good.forEach(([name, mime]) => assert.strictEqual(check(name, mime).ok, true, name))
})

test('reports the right category', () => {
  assert.strictEqual(getCategory('x.gif'), 'image')
  assert.strictEqual(getCategory('x.mov'), 'video')
  assert.strictEqual(getCategory('x.pdf'), 'document')
  assert.strictEqual(getCategory('x.cpp'), 'code')
  assert.strictEqual(getCategory('x.zip'), null)
})

test('rejects executables and unknown types', () => {
  ;['a.exe', 'a.bat', 'a.sh', 'a.dll'].forEach((name) =>
    assert.strictEqual(check(name, 'application/octet-stream').ok, false, name))
  assert.strictEqual(check('a.zip', 'application/zip').ok, false)
  assert.strictEqual(check('a.svg', 'image/svg+xml').ok, false)
})

test('rejects an extension that does not match the MIME type', () => {
  assert.strictEqual(check('photo.png', 'application/pdf').ok, false)
  assert.strictEqual(check('movie.mp4', 'image/png').ok, false)
  assert.strictEqual(check('notes.pdf', '').ok, false)
})

test('code files may arrive with a blank or generic type', () => {
  assert.strictEqual(check('main.py', '').ok, true)
  assert.strictEqual(check('main.cpp', 'application/octet-stream').ok, true)
})

test('enforces the size limit per type', () => {
  assert.strictEqual(check('a.png', 'image/png', 5 * MB).ok, true)
  assert.strictEqual(check('a.png', 'image/png', 5 * MB + 1).ok, false)
  assert.strictEqual(check('a.gif', 'image/gif', 10 * MB).ok, true)
  assert.strictEqual(check('a.gif', 'image/gif', 10 * MB + 1).ok, false)
  assert.strictEqual(check('a.pdf', 'application/pdf', 10 * MB + 1).ok, false)
  assert.strictEqual(check('a.mp4', 'video/mp4', 50 * MB).ok, true)
  assert.strictEqual(check('a.mp4', 'video/mp4', 50 * MB + 1).ok, false)
  assert.strictEqual(check('a.js', 'text/javascript', MB + 1).ok, false)
  assert.strictEqual(SIZE_LIMITS.code, MB)
})

test('validates pasted snippets', () => {
  assert.strictEqual(validateSnippet({ language: 'js', content: 'let a = 1' }).ok, true)
  assert.strictEqual(validateSnippet({ language: 'js', content: '   ' }).ok, false)
  assert.strictEqual(validateSnippet({ language: 'js' }).ok, false)
  assert.strictEqual(validateSnippet({ language: 'js', content: 'x'.repeat(MB + 1) }).ok, false)
})
