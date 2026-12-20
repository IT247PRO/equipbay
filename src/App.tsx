import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutGrid, ClipboardList, Truck, Wrench, Users, BarChart3, Settings,
  Search, Pause, Play, Clock, DollarSign, PackageCheck, ArrowDownToLine,
  ArrowUpFromLine, Gauge, MapPin, CalendarClock, X,
} from 'lucide-react';
import YardView, { CameraPreset } from './scene';
import { Machine, MachineStatus, STATUS_META, SEED_MACHINES, SEED_DELIVERIES, CUSTOMERS } from './data';

type View = 'yard' | 'rentals' | 'deliveries' | 'service' | 'customers' | 'reports' | 'settings';
const NAV: { id: View; label: string; icon: React.ElementType }[] = [
  { id: 'yard', label: 'Yard', icon: LayoutGrid },
  { id: 'rentals', label: 'Rentals', icon: ClipboardList },
  { id: 'deliveries', label: 'Deliveries', icon: Truck },
  { id: 'service', label: 'Service', icon: Wrench },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const money = (n: number) => '$' + n.toLocaleString('en-US');

export default function App() {
  const [view, setView] = useState<View>('yard');
  const [machines, setMachines] = useState<Machine[]>(SEED_MACHINES);
  const [selectedId, setSelectedId] = useState<string | null>('EX-204');
  const [filter, setFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [paused, setPaused] = useState(false);
  const [preset, setPreset] = useState<CameraPreset>('overview');
  const [presetNonce, setPresetNonce] = useState(0);
  const [now, setNow] = useState(new Date());
  const [revenue, setRevenue] = useState(3846);
  const [feed, setFeed] = useState<string[]>([
    'BL-410 loaded and checked — ready at Gate 1',
    'EX-219 hydraulic hose replaced, pressure test next',
    'TH-097 delivered to Iowa Ag Builders, Grimes',
  ]);

  // Live clock
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Simulation tick: countdowns, returns, revenue drip
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      setMachines((prev) => {
        let changed = false;
        const next = prev.map((m) => {
          if (m.status === 'rented' && m.dueInMin !== undefined) {
            const left = m.dueInMin - 1;
            changed = true;
            if (left <= 0) {
              setFeed((f) => [`${m.id} returned by ${m.customer ?? 'customer'} — back in spot ${m.spot}`, ...f].slice(0, 6));
              setRevenue((r) => r + m.ratePerDay);
              return { ...m, status: 'available' as MachineStatus, dueInMin: undefined, dueBack: undefined, customer: undefined, jobSite: undefined, note: 'Returned — fuel & damage check queued' };
            }
            return { ...m, dueInMin: left };
          }
          return m;
        });
        return changed ? next : prev;
      });
      setRevenue((r) => r + Math.floor(Math.random() * 9));
    }, 4000);
    return () => clearInterval(id);
  }, [paused]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { available: 0, rented: 0, reserved: 0, service: 0, delivery: 0 };
    machines.forEach((m) => c[m.status]++);
    return c;
  }, [machines]);
  const utilization = Math.round(((counts.rented + counts.reserved + counts.delivery) / machines.length) * 100);
  const dueBack = machines.filter((m) => m.status === 'rented').sort((a, b) => (a.dueInMin ?? 9999) - (b.dueInMin ?? 9999));
  const goingOut = machines.filter((m) => m.status === 'delivery' || m.status === 'reserved');
  const selected = machines.find((m) => m.id === selectedId) ?? null;
  const filtered = machines.filter((m) =>
    (filter === 'all' || m.status === filter) &&
    (query === '' || `${m.id} ${m.name} ${m.customer ?? ''}`.toLowerCase().includes(query.toLowerCase())),
  );

  const goPreset = (p: CameraPreset) => { setPreset(p); setPresetNonce((n) => n + 1); };

  const kpis = [
    { label: 'Fleet Utilization', value: `${utilization}%`, icon: Gauge, sub: `${machines.length} machines in fleet` },
    { label: 'Available Now', value: String(counts.available), icon: PackageCheck, sub: 'ready to rent today' },
    { label: 'Out on Rent', value: String(counts.rented), icon: ArrowUpFromLine, sub: `${counts.reserved} reserved` },
    { label: 'Due Back Today', value: String(dueBack.filter((m) => (m.dueInMin ?? 9999) < 600).length), icon: ArrowDownToLine, sub: dueBack[0] ? `next ${dueBack[0].id} · ${dueBack[0].dueBack}` : 'none due' },
    { label: 'Revenue Today', value: money(revenue), icon: DollarSign, sub: 'rentals + delivery fees' },
  ];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#EEF3F3]">
      {/* Sidebar */}
      <aside className="flex w-16 shrink-0 flex-col bg-[#003B3A] text-white md:w-56">
        <div className="flex items-center gap-3 px-4 py-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8632B] font-display text-lg font-extrabold">E</div>
          <div className="hidden md:block">
            <div className="font-display text-lg font-bold leading-tight">Equipbay</div>
            <div className="text-[11px] uppercase tracking-wider text-teal-200/70">Rental Yard Ops</div>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-2">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setView(id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${view === id ? 'bg-[#005E5D] text-white' : 'text-teal-100/70 hover:bg-white/5 hover:text-white'}`}>
              <Icon size={18} /><span className="hidden md:inline">{label}</span>
              {id === 'service' && counts.service > 0 && (
                <span className="ml-auto hidden rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold md:inline">{counts.service}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="hidden px-4 py-4 text-xs text-teal-100/60 md:block">
          Waukee Yard · 1850 SE Waddell Way<br />Built by IT247PRO
        </div>
      </aside>

      {/* Main */}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-4 py-3">
          <div>
            <h1 className="font-display text-lg font-bold leading-tight text-slate-900">
              {view === 'yard' ? 'Yard — live 3D view' : NAV.find((n) => n.id === view)?.label}
            </h1>
            <p className="text-xs text-slate-500">Every machine, where it sits and what it's doing.</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="relative">
              <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search machine, customer…"
                className="w-44 rounded-lg border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-sm outline-none focus:border-[#005E5D] md:w-56" />
            </div>
            <div className="hidden items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 font-mono text-sm tabular-nums text-slate-700 sm:flex">
              <Clock size={15} className="text-[#005E5D]" />
              {now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}
            </div>
            <button onClick={() => setPaused((p) => !p)}
              className="flex items-center gap-1.5 rounded-lg bg-[#005E5D] px-3 py-2 text-sm font-semibold text-white hover:bg-[#004a49]">
              {paused ? <Play size={15} /> : <Pause size={15} />}{paused ? 'Resume' : 'Pause'}
            </button>
          </div>
        </header>

        {/* KPI row */}
        <section className="grid grid-cols-2 gap-3 px-4 pt-4 md:grid-cols-3 xl:grid-cols-5">
          {kpis.map(({ label, value, icon: Icon, sub }) => (
            <div key={label} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</span>
                <Icon size={16} className="text-[#E8632B]" />
              </div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900">{value}</div>
              <div className="truncate text-xs text-slate-500">{sub}</div>
            </div>
          ))}
        </section>

        {view === 'yard' ? (
          <section className="flex min-h-0 flex-1 gap-3 p-4">
            {/* 3D + filters */}
            <div className="relative min-w-0 flex-1 overflow-hidden rounded-xl border border-slate-200 bg-[#cfe4e6] shadow-sm">
              <YardView machines={machines} selectedId={selectedId} filter={filter} paused={paused}
                preset={preset} presetNonce={presetNonce} onSelect={setSelectedId} />
              <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                {(['all', 'available', 'rented', 'reserved', 'service', 'delivery'] as const).map((s) => (
                  <button key={s} onClick={() => setFilter(s)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold shadow-sm transition ${filter === s ? 'bg-[#005E5D] text-white' : 'bg-white/90 text-slate-700 hover:bg-white'}`}>
                    {s === 'all' ? `All (${machines.length})` : `${STATUS_META[s].label} (${counts[s]})`}
                  </button>
                ))}
              </div>
              <div className="absolute bottom-3 left-3 flex gap-1.5">
                {(['overview', 'gate', 'service'] as CameraPreset[]).map((p) => (
                  <button key={p} onClick={() => goPreset(p)}
                    className="rounded-lg bg-white/90 px-3 py-1.5 text-xs font-semibold capitalize text-slate-700 shadow-sm hover:bg-white">
                    {p}
                  </button>
                ))}
                <span className="hidden items-center rounded-lg bg-black/35 px-3 py-1.5 text-xs text-white lg:flex">Drag to orbit · scroll to zoom · click a machine</span>
              </div>
              {paused && (
                <div className="absolute right-3 top-3 rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-white shadow">SIMULATION PAUSED</div>
              )}
            </div>

            {/* Right panel */}
            <aside className="bayline-scroll hidden w-80 shrink-0 overflow-y-auto lg:block">
              {selected ? (
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-mono text-xs font-semibold text-[#E8632B]">{selected.id} · Spot {selected.spot}</div>
                      <h2 className="font-display text-lg font-bold leading-snug">{selected.name}</h2>
                    </div>
                    <button onClick={() => setSelectedId(null)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={16} /></button>
                  </div>
                  <span className="mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-bold text-white"
                    style={{ background: STATUS_META[selected.status].hex }}>
                    {STATUS_META[selected.status].label}
                  </span>
                  <dl className="mt-3 space-y-2 text-sm">
                    <Row k="Rate" v={`${money(selected.ratePerDay)} / day`} />
                    <Row k="Hours" v={selected.hours ? selected.hours.toLocaleString() : '—'} />
                    {selected.customer && <Row k="Customer" v={selected.customer} />}
                    {selected.jobSite && <Row k="Job site" v={selected.jobSite} />}
                    {selected.dueBack && <Row k="Due back" v={`${selected.dueBack}${selected.dueInMin !== undefined ? ` (${selected.dueInMin} min)` : ''}`} />}
                    {selected.goesOut && <Row k="Goes out" v={selected.goesOut} />}
                    {selected.note && <Row k="Note" v={selected.note} />}
                  </dl>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-4 text-sm text-slate-500">
                  Click any machine in the yard to see its rental, customer, and status.
                </div>
              )}

              <Panel title="Due back" icon={ArrowDownToLine}>
                {dueBack.map((m) => (
                  <ListRow key={m.id} m={m} right={m.dueBack ?? ''} sub={m.customer ?? ''} onClick={() => setSelectedId(m.id)} />
                ))}
                {dueBack.length === 0 && <p className="text-sm text-slate-500">Nothing out right now.</p>}
              </Panel>
              <Panel title="Going out" icon={ArrowUpFromLine}>
                {goingOut.map((m) => (
                  <ListRow key={m.id} m={m} right={m.goesOut ?? ''} sub={m.customer ?? ''} onClick={() => setSelectedId(m.id)} />
                ))}
              </Panel>
              <Panel title="Yard activity" icon={CalendarClock}>
                <ul className="space-y-2 text-[13px] leading-snug text-slate-600">
                  {feed.map((f, i) => <li key={i} className="border-l-2 border-[#E8632B]/60 pl-2.5">{f}</li>)}
                </ul>
              </Panel>
            </aside>
          </section>
        ) : (
          <section className="bayline-scroll min-h-0 flex-1 overflow-y-auto p-4">
            <SubView view={view} machines={filtered} revenue={revenue} counts={counts} onSelect={(id) => { setSelectedId(id); setView('yard'); }} />
          </section>
        )}
      </main>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="shrink-0 text-slate-500">{k}</dt>
      <dd className="text-right font-medium text-slate-800">{v}</dd>
    </div>
  );
}
function Panel({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-2.5 flex items-center gap-2 font-display text-sm font-bold text-slate-800">
        <Icon size={15} className="text-[#005E5D]" />{title}
      </h3>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}
function ListRow({ m, right, sub, onClick }: { m: Machine; right: string; sub: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-slate-50">
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: STATUS_META[m.status].hex }} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-slate-800">{m.id} · {m.name}</span>
        <span className="block truncate text-xs text-slate-500">{sub}</span>
      </span>
      <span className="shrink-0 text-xs font-medium tabular-nums text-slate-500">{right}</span>
    </button>
  );
}

function SubView({ view, machines, revenue, counts, onSelect }: {
  view: View; machines: Machine[]; revenue: number; counts: Record<string, number>; onSelect: (id: string) => void;
}) {
  const card = 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm';
  const th = 'px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500';
  const td = 'px-3 py-2.5 text-sm text-slate-700';
  const badge = (s: MachineStatus) => (
    <span className="rounded-full px-2 py-0.5 text-[11px] font-bold text-white" style={{ background: STATUS_META[s].hex }}>
      {STATUS_META[s].label}
    </span>
  );

  if (view === 'rentals') return (
    <div className={card}><h2 className="mb-2 font-display font-bold">All machines & rentals</h2>
      <div className="overflow-x-auto"><table className="w-full min-w-[640px]">
        <thead><tr className="border-b">{['Machine', 'Status', 'Spot', 'Customer', 'Due / Goes out', 'Rate'].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
        <tbody>{machines.map((m) => (
          <tr key={m.id} onClick={() => onSelect(m.id)} className="cursor-pointer border-b border-slate-100 hover:bg-slate-50">
            <td className={td}><span className="font-mono font-semibold text-[#E8632B]">{m.id}</span> {m.name}</td>
            <td className={td}>{badge(m.status)}</td><td className={td}>{m.spot}</td>
            <td className={td}>{m.customer ?? '—'}</td><td className={td}>{m.dueBack ?? m.goesOut ?? '—'}</td>
            <td className={`${td} tabular-nums`}>{money(m.ratePerDay)}/day</td>
          </tr>))}</tbody>
      </table></div></div>
  );

  if (view === 'deliveries') return (
    <div className={card}><h2 className="mb-2 font-display font-bold">Today's deliveries & pickups</h2>
      <div className="overflow-x-auto"><table className="w-full min-w-[640px]">
        <thead><tr className="border-b">{['ID', 'Machine', 'Customer', 'Destination', 'Time', 'Driver', 'Status'].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
        <tbody>{SEED_DELIVERIES.map((d) => (
          <tr key={d.id} className="border-b border-slate-100">
            <td className={`${td} font-mono`}>{d.id}</td><td className={td}>{d.machine}</td><td className={td}>{d.customer}</td>
            <td className={td}><span className="inline-flex items-center gap-1"><MapPin size={13} className="text-slate-400" />{d.destination}</span></td>
            <td className={`${td} tabular-nums`}>{d.time}</td><td className={td}>{d.driver}</td>
            <td className={td}><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">{d.status}</span></td>
          </tr>))}</tbody>
      </table></div></div>
  );

  if (view === 'service') return (
    <div className={card}><h2 className="mb-2 font-display font-bold">In the service bay</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {machines.filter((m) => m.status === 'service').map((m) => (
          <button key={m.id} onClick={() => onSelect(m.id)} className="rounded-lg border border-red-100 bg-red-50/50 p-3.5 text-left hover:bg-red-50">
            <div className="font-mono text-xs font-semibold text-[#E8632B]">{m.id} · {m.spot}</div>
            <div className="font-display font-bold">{m.name}</div>
            <p className="mt-1 text-sm text-slate-600">{m.note}</p>
            <p className="mt-1 text-xs tabular-nums text-slate-500">{m.hours.toLocaleString()} hrs · {money(m.ratePerDay)}/day when back</p>
          </button>
        ))}
      </div></div>
  );

  if (view === 'customers') return (
    <div className={card}><h2 className="mb-2 font-display font-bold">Customers</h2>
      <div className="overflow-x-auto"><table className="w-full min-w-[560px]">
        <thead><tr className="border-b">{['Customer', 'Contact', 'Phone', 'Open rentals', 'Balance', 'Since'].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
        <tbody>{CUSTOMERS.map((c) => (
          <tr key={c.name} className="border-b border-slate-100">
            <td className={`${td} font-semibold`}>{c.name}</td><td className={td}>{c.contact}</td><td className={`${td} tabular-nums`}>{c.phone}</td>
            <td className={`${td} tabular-nums`}>{c.openRentals}</td>
            <td className={`${td} tabular-nums ${c.balance ? 'font-semibold text-amber-700' : ''}`}>{money(c.balance)}</td>
            <td className={`${td} tabular-nums`}>{c.since}</td>
          </tr>))}</tbody>
      </table></div></div>
  );

  if (view === 'reports') {
    const rows = (Object.keys(STATUS_META) as MachineStatus[]).map((s) => ({ s, n: counts[s] }));
    const max = Math.max(...rows.map((r) => r.n), 1);
    return (
      <div className="grid gap-3 md:grid-cols-2">
        <div className={card}><h2 className="mb-3 font-display font-bold">Fleet by status</h2>
          {rows.map(({ s, n }) => (
            <div key={s} className="mb-2.5">
              <div className="mb-1 flex justify-between text-sm"><span>{STATUS_META[s].label}</span><span className="font-semibold tabular-nums">{n}</span></div>
              <div className="h-2.5 rounded-full bg-slate-100">
                <div className="h-full rounded-full transition-all" style={{ width: `${(n / max) * 100}%`, background: STATUS_META[s].hex }} />
              </div>
            </div>
          ))}
        </div>
        <div className={card}><h2 className="mb-3 font-display font-bold">Today</h2>
          <dl className="space-y-2.5 text-sm">
            <Row k="Revenue today" v={money(revenue)} />
            <Row k="Machines out" v={String(counts.rented)} />
            <Row k="Deliveries scheduled" v={String(SEED_DELIVERIES.length)} />
            <Row k="In service" v={String(counts.service)} />
            <Row k="Open customer balances" v={money(CUSTOMERS.reduce((a, c) => a + c.balance, 0))} />
          </dl>
        </div>
      </div>
    );
  }

  return (
    <div className={card}><h2 className="mb-2 font-display font-bold">Settings</h2>
      <dl className="max-w-md space-y-2.5 text-sm">
        <Row k="Yard" v="Waukee Yard — 1850 SE Waddell Way" />
        <Row k="Hours" v="Mon–Fri 6:30 AM – 6:00 PM · Sat 7 AM – noon" />
        <Row k="Delivery radius" v="40 mi included, then $3.25/mi" />
        <Row k="Damage waiver" v="12% of rental" />
        <Row k="Demo data" v="Seed data with live simulation — connect a backend for production" />
      </dl></div>
  );
}
