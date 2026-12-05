import { Settings } from 'lucide-react';

export function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/70">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Settings className="h-5 w-5 text-indigo-400" />
            <span className="font-semibold tracking-tight">Acme Cloud Console</span>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
            Workspace Settings
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
          <h1 className="text-xl font-semibold text-white">Workspace Settings</h1>
          <p className="mt-1 text-sm text-slate-400">
            Configure your workspace identity, webhook delivery, and audit retention policy.
          </p>
          <div className="mt-6 rounded-lg border border-dashed border-slate-700 p-8 text-center text-sm text-slate-400">
            Settings form not yet implemented.
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
