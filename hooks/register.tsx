import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

const isBusy = atom({ plugin: 'prompt-master', key: 'isBusy' } as const, false)
const status = atom({ plugin: 'prompt-master', key: 'status' } as const, { mode: 'default', model: '', effort: '' })

const EFFORTS: Record<string, string> = { low: 'bajo', medium: 'medio', high: 'alto', xhigh: 'muy alto', max: 'máx' }

const MODES: Record<string, string> = {
  default: 'Normal', acceptEdits: 'Editar auto', plan: 'Plan', auto: 'Auto', dontAsk: 'Sin preguntar', bypassPermissions: 'Bypass',
}

// opusplan resolves by mode: Opus while planning, Sonnet otherwise.
export function chip(mode: string, model: string, effort = '') {
  const m = model.toLowerCase()
  const name = m.includes('opusplan') ? (mode === 'plan' ? 'Opus' : 'Sonnet') + ' (opusplan)'
    : (['fable', 'opus', 'sonnet', 'haiku'].find(n => m.includes(n)) ?? '').replace(/^./, c => c.toUpperCase()) || model || '?'
  return `${mode === 'plan' ? '📋' : '⚡'} ${MODES[mode] ?? mode} · ${name}` + (effort ? ` · ${EFFORTS[effort] ?? effort}` : '')
}

// shortcut: mode and effort are only known when a prompt is sent or a tool finishes (no live API for mods),
// so a change in the app's pickers shows on the next prompt; effort only arrives with tool hooks.
async function syncStatus($: EngineInterface, mode?: string, effort?: string) {
  const model = await $.session.model()
  await update($, status, s => ({ mode: mode ?? s.mode, model, effort: effort ?? s.effort ?? '' }))
}

// The bar's skill pickers, one per skill: each option's value is what goes after `/` (skill + subcommand).
const SKILLS: { skill: string; options: [string, string][] }[] = [
  {
    skill: 'graphify',
    options: [
      ['graphify', 'build'],
      ['graphify query', 'query'],
      ['graphify path', 'path'],
      ['graphify explain', 'explain'],
      ['graphify add', 'add url'],
      ['graphify --update', 'update'],
      ['graphify --wiki', 'wiki'],
    ],
  },
  {
    skill: 'archify',
    options: [
      ['archify', 'auto'],
      ['archify explainer', 'explainer'],
      ...['architecture', 'workflow', 'sequence', 'dataflow', 'lifecycle', 'erd', 'class', 'tree', 'timeline', 'waterfall'].map((t): [string, string] => [`archify ${t}`, t]),
    ],
  },
  {
    // diagram-design: process/business and branded diagrams; archify keeps code-backed ones.
    skill: 'diagram-design',
    options: [
      ['diagram-design', 'auto'],
      ...['swimlane', 'flowchart', 'gantt', 'user journey', 'org chart', 'process', 'timeline', 'architecture'].map((t): [string, string] => [`diagram-design ${t}`, t]),
      ['diagram-design redraw this drawio file:', 'redraw drawio'],
    ],
  },
  {
    // taste-skill has no subcommands: the picks are the actions its description triggers on.
    skill: 'design-taste-frontend',
    options: ['build', 'redesign', 'restyle', 'polish', 'review'].map((a): [string, string] => [`design-taste-frontend ${a}`, a]),
  },
  {
    // humanizer: pasted text by default; "file" makes it edit a named file in place.
    skill: 'humanizer',
    options: [
      ['humanizer', 'texto'],
      ['humanizer file', 'archivo'],
    ],
  },
  {
    // qa-web: QA of any page (extras/qa-web); the draft names the page, a path or a URL.
    skill: 'qa-web',
    options: [['qa-web', 'revisar página']],
  },
  {
    // agent-skills plugin: its lifecycle commands, in run order; namespaced since /review and /plan clash with built-ins.
    skill: 'agent-skills',
    options: ['spec', 'plan', 'build', 'test', 'review', 'code-simplify', 'ship', 'constraints', 'webperf', 'a11y'].map(
      (c, i): [string, string] => [`agent-skills:${c}`, `${i + 1}. ${c}`],
    ),
  },
]

