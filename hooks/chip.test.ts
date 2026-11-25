import { test, expect } from 'claude-code/testing'
import { chip, stripPick } from './register'

test('stripPick drops a previous pick or command but keeps a leading path', () => {
  expect(stripPick('/archify erd mis tablas')).toBe('mis tablas')
  expect(stripPick('/agent-skills:a11y la home')).toBe('la home')
  expect(stripPick('/qa-web')).toBe('')
  expect(stripPick('/otro hola')).toBe('hola')
  expect(stripPick('/home/u/sitio/index.html revisa')).toBe('/home/u/sitio/index.html revisa')
  expect(stripPick('/qa-web /home/u/a.html')).toBe('/home/u/a.html')
  expect(stripPick('arregla esto')).toBe('arregla esto')
})

test('chip resolves opusplan by mode and names plain models', () => {
  expect(chip('plan', 'opusplan')).toBe('📋 Plan · Opus (opusplan)')
  expect(chip('auto', 'opusplan')).toBe('⚡ Auto · Sonnet (opusplan)')
  expect(chip('default', 'claude-opus-5-5')).toBe('⚡ Normal · Opus')
  expect(chip('acceptEdits', 'sonnet')).toBe('⚡ Editar auto · Sonnet')
  expect(chip('weird', 'x-model')).toBe('⚡ weird · x-model')
  expect(chip('auto', 'sonnet', 'medium')).toBe('⚡ Auto · Sonnet · medio')
  expect(chip('plan', 'opusplan', 'xhigh')).toBe('📋 Plan · Opus (opusplan) · muy alto')
})
