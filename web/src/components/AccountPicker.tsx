import clsx from 'clsx'
import { Check, ChevronsUpDown, Layers, NotebookPen, Server } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { brokerName, useAccount } from '../lib/account'
import { currency } from '../lib/format'
import type { AccountInfo } from '../lib/types'

function ModeBadge({ mode }: { mode: string | null }) {
  if (!mode) return null
  return (
    <span
      className={clsx(
        'shrink-0 rounded px-1 py-px text-[10px] font-semibold uppercase',
        mode === 'real' ? 'bg-pos/12 text-pos' : mode === 'demo' ? 'bg-surface-3 text-muted' : 'bg-accent/15 text-accent',
      )}
    >
      {mode}
    </span>
  )
}

function Option({ selected, onSelect, children }: { selected: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <button
      role="option"
      aria-selected={selected}
      onClick={onSelect}
      className={clsx(
        'flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors',
        selected ? 'bg-surface-3' : 'hover:bg-surface-3/70',
      )}
    >
      {children}
      <Check size={14} aria-hidden className={clsx('mt-0.5 shrink-0 text-accent', !selected && 'invisible')} />
    </button>
  )
}

function AccountLines({ a }: { a: AccountInfo }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="flex items-baseline gap-2">
        <span className="truncate text-sm font-medium text-ink">{brokerName(a)}</span>
        {a.balance !== null && <span className="num ml-auto shrink-0 text-xs text-ink-2">{currency(a.balance, a.currency)}</span>}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="truncate text-[11px] text-muted">
          {a.source === 'mt5' ? `${a.login} · ${a.server ?? 'MT5'}` : `${a.trades} logged trades`}
        </span>
        <ModeBadge mode={a.trade_mode} />
      </span>
    </span>
  )
}

/** Overall or one account; the choice filters every page. */
export function AccountPicker() {
  const { accountId, setAccountId, accounts, selected, total } = useAccount()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  // One account has nothing to switch between.
  if (accounts.length < 2) return null

  const pick = (id: number | null) => {
    setAccountId(id)
    setOpen(false)
  }
  const Icon = !selected ? Layers : selected.source === 'mt5' ? Server : NotebookPen

  return (
    <div ref={ref} className="relative mx-3 mb-3 md:mb-4">
      <div className="mb-1.5 hidden px-1 text-[11px] font-semibold tracking-wider text-muted/80 uppercase md:block">Account</div>
      <button
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Choose account"
        onClick={() => setOpen((o) => !o)}
        className={clsx(
          'flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-colors',
          selected ? 'border-accent/40 bg-accent/10' : 'border-border bg-surface/80 hover:bg-surface-2',
        )}
      >
        <span className={clsx('grid size-7 shrink-0 place-items-center rounded-lg', selected ? 'bg-accent/15 text-accent' : 'bg-surface-3 text-ink-2')}>
          <Icon size={14} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-ink">{selected ? brokerName(selected) : 'All accounts'}</span>
          <span className="block truncate text-[11px] text-muted">
            {selected ? (selected.source === 'mt5' ? `${selected.login} · ${selected.server ?? 'MT5'}` : 'Manual journal') : `${accounts.length} accounts combined`}
          </span>
        </span>
        <ChevronsUpDown size={14} aria-hidden className="shrink-0 text-muted" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Accounts"
          className="absolute top-full left-0 z-40 mt-1.5 w-[min(92vw,320px)] space-y-0.5 rounded-2xl border border-border bg-surface-2 p-1.5 shadow-2xl shadow-black/50"
        >
          <Option selected={accountId === null} onSelect={() => pick(null)}>
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-surface-3 text-ink-2">
              <Layers size={14} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-ink">All accounts</span>
              <span className="block text-[11px] text-muted">
                Overall{total && ` · ${currency(total.balance, total.currency)}`}
              </span>
            </span>
          </Option>
          <div className="mx-2 my-1 border-t border-border" />
          {accounts.map((a) => (
            <Option key={a.id} selected={accountId === a.id} onSelect={() => pick(a.id)}>
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-surface-3 text-ink-2">
                {a.source === 'mt5' ? <Server size={14} aria-hidden /> : <NotebookPen size={14} aria-hidden />}
              </span>
              <AccountLines a={a} />
            </Option>
          ))}
        </div>
      )}
    </div>
  )
}
