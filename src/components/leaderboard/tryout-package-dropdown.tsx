"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export type TryoutDropdownItem = {
  id: string;
  title: string;
  category: string;
  subtitle?: string;
  statusDotColor?: string;
};

function getCategoryBadgeClass(category: string, isSelected: boolean): string {
  if (isSelected) {
    return "bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] text-[#04182b]";
  }
  const upper = category.trim().toUpperCase();
  if (upper.includes("TWK")) {
    return "bg-sky-100 text-sky-800";
  }
  if (upper.includes("TIU")) {
    return "bg-emerald-100 text-emerald-800";
  }
  if (upper.includes("TKP")) {
    return "bg-orange-100 text-orange-900";
  }
  if (upper.includes("SKD")) {
    return "bg-violet-100 text-violet-800";
  }
  return "bg-slate-100 text-slate-700";
}

export function TryoutPackageDropdown({
  items,
  selectedId,
  onSelect,
  ariaLabel = "Pilih Paket Tryout",
}: {
  items: TryoutDropdownItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedItem =
    items.find((item) => item.id === selectedId) ?? items[0] ?? null;

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.title.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q),
    );
  }, [items, query]);

  if (!selectedItem) return null;

  return (
    <div ref={containerRef} className="relative">
      {/* Tombol Trigger Modern */}
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen((prev) => {
            if (prev) setQuery("");
            return !prev;
          });
        }}
        className={`group flex h-10 max-w-[260px] cursor-pointer items-center gap-2 rounded-2xl border bg-white px-3 text-left shadow-2xs transition sm:max-w-[320px] ${
          open
            ? "border-[#0c4f82] ring-2 ring-[#0c4f82]/15"
            : "border-slate-200/90 hover:border-[#0c4f82]/45 hover:bg-slate-50/70"
        }`}
      >
        <span
          className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-extrabold tracking-wide uppercase ${getCategoryBadgeClass(
            selectedItem.category,
            false,
          )}`}
        >
          {selectedItem.category}
        </span>

        <span className="min-w-0 flex-1 truncate text-xs font-extrabold text-slate-800">
          {selectedItem.title}
        </span>

        <svg
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 group-hover:text-[#072c4d] ${
            open ? "rotate-180 text-[#072c4d]" : ""
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* Panel Popover Melayang (Rata Kanan agar Tidak Pernah Keluar Batas Card) */}
      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className="absolute top-[calc(100%+8px)] right-0 z-50 w-[295px] overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-2 shadow-[0_18px_42px_-10px_rgba(7,44,77,0.22)] ring-1 ring-slate-900/5 sm:w-[350px]"
        >
          <div className="px-2 pt-1 pb-2">
            <p className="text-[10.5px] font-extrabold tracking-wider text-slate-400 uppercase">
              Pilih Paket Simulasi Tryout
            </p>
            {items.length > 4 && (
              <div className="relative mt-2">
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari judul atau kategori..."
                  className="h-8 w-full rounded-xl border border-slate-200 bg-slate-50 pr-2.5 pl-8 text-[11px] font-semibold text-slate-800 placeholder:text-slate-400 focus:border-[#0c4f82] focus:bg-white focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="max-h-64 space-y-1 overflow-y-auto pr-0.5">
            {filteredItems.length > 0 ? (
              filteredItems.map((item) => {
                const isSelected = item.id === selectedItem.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onSelect(item.id);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`flex w-full cursor-pointer items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition ${
                      isSelected
                        ? "bg-[#072c4d] text-white shadow-xs"
                        : "text-slate-800 hover:bg-slate-100/90"
                    }`}
                  >
                    <span
                      className={`mt-0.5 shrink-0 rounded-md px-2 py-0.5 text-[10px] font-extrabold tracking-wide uppercase ${getCategoryBadgeClass(
                        item.category,
                        isSelected,
                      )}`}
                    >
                      {item.category}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`line-clamp-2 text-xs leading-snug font-bold ${
                          isSelected ? "text-white" : "text-slate-800"
                        }`}
                      >
                        {item.title}
                      </p>

                      {item.subtitle && (
                        <div className="mt-1 flex items-center gap-1.5">
                          {item.statusDotColor && (
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                isSelected ? "bg-[#F3D77D]" : item.statusDotColor
                              }`}
                            />
                          )}
                          <span
                            className={`text-[10.5px] font-semibold ${
                              isSelected ? "text-sky-100" : "text-slate-500"
                            }`}
                          >
                            {item.subtitle}
                          </span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })
            ) : (
              <p className="py-5 text-center text-xs font-semibold text-slate-400">
                Paket tryout tidak ditemukan.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
