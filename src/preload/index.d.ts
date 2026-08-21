import type { KontabApi } from './index'

declare global {
  interface Window {
    api: KontabApi
  }
}
