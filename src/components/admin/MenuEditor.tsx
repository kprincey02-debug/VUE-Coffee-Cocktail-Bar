import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import type { CmsMenuCategory, CmsMenuItem } from '../../types/cms';
import { isLegacyEphemeralUploadUrl } from '../../lib/cloudMedia';
import { CloudImg } from '../CloudImg';
import { ImageUploadField } from './ImageUploadField';

interface MenuEditorProps {
  categories: CmsMenuCategory[];
  items: CmsMenuItem[];
  token: string;
  onChangeCategories: (next: CmsMenuCategory[]) => void;
  onChangeItems: (next: CmsMenuItem[]) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function MenuEditor({
  categories,
  items,
  token,
  onChangeCategories,
  onChangeItems,
  onNotify,
}: MenuEditorProps) {
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [newCatLabel, setNewCatLabel] = useState('');
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);
  const [confirmDeleteItemId, setConfirmDeleteItemId] = useState<string | null>(null);

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...items]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .filter((item) => {
        if (selectedCat !== 'all' && item.categoryId !== selectedCat) return false;
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.priceLabel.toLowerCase().includes(q)
        );
      });
  }, [items, selectedCat, query]);

  const handleAddCategory = () => {
    const label = newCatLabel.trim();
    if (!label) return;
    const id = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || `cat-${Date.now()}`;
    if (categories.some((c) => c.id === id)) {
      onNotify('error', 'A category with that name already exists.');
      return;
    }
    const next: CmsMenuCategory[] = [
      ...categories,
      { id, label, sortOrder: categories.length, hidden: false },
    ];
    onChangeCategories(next);
    setNewCatLabel('');
    setSelectedCat(id);
    onNotify('success', `Category "${label}" added. Remember to click Save & Publish.`);
  };

  const handleMoveCategory = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= sortedCategories.length) return;
    const list = [...sortedCategories];
    [list[index], list[target]] = [list[target], list[index]];
    onChangeCategories(list.map((c, idx) => ({ ...c, sortOrder: idx })));
  };

  const handleDeleteCategory = (cat: CmsMenuCategory) => {
    const attachedCount = items.filter((i) => i.categoryId === cat.id).length;
    onChangeCategories(
      sortedCategories.filter((c) => c.id !== cat.id).map((c, idx) => ({ ...c, sortOrder: idx }))
    );
    if (attachedCount > 0) {
      onChangeItems(items.filter((i) => i.categoryId !== cat.id));
    }
    if (selectedCat === cat.id) setSelectedCat('all');
    setConfirmDeleteCatId(null);
    onNotify('success', `Category "${cat.label}" removed. Click Save & Publish to update Cloud.`);
  };

  const handleAddDish = () => {
    const defaultCat =
      selectedCat !== 'all' ? selectedCat : sortedCategories[0]?.id || 'new-dishes';
    const id = `dish-${Date.now()}`;
    const newDish: CmsMenuItem = {
      id,
      categoryId: defaultCat,
      name: 'New Dish',
      description: 'Add a short, appetizing description.',
      diet: 'veg',
      priceLabel: '₹295',
      photo: '',
      photoAlt: 'New Dish',
      isIllustrative: false,
      featuredOnHome: false,
      soldOut: false,
      hidden: false,
      sortOrder: items.length,
    };
    onChangeItems([newDish, ...items]);
    setExpandedItemId(id);
    onNotify('success', 'New dish added. Edit details below and click Save & Publish.');
  };

  const updateItem = (id: string, patch: Partial<CmsMenuItem>) => {
    onChangeItems(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const deleteItem = (item: CmsMenuItem) => {
    onChangeItems(items.filter((i) => i.id !== item.id));
    if (expandedItemId === item.id) setExpandedItemId(null);
    setConfirmDeleteItemId(null);
    onNotify('success', `Deleted "${item.name}". Click Save & Publish to update Cloud.`);
  };

  const handleExportCsv = () => {
    const header = ['Name', 'Category', 'Diet', 'Price', 'Description', 'FeaturedOnHome', 'SoldOut', 'Hidden', 'Photo'];
    const catMap = new Map(categories.map((c) => [c.id, c.label]));
    const rows = items.map((i) => [
      i.name,
      catMap.get(i.categoryId) ?? i.categoryId,
      i.diet,
      i.priceLabel,
      i.description,
      String(i.featuredOnHome),
      String(i.soldOut),
      String(i.hidden),
      i.photo ?? '',
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vue-menu.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Categories Manager */}
      <section className="border border-[#CDA67A]/25 bg-[#2A1920] p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-marcellus text-[22px] text-[#F4E9DF]">Menu Categories</h2>
            <p className="font-roboto text-[13px] text-[#F4E9DF]/68">
              Add, reorder, rename, hide, or delete menu categories.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newCatLabel}
              onChange={(e) => setNewCatLabel(e.target.value)}
              placeholder="New category name"
              className="min-h-[42px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3 font-roboto text-[13.5px] text-[#F4E9DF] placeholder:text-[#F4E9DF]/35 focus:border-[#CDA67A] focus:outline-none sm:w-[200px]"
            />
            <button
              type="button"
              onClick={handleAddCategory}
              className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-1.5 bg-[#CDA67A] px-4 font-roboto text-[13px] font-medium text-[#22141A] hover:bg-[#D8B58D]"
            >
              <Plus className="h-4 w-4" />
              <span>Add</span>
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sortedCategories.map((cat, idx) => (
            <div
              key={cat.id}
              className={`flex items-center gap-2 border px-3 py-2 ${
                selectedCat === cat.id
                  ? 'border-[#CDA67A] bg-[#36202A]'
                  : 'border-[#CDA67A]/20 bg-[#1B0F14]/70'
              }`}
            >
              <input
                type="text"
                value={cat.label}
                onChange={(e) =>
                  onChangeCategories(
                    categories.map((c) => (c.id === cat.id ? { ...c, label: e.target.value } : c))
                  )
                }
                className="min-w-0 flex-1 bg-transparent font-roboto text-[13.5px] text-[#F4E9DF] focus:outline-none"
              />
              <button
                type="button"
                title="Move up"
                onClick={() => handleMoveCategory(idx, -1)}
                className="cursor-pointer p-1 text-[#F4E9DF]/60 hover:text-[#CDA67A]"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Move down"
                onClick={() => handleMoveCategory(idx, 1)}
                className="cursor-pointer p-1 text-[#F4E9DF]/60 hover:text-[#CDA67A]"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title={cat.hidden ? 'Show category' : 'Hide category'}
                onClick={() =>
                  onChangeCategories(
                    categories.map((c) => (c.id === cat.id ? { ...c, hidden: !c.hidden } : c))
                  )
                }
                className={`cursor-pointer p-1 ${
                  cat.hidden ? 'text-[#E6A48C]' : 'text-[#F4E9DF]/60 hover:text-[#CDA67A]'
                }`}
              >
                {cat.hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
              {confirmDeleteCatId === cat.id ? (
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat)}
                    className="cursor-pointer bg-[#B43E32] px-2 py-1 font-roboto text-[11px] font-medium text-white"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteCatId(null)}
                    className="cursor-pointer border border-[#CDA67A]/30 px-2 py-1 font-roboto text-[11px] text-[#F4E9DF]/80"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  title="Delete category"
                  onClick={() => setConfirmDeleteCatId(cat.id)}
                  className="cursor-pointer p-1 text-[#F4E9DF]/50 hover:text-[#E6A48C]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Dishes Manager */}
      <section className="border border-[#CDA67A]/25 bg-[#2A1920] p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-marcellus text-[22px] text-[#F4E9DF]">
              Dishes & Prices ({filteredItems.length})
            </h2>
            <p className="font-roboto text-[13px] text-[#F4E9DF]/68">
              Click any dish to edit its photo, name, description, price, or visibility.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 border border-[#CDA67A]/40 px-4 font-roboto text-[13px] text-[#F4E9DF] hover:bg-[#CDA67A]/12"
            >
              <Download className="h-4 w-4 text-[#CDA67A]" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={handleAddDish}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 bg-[#CDA67A] px-5 font-roboto text-[13px] font-medium text-[#22141A] hover:bg-[#D8B58D]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Dish</span>
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <select
            value={selectedCat}
            onChange={(e) => setSelectedCat(e.target.value)}
            className="min-h-[44px] border border-[#CDA67A]/35 bg-[#1B0F14] px-3.5 font-roboto text-[14px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none sm:w-[220px]"
          >
            <option value="all">All Categories ({items.length})</option>
            {sortedCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label} ({items.filter((i) => i.categoryId === c.id).length})
              </option>
            ))}
          </select>

          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#CDA67A]/70" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes by name, description, or price…"
              className="min-h-[44px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] pr-4 pl-10 font-roboto text-[14px] text-[#F4E9DF] placeholder:text-[#F4E9DF]/40 focus:border-[#CDA67A] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {filteredItems.map((item) => {
            const isExpanded = expandedItemId === item.id;
            return (
              <div
                key={item.id}
                className="border border-[#CDA67A]/20 bg-[#1B0F14]/75 transition-colors hover:border-[#CDA67A]/40"
              >
                <div className="flex flex-wrap items-center gap-3 p-3.5 sm:flex-nowrap">
                  <div className="h-14 w-[74px] shrink-0 overflow-hidden border border-[#CDA67A]/20 bg-[#2A1920]">
                    {item.photo && !isLegacyEphemeralUploadUrl(item.photo) ? (
                      <CloudImg
                        src={item.photo}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center px-1 text-center font-roboto text-[9.5px] leading-tight text-[#F4E9DF]/45">
                        {isLegacyEphemeralUploadUrl(item.photo) ? 'Re-upload' : 'No Photo'}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-marcellus text-[17px] text-[#F4E9DF]">
                        {item.name}
                      </p>
                      <span
                        className={`inline-block h-2.5 w-2.5 rounded-full ${
                          item.diet === 'veg' ? 'bg-[#4CAF70]' : 'bg-[#C47448]'
                        }`}
                        title={item.diet === 'veg' ? 'Vegetarian' : 'Non-Vegetarian'}
                      />
                      {item.featuredOnHome && (
                        <span className="inline-flex items-center gap-1 border border-[#CDA67A]/50 px-1.5 py-0.5 font-roboto text-[10px] text-[#CDA67A]">
                          <Star className="h-2.5 w-2.5 fill-current" /> Home
                        </span>
                      )}
                      {item.soldOut && (
                        <span className="border border-[#E6A48C]/50 px-1.5 py-0.5 font-roboto text-[10px] text-[#E6A48C]">
                          Sold out
                        </span>
                      )}
                      {item.hidden && (
                        <span className="border border-[#F4E9DF]/30 px-1.5 py-0.5 font-roboto text-[10px] text-[#F4E9DF]/60">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-roboto text-[12.5px] text-[#CDA67A] tabular-nums">
                      {item.priceLabel}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedItemId(isExpanded ? null : item.id)}
                      className="min-h-[38px] cursor-pointer border border-[#CDA67A]/40 px-4 font-roboto text-[13px] text-[#F4E9DF] hover:bg-[#CDA67A] hover:text-[#22141A]"
                    >
                      {isExpanded ? 'Close' : 'Edit'}
                    </button>
                    {confirmDeleteItemId === item.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => deleteItem(item)}
                          className="min-h-[38px] cursor-pointer bg-[#B43E32] px-3 font-roboto text-[12px] font-medium text-white"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteItemId(null)}
                          className="min-h-[38px] cursor-pointer border border-[#CDA67A]/35 px-3 font-roboto text-[12px] text-[#F4E9DF]/80"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        title="Delete dish"
                        onClick={() => setConfirmDeleteItemId(item.id)}
                        className="inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center border border-[#E6A48C]/35 text-[#E6A48C] hover:bg-[#3D1F22]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="space-y-5 border-t border-[#CDA67A]/18 bg-[#23141A] p-4 sm:p-6">
                    <ImageUploadField
                      label="Dish Photo"
                      value={item.photo ?? ''}
                      token={token}
                      alt={item.photoAlt ?? item.name}
                      aspectClass={item.photoAspect ?? 'aspect-[4/3]'}
                      fit={item.photoFit ?? 'cover'}
                      onChangeUrl={(url) =>
                        updateItem(item.id, { photo: url, isIllustrative: false })
                      }
                      onChangeAlt={(alt) => updateItem(item.id, { photoAlt: alt })}
                      onChangeAspect={(photoAspect) => updateItem(item.id, { photoAspect })}
                      onChangeFit={(photoFit) => updateItem(item.id, { photoFit })}
                      onNotify={onNotify}
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block font-roboto text-[12.5px] text-[#F4E9DF]/80">
                          Dish Name
                        </label>
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => updateItem(item.id, { name: e.target.value })}
                          className="min-h-[44px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3 font-roboto text-[14px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block font-roboto text-[12.5px] text-[#F4E9DF]/80">
                          Price Label
                        </label>
                        <input
                          type="text"
                          value={item.priceLabel}
                          onChange={(e) => updateItem(item.id, { priceLabel: e.target.value })}
                          placeholder="e.g. ₹295"
                          className="min-h-[44px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3 font-roboto text-[14px] text-[#F4E9DF] tabular-nums focus:border-[#CDA67A] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block font-roboto text-[12.5px] text-[#F4E9DF]/80">
                          Veg / Non-Veg
                        </label>
                        <select
                          value={item.diet}
                          onChange={(e) =>
                            updateItem(item.id, { diet: e.target.value as 'veg' | 'non-veg' })
                          }
                          className="min-h-[44px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3 font-roboto text-[14px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
                        >
                          <option value="veg">Veg</option>
                          <option value="non-veg">Non-Veg</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1.5 block font-roboto text-[12.5px] text-[#F4E9DF]/80">
                          Category
                        </label>
                        <select
                          value={item.categoryId}
                          onChange={(e) => updateItem(item.id, { categoryId: e.target.value })}
                          className="min-h-[44px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3 font-roboto text-[14px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
                        >
                          {sortedCategories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block font-roboto text-[12.5px] text-[#F4E9DF]/80">
                          Description
                        </label>
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => updateItem(item.id, { description: e.target.value })}
                          className="min-h-[44px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3 font-roboto text-[14px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-x-6 gap-y-3 pt-1 font-roboto text-[13.5px] text-[#F4E9DF]/88">
                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={item.featuredOnHome}
                          onChange={(e) =>
                            updateItem(item.id, { featuredOnHome: e.target.checked })
                          }
                          className="h-4 w-4 accent-[#CDA67A]"
                        />
                        <span>Show on Home page</span>
                      </label>

                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={item.soldOut}
                          onChange={(e) => updateItem(item.id, { soldOut: e.target.checked })}
                          className="h-4 w-4 accent-[#CDA67A]"
                        />
                        <span>Sold out</span>
                      </label>

                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={item.hidden}
                          onChange={(e) => updateItem(item.id, { hidden: e.target.checked })}
                          className="h-4 w-4 accent-[#CDA67A]"
                        />
                        <span>Hide from website</span>
                      </label>

                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(item.isIllustrative)}
                          onChange={(e) =>
                            updateItem(item.id, { isIllustrative: e.target.checked })
                          }
                          className="h-4 w-4 accent-[#CDA67A]"
                        />
                        <span>Show "Illustrative image" tag</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
