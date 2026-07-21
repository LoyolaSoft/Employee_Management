import React, { useState, useRef, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

export interface DatePickerProps {
  value?: string; // YYYY-MM-DD string
  onChange: (e: { target: { value: string; name?: string } }) => void;
  name?: string;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

// Timezone-safe parsing to avoid offset issues
const parseDateString = (val: string): Date | null => {
  if (!val) return null;
  const parts = val.split('-');
  if (parts.length !== 3) return null;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  if (isNaN(y) || isNaN(m) || isNaN(d)) return null;
  return new Date(y, m, d);
};

const formatDateToString = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatDisplayDate = (d: Date): string => {
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

export const DatePicker = React.forwardRef<HTMLDivElement, DatePickerProps>(
  ({ value = '', onChange, name, className, placeholder = 'Select date...', disabled = false, required = false, id }, ref) => {
    const [isOpen, setIsOpen] = useState(false);
    
    // Parse value date
    const selectedDate = parseDateString(value);
    
    // Keep track of the calendar's currently viewed month/year
    const today = new Date();
    const [viewYear, setViewYear] = useState(selectedDate ? selectedDate.getFullYear() : today.getFullYear());
    const [viewMonth, setViewMonth] = useState(selectedDate ? selectedDate.getMonth() : today.getMonth());
    
    const containerRef = useRef<HTMLDivElement>(null);

    // Sync views when value prop changes externally
    useEffect(() => {
      if (selectedDate) {
        setViewYear(selectedDate.getFullYear());
        setViewMonth(selectedDate.getMonth());
      }
    }, [value]);

    // Click outside listener
    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
          setIsOpen(false);
        }
      };
      if (isOpen) {
        document.addEventListener('mousedown', handleClickOutside);
      }
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }, [isOpen]);

    // Handle Month navigation
    const handlePrevMonth = (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (viewMonth === 0) {
        setViewMonth(11);
        setViewYear(prev => prev - 1);
      } else {
        setViewMonth(prev => prev - 1);
      }
    };

    const handleNextMonth = (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (viewMonth === 11) {
        setViewMonth(0);
        setViewYear(prev => prev + 1);
      } else {
        setViewMonth(prev => prev + 1);
      }
    };

    // Day Selection
    const handleSelectDay = (date: Date, e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (disabled) return;
      const formatted = formatDateToString(date);
      onChange({ target: { value: formatted, name } });
      setIsOpen(false);
    };

    // Clear Selection
    const handleClear = (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (disabled) return;
      onChange({ target: { value: '', name } });
      setIsOpen(false);
    };

    // Select Today
    const handleToday = (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (disabled) return;
      const formatted = formatDateToString(today);
      onChange({ target: { value: formatted, name } });
      setViewYear(today.getFullYear());
      setViewMonth(today.getMonth());
      setIsOpen(false);
    };

    // Calculate days for the 6-week calendar grid
    const startDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const calendarCells: { date: Date; isCurrentMonth: boolean }[] = [];

    // Fill days from previous month
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      calendarCells.push({
        date: new Date(viewYear, viewMonth - 1, daysInPrevMonth - i),
        isCurrentMonth: false
      });
    }

    // Fill days from current month
    for (let i = 1; i <= daysInCurrentMonth; i++) {
      calendarCells.push({
        date: new Date(viewYear, viewMonth, i),
        isCurrentMonth: true
      });
    }

    // Fill remaining days from next month to make 42 days (6 rows of 7 days)
    const remainingDays = 42 - calendarCells.length;
    for (let i = 1; i <= remainingDays; i++) {
      calendarCells.push({
        date: new Date(viewYear, viewMonth + 1, i),
        isCurrentMonth: false
      });
    }

    // Generate years range for quick selector (e.g. current year +/- 30 years)
    const years: number[] = [];
    const currentYear = today.getFullYear();
    for (let y = currentYear - 60; y <= currentYear + 20; y++) {
      years.push(y);
    }

    return (
      <div ref={containerRef} className="relative w-full" id={id}>
        {/* Toggle Button */}
        <div
          onClick={() => !disabled && setIsOpen(!isOpen)}
          className={twMerge(
            'flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background cursor-pointer select-none transition-all duration-200 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2',
            disabled && 'cursor-not-allowed opacity-50 bg-muted/30',
            isOpen && 'ring-2 ring-ring ring-offset-2 border-primary/50',
            className
          )}
        >
          <div className="flex items-center gap-2 overflow-hidden">
            <CalendarIcon className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className={twMerge(
              'truncate',
              !selectedDate && 'text-muted-foreground'
            )}>
              {selectedDate ? formatDisplayDate(selectedDate) : placeholder}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {selectedDate && !disabled && !required && (
              <button
                type="button"
                onClick={handleClear}
                className="p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                title="Clear date"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <span className="text-[10px] text-muted-foreground/40 font-bold uppercase select-none px-1">
              ▼
            </span>
          </div>
        </div>

        {/* Hidden inputs to support forms native operations */}
        <input
          type="hidden"
          name={name}
          value={value}
          required={required}
          disabled={disabled}
        />

        {/* Calendar Dropdown Panel */}
        {isOpen && (
          <div className="absolute left-0 mt-2 z-50 p-4 w-[280px] rounded-xl border border-border/80 bg-popover/95 backdrop-blur-md shadow-2xl animate-in fade-in-50 slide-in-from-top-2 duration-150 origin-top select-none text-popover-foreground">
            {/* Header controls */}
            <div className="flex items-center justify-between gap-1 mb-3">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1.5 rounded-lg border border-border/40 hover:bg-muted/70 text-muted-foreground hover:text-foreground transition-all duration-200"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-1 font-bold">
                {/* Month Dropdown */}
                <select
                  value={viewMonth}
                  onChange={(e) => setViewMonth(parseInt(e.target.value, 10))}
                  className="bg-transparent hover:bg-muted/50 rounded border-0 py-0.5 px-1 text-xs font-bold text-foreground outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                >
                  {MONTHS.map((m, idx) => (
                    <option key={m} value={idx} className="bg-popover text-foreground">{m}</option>
                  ))}
                </select>

                {/* Year Dropdown */}
                <select
                  value={viewYear}
                  onChange={(e) => setViewYear(parseInt(e.target.value, 10))}
                  className="bg-transparent hover:bg-muted/50 rounded border-0 py-0.5 px-1 text-xs font-bold text-foreground outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                >
                  {years.map(y => (
                    <option key={y} value={y} className="bg-popover text-foreground">{y}</option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1.5 rounded-lg border border-border/40 hover:bg-muted/70 text-muted-foreground hover:text-foreground transition-all duration-200"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Days of week header */}
            <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                <span key={d} className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider py-1 select-none">
                  {d}
                </span>
              ))}
            </div>

            {/* Calendar Cells Grid */}
            <div className="grid grid-cols-7 gap-0.5">
              {calendarCells.map((cell, idx) => {
                const isSelected = selectedDate &&
                  cell.date.getDate() === selectedDate.getDate() &&
                  cell.date.getMonth() === selectedDate.getMonth() &&
                  cell.date.getFullYear() === selectedDate.getFullYear();

                const isToday =
                  cell.date.getDate() === today.getDate() &&
                  cell.date.getMonth() === today.getMonth() &&
                  cell.date.getFullYear() === today.getFullYear();

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => handleSelectDay(cell.date, e)}
                    className={twMerge(
                      'h-8 w-8 text-xs rounded-lg flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95',
                      cell.isCurrentMonth
                        ? 'text-foreground font-medium hover:bg-primary/10 hover:text-primary'
                        : 'text-muted-foreground/35 hover:bg-muted/50',
                      isSelected
                        ? 'bg-primary text-white font-bold shadow-md shadow-primary/20 hover:bg-primary hover:text-white'
                        : '',
                      isToday && !isSelected
                        ? 'ring-1 ring-primary/60 ring-offset-1 font-bold text-primary'
                        : ''
                    )}
                  >
                    {cell.date.getDate()}
                  </button>
                );
              })}
            </div>

            {/* Shortcuts footer */}
            <div className="flex items-center justify-between border-t border-border/40 pt-3 mt-3">
              <button
                type="button"
                onClick={handleToday}
                className="text-[10px] font-bold text-primary hover:underline"
              >
                Today
              </button>
              {selectedDate && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-[10px] font-bold text-muted-foreground hover:text-foreground hover:underline"
                >
                  Clear Selection
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }
);

DatePicker.displayName = 'DatePicker';
