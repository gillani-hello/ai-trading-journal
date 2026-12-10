import { useQuery } from '@tanstack/react-query'
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { api } from './api'
import { usePeriod } from './period'
import type { AccountInfo, AccountList } from './types'

const KEY = 'tj.account'

function load(): number | null {
  try {
    const id = Number(localStorage.getItem(KEY))
    return Number.isInteger(id) && id > 0 ? id : null
  } catch {
    return null
  }
}

/** Broker name without the legal suffix: "Example Markets Ltd." → "Example Markets". */
export function brokerName(a: AccountInfo): string {
  if (a.source !== 'mt5') return a.name
  return (a.broker ?? 'MT5').replace(/[,.]?\s+(ltd|limited|llc|inc|corp|gmbh|pty)\.?$/i, '').trim()
}

/** Short account name for headers and badges: "Example Markets · 5012345". */
export function accountLabel(a: AccountInfo): string {
  return a.source === 'mt5' && a.login ? `${brokerName(a)} · ${a.login}` : brokerName(a)
}

interface AccountCtx {
  /** The account every page is filtered to; null means all accounts combined. */
  accountId: number | null
  setAccountId: (id: number | null) => void
  accounts: AccountInfo[]
  total: AccountList['total']
  selected: AccountInfo | null
  /** Query parameters for the API: `{account_id}` or nothing. */
  params: { account_id?: number }
  /** Short name of the selected account; null for all accounts. */
  label: string | null
  loaded: boolean
}

const Ctx = createContext<AccountCtx | null>(null)

export function AccountProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<number | null>(load)
  const { data } = useQuery({ queryKey: ['accounts'], queryFn: api.accounts, refetchInterval: 15_000 })
  const value = useMemo<AccountCtx>(() => {
    const accounts = data?.accounts ?? []
    const selected = stored === null ? null : (accounts.find((a) => a.id === stored) ?? null)
    // Until the list loads, trust the remembered account; afterwards one that no longer exists means all accounts.
    const accountId = data && !selected ? null : stored
    return {
      accountId,
      accounts,
      total: data?.total ?? null,
      selected,
      params: accountId === null ? {} : { account_id: accountId },
      label: selected ? accountLabel(selected) : null,
      loaded: !!data,
      setAccountId: (id) => {
        setStored(id)
        try {
          if (id === null) localStorage.removeItem(KEY)
          else localStorage.setItem(KEY, String(id))
        } catch {
          /* storage unavailable */
        }
      },
    }
  }, [stored, data])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAccount(): AccountCtx {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAccount must be used inside AccountProvider')
  return ctx
}

/** The period and account every page filters by: API parameters for both and a label naming both. */
export function useFilters() {
  const period = usePeriod()
  const account = useAccount()
  return {
    params: { ...period.params, ...account.params } as Record<string, string | number>,
    label: account.label ? `${period.label} · ${account.label}` : period.label,
    accountId: account.accountId,
  }
}