const SYSTEM = `You rewrite a user's rough prompt for an AI coding assistant into a better prompt.
Keep the user's intent, language and every concrete detail (names, paths, numbers). Do not invent requirements.
Make it clear and specific: state the goal, relevant context, constraints, and what "done" looks like. Fix typos.
Keep it concise; short asks stay short. Reply with ONLY the rewritten prompt, no preamble, no quotes.`

// Rewrites `draft` (or the prompt box when empty) and puts the result back in the box for review.
async function run($: EngineInterface, draft?: string) {
  const text = draft?.trim() || (await $.prompt.read()).text.trim()
  if (!text) return 'Type a rough prompt first.'
  if (await read($, isBusy)) return 'Already rewriting…'

  await update($, isBusy, () => true)
  try {
    const r = await $.model.complete({ model: 'sonnet', system: SYSTEM, prompt: text, maxTokens: 2000, timeoutMs: 60000 })
    if (!r.isAnswered) return `Prompt Master failed: ${r.reason}`
    const filled = await $.prompt.fill({ text: r.text.trim(), mode: 'replace' })
    return filled.isFilled ? 'Rewritten. Review it, then press Enter.' : `Could not write the prompt box (${filled.refusal ?? 'refused'}).`
  } finally {
    await update($, isBusy, () => false)
  }
}

// Drops a previous pick's `/<skill> [subcommand]` (or any leading `/command`) so switching options does not stack them.
// A leading absolute path like `/home/x/a.html` has a second `/`, so it is kept as part of the draft.
export function stripPick(draft: string) {
  const picks = SKILLS.flatMap(s => s.options.map(([v]) => v)).sort((a, b) => b.length - a.length)
  const prev = picks.find(v => draft === `/${v}` || draft.startsWith(`/${v} `))
  return (prev ? draft.slice(prev.length + 1) : draft.replace(/^\/[^\s/]+(?=\s|$)/, '')).trim()
}

// Puts `/<skill> [subcommand] <draft>` in the box so the draft becomes the skill's request; Enter runs it.
async function useSkill($: EngineInterface, skill: string) {
  const draft = stripPick((await $.prompt.read()).text.trim())
  const filled = await $.prompt.fill({ text: `/${skill} ${draft}`.trimEnd() + ' ', mode: 'replace' })
  if (!filled.isFilled) $.ui.toast(`Could not write the prompt box (${filled.refusal ?? 'refused'}).`)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'prompt-master', description: 'Rewrite your rough prompt into a better one' })
    await syncStatus($)
    return next(e)
  })

  // Both carry the session's permission_mode; agent_id marks a subagent's, which is not the session's.
  on('classic.UserPromptSubmit', async ($, e, next) => {
    await syncStatus($, e.permission_mode)
    return next(e)
  })
  on('classic.PostToolUse', async ($, e, next) => {
    if (!e.agent_id) await syncStatus($, e.permission_mode, e.effort?.level)
    return next(e)
  })

  on('command.run', { command: 'prompt-master' }, async ($, e) => ({ text: await run($, e.args) }))

  // Toolbar drawn as a band right above the prompt box.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const { Box, Button, Select, Text } = $.ui.resolve(e)
    const busy = await read($, isBusy)
    const s = await read($, status)

    return (
      <Box flexDirection="column" rowGap={1}>
        <Box key="top" flexDirection="row" alignItems="center" justifyContent="space-between">
          <Button
            key="pm"
            variant="primary"
            label={busy ? '✨ Rewriting…' : '✨ Prompt Master'}
            onPress={async () => {
              if (!busy) $.ui.toast(await run($))
            }}
          />
          <Text key="mode" dimColor>{chip(s.mode, s.model, s.effort)}</Text>
        </Box>
        <Box key="skills" flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={2} rowGap={1}>
        {SKILLS.map(({ skill, options }) => (
          // Own label + no-grow box: VS Code draws a Select's `label` above it and stretches it to fill the row.
          <Box key={`skill-${skill}`} flexDirection="row" alignItems="center" columnGap={1} flexGrow={0} flexShrink={0}>
            <Text dimColor>{`/${skill}`}</Text>
            <Select
              key={`pick-${skill}`}
              options={options.map(([value, label]) => ({ value, label }))}
              onSelect={cmd => useSkill($, cmd)}
            />
          </Box>
        ))}
        </Box>
      </Box>
    )
  })
}
