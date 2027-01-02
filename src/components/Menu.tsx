import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, UtensilsCrossed, X } from 'lucide-react';
import type { DietType } from '../data/menu';
import type { CmsMenuItem } from '../types/cms';
import { CloudImg } from './CloudImg';
import { useCms } from '../context/CmsContext';

type DietFilter = 'all' | DietType;

const ALL_CATEGORIES_ID = 'all';
const INITIAL_VISIBLE_COUNT = 8;

export function DietMark({ diet }: { diet: DietType }) {
  const isVeg = diet === 'veg';
  return (
    <span
      role="img"
      aria-label={isVeg ? 'Vegetarian' : 'Non-vegetarian'}
      title={isVeg ? 'Vegetarian' : 'Non-vegetarian'}
      className={`mt-1 inline-flex h-[15px] w-[15px] shrink-0 items-center justify-center border ${
        isVeg ? 'border-[#4CAF70]' : 'border-[#A6633C]'
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-[7px] w-[7px] rounded-full ${isVeg ? 'bg-[#4CAF70]' : 'bg-[#A6633C]'}`}
      />
    </span>
  );
}

export function DishPhoto({
  item,
}: {
  item: Pick<CmsMenuItem, 'name' | 'photo' | 'photoAlt' | 'photoAspect' | 'photoFit' | 'isIllustrative'>;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [item.photo]);

  if (item.photo && !failed) {
    const aspect = item.photoAspect ?? 'aspect-[4/3]';
    const isContain = item.photoFit === 'contain';
    return (
      <figure className="w-full shrink-0 self-start sm:w-[164px] lg:w-[176px]">
        <div className={`${aspect} w-full overflow-hidden bg-[#1B0F14]`}>
          <CloudImg
            src={item.photo}
            alt={item.photoAlt || item.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className={`h-full w-full ${
              isContain ? 'object-contain p-1' : 'object-cover'
            } transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none`}
          />
        </div>
        {item.isIllustrative && (
          <figcaption className="mt-1.5 font-roboto text-[10px] leading-tight tracking-[0.03em] text-ivory/50">
            Illustrative image
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <div
      role="img"
      aria-label={`${item.name} photo placeholder`}
      className="flex aspect-[4/3] w-full shrink-0 flex-col items-center justify-center self-start border border-bronze/20 bg-[#1B0F14]/90 px-3 text-center sm:w-[164px] lg:w-[176px]"
    >
      <UtensilsCrossed
        className="mb-1.5 h-4 w-4 text-bronze/70"
        strokeWidth={1.3}
        aria-hidden="true"
      />
      <span className="font-roboto text-[10px] tracking-[0.06em] text-ivory/50">
        Photo pending
      </span>
    </div>
  );
}

export function Menu() {
  const { content } = useCms();
  const visibleCategories = useMemo(
    () =>
      [...content.menuCategories]
        .filter((cat) => !cat.hidden)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [content.menuCategories]
  );

  const visibleMenuItems = useMemo(
    () =>
      [...content.menuItems]
        .filter((item) => !item.hidden)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [content.menuItems]
  );

  const [activeCategory, setActiveCategory] = useState<string>(ALL_CATEGORIES_ID);
  const [dietFilter, setDietFilter] = useState<DietFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_VISIBLE_COUNT);

  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const allTabs = useMemo(
    () => [{ id: ALL_CATEGORIES_ID, label: 'All' }, ...visibleCategories],
    [visibleCategories]
  );

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_COUNT);
  }, [activeCategory, dietFilter, searchQuery]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const visibleCatIds = new Set(visibleCategories.map((c) => c.id));

    return visibleMenuItems.filter((item) => {
      if (!visibleCatIds.has(item.categoryId)) return false;
      if (activeCategory !== ALL_CATEGORIES_ID && item.categoryId !== activeCategory) return false;
      if (dietFilter !== 'all' && item.diet !== dietFilter) return false;
      if (!query) return true;
      const inName = item.name.toLowerCase().includes(query);
      const inDesc = item.description.toLowerCase().includes(query);
      const inIncludes = item.includes?.some((inc) => inc.toLowerCase().includes(query)) ?? false;
      return inName || inDesc || inIncludes;
    });
  }, [visibleMenuItems, visibleCategories, activeCategory, dietFilter, searchQuery]);

  const visibleItems = useMemo(
    () => filteredItems.slice(0, visibleCount),
    [filteredItems, visibleCount]
  );

  const hasMore = filteredItems.length > visibleCount;
  const remainingCount = filteredItems.length - visibleCount;

  const handleSelectCategory = (id: string) => {
    setActiveCategory(id);
    const btn = tabButtonRefs.current[id];
    if (btn) {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      btn.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % allTabs.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + allTabs.length) % allTabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = allTabs.length - 1;

    if (nextIndex !== -1) {
      event.preventDefault();
      const targetTab = allTabs[nextIndex];
      handleSelectCategory(targetTab.id);
      tabButtonRefs.current[targetTab.id]?.focus();
    }
  };

  const handleResetFilters = () => {
    setActiveCategory(ALL_CATEGORIES_ID);
    setDietFilter('all');
    setSearchQuery('');
  };

  return (
    <section
      id="menu"
      aria-labelledby="menu-heading"
      className="w-full scroll-mt-[72px] bg-plum text-ivory md:scroll-mt-20"
    >
      <div className="mx-auto max-w-[1440px] px-5 pt-20 pb-8 sm:px-8 sm:pt-24 sm:pb-10 lg:px-12 lg:pt-28 lg:pb-12">
        <div aria-hidden="true" className="mb-5 h-[1px] w-10 bg-bronze" />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h1
            id="menu-heading"
            className="font-marcellus text-[40px] leading-[1.1] font-normal tracking-[0.01em] text-ivory text-balance sm:text-[52px] lg:text-[64px] lg:leading-[1.06]"
          >
            {content.pages.menuHeading}
          </h1>
          <p className="font-roboto text-[13px] tracking-[0.03em] text-ivory/65 tabular-nums sm:text-[14px]">
            {filteredItems.length === 0
              ? 'No matching dishes'
              : `Showing ${visibleItems.length} of ${filteredItems.length} dishes`}
          </p>
        </div>
      </div>

      <div className="sticky top-[72px] z-30 w-full border-y border-bronze/20 bg-plum/95 backdrop-blur-md md:top-20">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div
            role="tablist"
            aria-label="Menu categories"
            className="no-scrollbar flex snap-x snap-mandatory items-center gap-6 overflow-x-auto scroll-smooth sm:gap-7"
          >
            {allTabs.map((tab, index) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabButtonRefs.current[tab.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls="menu-dish-grid"
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => handleSelectCategory(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  className={`relative shrink-0 snap-start cursor-pointer whitespace-nowrap py-3.5 font-roboto text-[13.5px] tracking-[0.03em] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#CDA67A] sm:py-4 sm:text-[14px] ${
                    isActive ? 'font-medium text-bronze' : 'font-normal text-ivory/72 hover:text-ivory'
                  }`}
                >
                  {tab.label}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-bronze transition-transform duration-200 ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-5 pt-8 pb-20 sm:px-8 sm:pt-10 sm:pb-24 lg:px-12 lg:pt-12 lg:pb-32">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Filter dishes by dietary preference"
            className="inline-flex w-full items-center border border-bronze/30 bg-[#1B0F14]/70 p-1 sm:w-auto"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'veg', label: 'Veg' },
                { id: 'non-veg', label: 'Non-Veg' },
              ] as const
            ).map((option) => {
              const isActive = dietFilter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setDietFilter(option.id)}
                  className={`inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap px-4 py-1.5 font-roboto text-[13px] tracking-[0.025em] transition-colors sm:flex-initial sm:px-5 ${
                    isActive ? 'bg-bronze font-medium text-plum' : 'text-ivory/80 hover:text-ivory'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:max-w-[320px]">
            <label htmlFor="menu-search" className="sr-only">
              Search dishes
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-bronze/75"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <input
              id="menu-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes..."
              className="min-h-[46px] w-full border border-bronze/30 bg-[#1B0F14]/70 pr-10 pl-10 font-roboto text-[14px] text-ivory placeholder:text-ivory/45 focus:border-bronze focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center text-ivory/65 hover:text-bronze"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div id="menu-dish-grid" key={`${activeCategory}-${dietFilter}`} className="vue-menu-fade mt-8 sm:mt-10">
          {visibleItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center border border-bronze/20 bg-[#1B0F14]/45 px-6 py-16 text-center">
              <p className="font-marcellus text-[22px] text-ivory">No dishes found</p>
              <p className="mt-2 font-roboto text-[14px] text-ivory/65">
                Try clearing your search or choosing another filter.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-6 inline-flex min-h-[44px] cursor-pointer items-center justify-center border border-bronze px-6 py-2.5 font-marcellus text-[14px] tracking-[0.05em] text-ivory hover:bg-bronze/15"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6">
              {visibleItems.map((item) => (
                <article
                  key={item.id}
                  className={`group flex flex-col gap-4 border border-bronze/18 bg-[#2A1920]/75 p-4 transition-[background-color,border-color] duration-200 hover:border-bronze/48 hover:bg-[#311D25] sm:flex-row sm:items-stretch sm:gap-5 sm:p-5 ${
                    item.soldOut ? 'opacity-70' : ''
                  }`}
                >
                  <DishPhoto item={item} />

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-marcellus text-[19px] leading-[1.25] font-normal tracking-[0.01em] text-ivory sm:text-[21px]">
                        {item.name}
                      </h2>
                      <DietMark diet={item.diet} />
                    </div>

                    <p className="mt-2 font-roboto text-[14px] leading-[1.6] text-ivory/76">
                      {item.description}
                    </p>

                    {item.includes && item.includes.length > 0 && (
                      <p className="mt-3 border-t border-bronze/18 pt-2.5 font-roboto text-[12.5px] leading-[1.65] text-ivory/70">
                        <span className="font-medium text-bronze">Includes: </span>
                        {item.includes.join(' · ')}
                      </p>
                    )}

                    <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                      <p className="font-roboto text-[13px] font-medium tracking-[0.04em] text-bronze tabular-nums">
                        {item.priceLabel}
                      </p>
                      {item.soldOut && (
                        <span className="border border-[#E6A48C]/50 px-2 py-0.5 font-roboto text-[11px] tracking-[0.04em] text-[#E6A48C]">
                          Sold out
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {hasMore && (
          <div className="mt-12 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + INITIAL_VISIBLE_COUNT)}
              className="inline-flex min-h-[50px] cursor-pointer items-center justify-center border border-bronze bg-transparent px-9 py-3 font-marcellus text-[15px] tracking-[0.05em] text-ivory transition-colors hover:bg-bronze/15"
            >
              View More
              <span className="ml-2 font-roboto text-[12px] tracking-[0.03em] text-bronze tabular-nums">
                ({remainingCount})
              </span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
