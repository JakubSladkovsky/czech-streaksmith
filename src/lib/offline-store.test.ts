import { describe, expect, it, vi } from "vitest";
import { OfflineStore, STORAGE_KEY, emptyState, type Transport, type Operation } from "./offline-store";
import { refuseOfflineWorker } from "./service-worker";

function fixture() {
  const map = new Map<string, string>();
  const storage = { getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => { map.set(key, value); } };
  let connected = false;
  const remote = emptyState();
  const transport: Transport = {
    read: vi.fn(async () => ({ days: { ...remote.days }, settings: remote.settings })),
    write: vi.fn(async (op: Operation) => {
      if (op.kind === "upsert") op.rows.forEach((r) => { remote.days[r.date] = r.type; });
      if (op.kind === "delete") delete remote.days[op.date];
      if (op.kind === "clear") remote.days = {};
      if (op.kind === "settings") remote.settings = { ...remote.settings, ...op.values };
    }),
    freezes: vi.fn(async () => {}),
  };
  const create = () => new OfflineStore(storage, transport, () => connected, () => "2026-11-13");
  return { storage, transport, remote, create, connect: () => { connected = true; } };
}

describe("offline-first history", () => {
  it("records a workout immediately without network and restores it after reload", () => {
    const f = fixture();
    f.create().enqueue({ kind: "upsert", rows: [{ date: "2026-11-13", type: "workout" }] });
    const restored = f.create();
    expect(restored.state.days["2026-11-13"]).toBe("workout");
    expect(restored.state.pending).toHaveLength(1);
    expect(f.transport.write).not.toHaveBeenCalled();
  });
  it("automatically sends queued edits once connected and reads the saved workout back", async () => {
    const f = fixture();
    const store = f.create();
    store.enqueue({ kind: "upsert", rows: [{ date: "2026-11-13", type: "workout" }] });
    f.connect();
    await Promise.all([store.sync(), store.sync()]);
    expect(f.transport.write).toHaveBeenCalledTimes(1);
    expect(f.remote.days["2026-11-13"]).toBe("workout");
    expect(store.state.pending).toHaveLength(0);
    expect(f.create().state.days["2026-11-13"]).toBe("workout");
  });
  it("retains failed writes for retry, including after reload", async () => {
    const f = fixture();
    const store = f.create();
    store.enqueue({ kind: "delete", date: "2026-11-12" });
    vi.mocked(f.transport.write).mockRejectedValueOnce(new Error("network"));
    f.connect();
    await store.sync();
    expect(f.create().state.pending).toHaveLength(1);
    await store.sync();
    expect(store.state.pending).toHaveLength(0);
  });
  it("replays undo, clear, import and settings in order", async () => {
    const f = fixture();
    const store = f.create();
    store.enqueue({ kind: "upsert", rows: [{ date: "2026-11-12", type: "workout" }] });
    store.enqueue({ kind: "delete", date: "2026-11-12" });
    store.enqueue({ kind: "clear" });
    store.enqueue({ kind: "upsert", rows: [{ date: "2026-11-13", type: "workout" }] });
    store.enqueue({ kind: "settings", values: { notify_start: "10:00" } });
    f.connect();
    await store.sync();
    expect(f.remote.days).toEqual({ "2026-11-13": "workout" });
    expect(f.remote.settings.notify_start).toBe("10:00");
    expect(store.state.pending).toHaveLength(0);
  });
  it("does not lose an edit made during a remote read", async () => {
    const f = fixture();
    const store = f.create();
    let resolve: ((data: Awaited<ReturnType<Transport["read"]>>) => void) | undefined;
    vi.mocked(f.transport.read).mockImplementationOnce(() => new Promise((done) => { resolve = done; }));
    f.connect();
    const syncing = store.sync();
    store.enqueue({ kind: "upsert", rows: [{ date: "2026-11-13", type: "workout" }] });
    resolve?.({ days: {}, settings: emptyState().settings });
    await syncing;
    expect(store.state.days["2026-11-13"]).toBe("workout");
    expect(store.state.pending).toHaveLength(1);
    await store.sync();
    expect(f.remote.days["2026-11-13"]).toBe("workout");
  });
  it("never reports successful local saving if device storage fails", () => {
    const f = fixture();
    f.storage.setItem = () => { throw new Error("full"); };
    const store = f.create();
    expect(() => store.enqueue({ kind: "clear" })).toThrow("full");
    expect(store.state.pending).toHaveLength(0);
    expect(f.storage.getItem(STORAGE_KEY)).toBeNull();
  });
});

describe("offline worker guard", () => {
  it("allows published domains, not previews, dev, iframe or kill switch", () => {
    expect(refuseOfflineWorker(true, "streakfit.lovable.app", false, "")).toBe(false);
    expect(refuseOfflineWorker(true, "preview-v2--shop.example.com", false, "")).toBe(false);
    for (const host of ["id-preview--abc.lovable.app", "preview-2--abc.lovable.app", "project--abc-dev.lovable.app", "foo.lovableproject.com", "beta.lovable.dev"]) {
      expect(refuseOfflineWorker(true, host, false, "")).toBe(true);
    }
    expect(refuseOfflineWorker(false, "localhost", false, "")).toBe(true);
    expect(refuseOfflineWorker(true, "streakfit.lovable.app", true, "")).toBe(true);
    expect(refuseOfflineWorker(true, "streakfit.lovable.app", false, "?sw=off")).toBe(true);
  });
});