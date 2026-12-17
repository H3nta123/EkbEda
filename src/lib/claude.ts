/** The slice of the Claude artifact runtime (window.claude) this site uses. */
export interface DocSnap<T = unknown> { id: string; exists: boolean; data(): T }
export interface Unsub { (): void }
export interface DocRef<T = unknown> {
  get(): Promise<DocSnap<T>>
  set(data: T): Promise<void>
  delete(): Promise<void>
}
export interface Db {
  doc<T = unknown>(path: string): DocRef<T>
  collection<T = unknown>(path: string): {
    onSnapshot(next: (s: { docs: DocSnap<T>[] }) => void, error?: (e: Error) => void): Unsub
  }
}
export interface ClaudeUser { id(): Promise<string> }
interface Hot { snapshot(f: () => unknown): void; ready?(f: (data: unknown) => void): void; data?: unknown }

declare global {
  interface Window {
    claude?: { use?<N extends 'db' | 'user'>(name: N): Promise<(N extends 'db' ? Db : ClaudeUser) | null>; hot?: Hot }
  }
}

export const hot = () => window.claude?.hot
