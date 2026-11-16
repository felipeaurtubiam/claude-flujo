import { test, expect } from 'claude-code/testing'
import { chip } from './register'

test('chip resolves opusplan by mode and names plain models', () => {
  expect(chip('plan', 'opusplan')).toBe('📋 Plan · Opus (opusplan)')
  expect(chip('auto', 'opusplan')).toBe('⚡ Auto · Sonnet (opusplan)')
  expect(chip('default', 'claude-opus-5-5')).toBe('⚡ Normal · Opus')
  expect(chip('acceptEdits', 'sonnet')).toBe('⚡ Editar auto · Sonnet')
  expect(chip('weird', 'x-model')).toBe('⚡ weird · x-model')
  expect(chip('auto', 'sonnet', 'medium')).toBe('⚡ Auto · Sonnet · medio')
  expect(chip('plan', 'opusplan', 'xhigh')).toBe('📋 Plan · Opus (opusplan) · muy alto')
})
