'use client'

import { useState, useEffect } from 'react'
import { Search, Loader2 } from 'lucide-react'

type SearchInputProps = {
  defaultValue?: string
  loading?: boolean
  onSearch: (code: string) => void
  /** 'default' = primary colors (dashboard); 'white' = teal/white (public trace page) */
  variant?: 'default' | 'white'
}

export function SearchInput({
  defaultValue = '',
  loading = false,
  onSearch,
  variant = 'default',
}: SearchInputProps) {
  const [value, setValue] = useState(defaultValue)

  // Sync when URL param changes (e.g., back/forward navigation)
  useEffect(() => {
    setValue(defaultValue)
  }, [defaultValue])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const code = value.trim()
    if (!code) return
    onSearch(code)
  }

  const isWhite = variant === 'white'

  return (
    <form className="flex gap-2" onSubmit={handleSubmit}>
      <div className="relative flex-1">
        <div className={`absolute left-3 top-1/2 -translate-y-1/2 flex items-center justify-center w-7 h-7 rounded-md ${isWhite ? 'bg-teal-50' : 'bg-primary/10'}`}>
          <Search className={`h-4 w-4 ${isWhite ? 'text-teal-500' : 'text-primary'}`} />
        </div>
        <input
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Nhập mã lô hàng để tra cứu..."
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="characters"
          enterKeyHint="search"
          className={`w-full rounded-xl border-2 pl-12 pr-4 py-3.5 text-sm outline-none transition-all duration-200 placeholder:text-muted-foreground/60 ${
            isWhite
              ? 'border-gray-200 bg-white focus:border-teal-400 focus:ring-4 focus:ring-teal-100 placeholder:text-gray-400 text-gray-800'
              : 'border-border bg-background/80 backdrop-blur-sm focus:border-primary/60 focus:ring-4 focus:ring-primary/10'
          }`}
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className={`relative overflow-hidden rounded-xl min-w-[88px] px-4 py-3.5 text-sm font-semibold shadow-md transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:opacity-80 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2 select-none touch-manipulation ${
          isWhite
            ? 'bg-teal-500 text-white shadow-teal-200 hover:bg-teal-600 hover:shadow-lg hover:shadow-teal-200'
            : 'bg-primary text-primary-foreground shadow-primary/25 hover:opacity-90 hover:shadow-lg hover:shadow-primary/30'
        }`}
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin shrink-0" />
            <span>Tìm...</span>
          </>
        ) : (
          <>
            <Search className="h-4 w-4 shrink-0" />
            <span>Tìm kiếm</span>
          </>
        )}
      </button>
    </form>
  )
}
