'use client';

import { useEffect, useRef, useState } from 'react';
import type { CatalogSort } from '@/modules/catalog/repository';

const options = [
  { value: 'newest', label: 'Newest first' },
  { value: 'title', label: 'Name A–Z' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
] as const;

export function CatalogSortDropdown({ initial }: { initial: CatalogSort }) {
  const [value, setValue] = useState(initial);
  const root = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (root.current?.open && event.target instanceof Node && !root.current.contains(event.target)) {
        root.current.open = false;
      }
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);

  function close() {
    if (root.current) root.current.open = false;
    trigger.current?.focus();
  }

  return (
    <details ref={root} className="catalog-sort"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && root.current?.open) {
          event.preventDefault();
          close();
        }
        if (event.target === trigger.current && event.key === 'ArrowDown') {
          event.preventDefault();
          if (root.current) root.current.open = true;
          root.current?.querySelector<HTMLInputElement>('input:checked')?.focus();
        }
      }}>
      <summary ref={trigger}>
        <span><small>Sort by</small>{options.find(option => option.value === value)?.label}</span>
        <span aria-hidden="true" className="sort-chevron" />
      </summary>
      <fieldset className="sort-options">
        <legend className="sr-only">Sort products</legend>
        {options.map(option => (
          <label key={option.value} className="sort-option">
            <input type="radio" name="sort" value={option.value}
              checked={value === option.value} onChange={() => setValue(option.value)}
              onClick={event => { if (event.detail > 0) close(); }}
              onKeyDown={event => {
                if (event.key === 'Enter') { event.preventDefault(); close(); }
              }} />
            {option.label}<span aria-hidden="true" className="sort-check">✓</span>
          </label>
        ))}
      </fieldset>
    </details>
  );
}
