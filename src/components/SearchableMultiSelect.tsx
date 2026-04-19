import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SearchableMultiSelectProps {
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  highlightedOptions?: string[];
}

const SearchableMultiSelect = ({
  options,
  selected,
  onToggle,
  placeholder = 'Search...',
  icon,
  highlightedOptions = [],
}: SearchableMultiSelectProps) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = options.filter(o => o.toLowerCase().includes(search.toLowerCase()));

  const sorted = [...filtered].sort((a, b) => {
    const aH = highlightedOptions.includes(a) ? 0 : 1;
    const bH = highlightedOptions.includes(b) ? 0 : 1;
    if (aH !== bH) return aH - bH;
    const aS = selected.includes(a) ? 0 : 1;
    const bS = selected.includes(b) ? 0 : 1;
    return aS - bS;
  });

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          'w-full flex items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors',
          'bg-background border-input text-foreground hover:bg-accent',
          open && 'border-ring bg-accent'
        )}
      >
        {icon}
        <span className="flex-1 text-left truncate">
          {selected.length > 0 ? `${selected.length} selected` : <span className="text-muted-foreground">{placeholder}</span>}
        </span>
        <ChevronDown className={cn('h-4 w-4 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1.5">
          {selected.map(s => (
            <span
              key={s}
              onClick={() => onToggle(s)}
              className="inline-flex items-center gap-1 rounded-full bg-accent text-accent-foreground border border-border cursor-pointer hover:bg-accent/80 px-2 py-0.5 text-xs"
            >
              {highlightedOptions.includes(s) && '★ '}{s}
              <X className="h-3 w-3" />
            </span>
          ))}
        </div>
      )}

      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-md border border-border bg-popover shadow-lg">
          <div className="p-2 border-b border-border">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={placeholder}
                className="h-8 pl-7 text-xs bg-transparent"
                autoFocus
              />
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto p-1">
            {sorted.length === 0 ? (
              <p className="text-xs text-muted-foreground p-2 text-center">No results</p>
            ) : (
              sorted.map(option => {
                const isSelected = selected.includes(option);
                const isHighlighted = highlightedOptions.includes(option);
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onToggle(option)}
                    className={cn(
                      'w-full flex items-center gap-2 rounded-sm px-2 py-1.5 text-xs transition-colors hover:bg-accent hover:text-accent-foreground',
                      isSelected && 'bg-accent/50',
                      isHighlighted && !isSelected && 'text-primary'
                    )}
                  >
                    <div className={cn(
                      'h-4 w-4 rounded border flex items-center justify-center shrink-0',
                      isSelected ? 'bg-primary border-primary' : 'border-muted-foreground/30'
                    )}>
                      {isSelected && <Check className="h-3 w-3 text-primary-foreground" />}
                    </div>
                    <span className="truncate">
                      {isHighlighted && '★ '}{option}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchableMultiSelect;