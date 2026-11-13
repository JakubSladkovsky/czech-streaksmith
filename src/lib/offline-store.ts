import { simulate, type DayMap, type DayType } from "./streak";

export interface Settings {
  notify_start: string;
  notify_interval_hours: number;
}
export type Operation =
  | { kind: "upsert"; rows: { date: string; type: DayType }[] }
  | { kind: "delete"; date: string }
  | { kind: "clear" }
  | { kind: "settings"; values: Partial<Settings> };
type Pending = { id: string; operation: Operation };
export interface LocalState {
  days: DayMap;
  settings: Settings;
  pending: Pending[];
  loaded: boolean;
}
export interface Transport {
  read(): Promise<{ days: DayMap; settings: Settings }>;
  write(operation: Operation): Promise<void>;
  freezes(days: DayMap, dates: string[]): Promise<void>;
}
export const STORAGE_KEY = "streakfit-offline-v1";
export const emptyState = (): LocalState => ({
  days: {}, settings: { notify_start: "18:00", notify_interval_hours: 2 }, pending: [], loaded: false,
});

export function applyOperation(state: LocalState, operation: Operation): LocalState {
  const days = { ...state.days };
  let settings = state.settings;
  if (operation.kind === "clear") return { ...state, days: {} };
  if (operation.kind === "delete") delete days[operation.date];
  if (operation.kind === "upsert") for (const row of operation.rows) days[row.date] = row.type;
  if (operation.kind === "settings") settings = { ...settings, ...operation.values };
  return { ...state, days, settings };
}

export function derivedDays(days: DayMap, today: string): DayMap {
  const result: DayMap = {};
  for (const [date, type] of Object.entries(days)) if (type === "workout") result[date] = type;
  for (const date of simulate(result, today).freezeDates) result[date] = "freeze";
  return result;
}

/** Durable write-ahead queue: acknowledge only successful writes, replay in order. */
export class OfflineStore {
  state = emptyState();
  syncing = false;
  error = false;
  private listeners = new Set<() => void>();
  private running: Promise<void> | undefined;

  constructor(
    private storage: Pick<Storage, "getItem" | "setItem">,
    private transport: Transport,
    private online: () => boolean,
    private today: () => string,
  ) {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as LocalState;
      if (!saved || !saved.days || !saved.settings || !Array.isArray(saved.pending))
        throw new Error("Neplatná místní historie. Exportuj zálohu před vymazáním dat prohlížeče.");
      this.state = saved;
    }
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  private emit() { this.listeners.forEach((listener) => listener()); }
  private save(state: LocalState) {
    const next = { ...state, days: derivedDays(state.days, this.today()) };
    // Never report success if storage is full/unavailable.
    this.storage.setItem(STORAGE_KEY, JSON.stringify(next));
    this.state = next;
    this.emit();
  }
  enqueue(operation: Operation) {
    const pending = { id: crypto.randomUUID(), operation };
    this.save({ ...applyOperation(this.state, operation), pending: [...this.state.pending, pending], loaded: true });
    void this.sync();
  }
  sync(): Promise<void> {
    if (this.running) return this.running;
    if (!this.online()) return Promise.resolve();
    this.running = this.run().finally(() => { this.running = undefined; });
    return this.running;
  }
  private async run() {
    this.syncing = true;
    this.error = false;
    this.emit();
    try {
      while (this.state.pending.length && this.online()) {
        const entry = this.state.pending[0];
        if (!entry) break;
        await this.transport.write(entry.operation);
        this.save({ ...this.state, pending: this.state.pending.filter((p) => p.id !== entry.id) });
      }
      if (!this.online()) return;
      const remote = await this.transport.read();
      // A user can write while the read is in flight; retain those changes.
      let next: LocalState = { ...this.state, ...remote, loaded: true };
      for (const entry of next.pending) next = applyOperation(next, entry.operation);
      this.save(next);
      if (!this.state.pending.length) {
        await this.transport.freezes(remote.days, simulate(remote.days, this.today()).freezeDates);
      }
    } catch {
      this.error = this.online();
    } finally {
      this.syncing = false;
      this.emit();
    }
  }
}