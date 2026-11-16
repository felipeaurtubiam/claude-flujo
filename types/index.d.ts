export type Status = { mode: string; model: string; effort: string }

declare module 'claude-code' {
  interface PluginState {
    'prompt-master': { isBusy: boolean; status: Status }
  }
}
