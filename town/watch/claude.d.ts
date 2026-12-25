/** The parts of the page's host that the watch page uses. */
interface Snapshot { readonly docs: readonly { readonly id: string; data(): Record<string, unknown> | undefined }[] }
interface Collection { doc(id?: string): { readonly id: string; set(data: Record<string, unknown>): Promise<void> }; onSnapshot(next: (snapshot: Snapshot) => void, error?: (problem: { code: string }) => void): () => void }
interface Database { collection(path: string): Collection }
interface Sample { json(input: string, options?: { cache?: false }): Promise<unknown> }
interface Window { claude?: { use(name: "db"): Promise<Database | null>; use(name: "sample"): Promise<Sample | null> } }
