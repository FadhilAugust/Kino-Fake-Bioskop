import { FormEvent, useState } from 'react';
import { Minus, Pencil, Plus, Trash2, X } from 'lucide-react';
import { ConcessionCategory, ConcessionItem } from '../../types';
import { formatIdr } from '../../utils/format';

interface ConcessionsTabProps {
  items: ConcessionItem[];
  onSaveItem: (item: ConcessionItem) => void;
  onDeleteItem: (itemId: string) => void;
  onToggleInStock: (itemId: string) => void;
  onAdjustStock: (itemId: string, delta: number) => void;
}

const CATEGORIES: ConcessionCategory[] = ['Popcorn', 'Drinks', 'Combos', 'Snacks'];

export function ConcessionsTab({
  items,
  onSaveItem,
  onDeleteItem,
  onToggleInStock,
  onAdjustStock,
}: ConcessionsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ConcessionCategory>('Popcorn');
  const [priceIdr, setPriceIdr] = useState('45000');
  const [stock, setStock] = useState('30');
  const [description, setDescription] = useState('');
  const [filterCat, setFilterCat] = useState<'All' | ConcessionCategory>('All');
  const [notice, setNotice] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategory('Popcorn');
    setPriceIdr('45000');
    setStock('30');
    setDescription('');
  };

  const handleEdit = (item: ConcessionItem) => {
    setEditingId(item.id);
    setName(item.name);
    setCategory(item.category);
    setPriceIdr(String(item.priceIdr));
    setStock(String(item.stock));
    setDescription(item.description || '');
    setNotice(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    const numericPrice = Math.max(5000, Math.round(Number(priceIdr) || 0));
    const numericStock = Math.max(0, Math.round(Number(stock) || 0));

    const item: ConcessionItem = {
      id: editingId || `con-${Date.now()}`,
      name: trimmedName,
      category,
      priceIdr: numericPrice,
      stock: numericStock,
      inStock: numericStock > 0,
      description: description.trim() || undefined,
    };

    onSaveItem(item);
    setNotice(
      editingId
        ? `${trimmedName} updated and synced to checkout.`
        : `${trimmedName} added to F&B menu.`
    );
    resetForm();
  };

  const visibleItems =
    filterCat === 'All' ? items : items.filter((i) => i.category === filterCat);

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Add / Edit Concession Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm sm:text-base font-semibold text-[#F5F5F7]">
            {editingId ? 'Edit F&B Item' : 'Add Concession Item'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs text-[#9CA3AF] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <label className="space-y-1.5 text-xs text-[#9CA3AF] sm:col-span-2">
            <span>Item Name</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Caramel Popcorn (Large)"
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] placeholder:text-[#9CA3AF]/50 focus:border-white/30 focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ConcessionCategory)}
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] focus:border-white/30 focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Price (IDR)</span>
            <input
              type="number"
              required
              min={5000}
              step={1000}
              value={priceIdr}
              onChange={(e) => setPriceIdr(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] tabular-nums focus:border-white/30 focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF] sm:col-span-2">
            <span>Short Description (optional)</span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Warm buttered kernels with sea salt"
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] placeholder:text-[#9CA3AF]/50 focus:border-white/30 focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Stock Count</span>
            <input
              type="number"
              required
              min={0}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] tabular-nums focus:border-white/30 focus:outline-none"
            />
          </label>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#F5F5F7] text-[#0B0D12] text-sm font-semibold hover:bg-white transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{editingId ? 'Save Item' : 'Add Item'}</span>
            </button>
          </div>
        </div>

        {notice && (
          <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3.5 py-2">
            {notice}
          </p>
        )}
      </form>

      {/* Inventory Table */}
      <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-display text-sm font-semibold text-[#F5F5F7]">
            Concessions Inventory ({visibleItems.length})
          </h3>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10 overflow-x-auto no-scrollbar">
            {(['All', ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  filterCat === cat
                    ? 'bg-[#F5F5F7] text-[#0B0D12]'
                    : 'text-[#9CA3AF] hover:text-[#F5F5F7]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/8 text-[#9CA3AF]">
              <tr>
                <th className="py-3 px-5 font-medium">Item</th>
                <th className="py-3 px-3 font-medium">Category</th>
                <th className="py-3 px-3 font-medium text-right">Price</th>
                <th className="py-3 px-3 font-medium text-center">Stock</th>
                <th className="py-3 px-3 font-medium text-center">Availability</th>
                <th className="py-3 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {visibleItems.map((item) => {
                const available = item.inStock && item.stock > 0;
                return (
                  <tr
                    key={item.id}
                    className="hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3 px-5">
                      <p className="font-medium text-[#F5F5F7]">{item.name}</p>
                      {item.description && (
                        <p className="text-[11px] text-[#9CA3AF] line-clamp-1">
                          {item.description}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3 text-[#9CA3AF] whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="py-3 px-3 text-right text-[#F5F5F7] font-medium tabular-nums whitespace-nowrap">
                      {formatIdr(item.priceIdr)}
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.05] border border-white/10 p-0.5">
                        <button
                          type="button"
                          onClick={() => onAdjustStock(item.id, -1)}
                          aria-label={`Decrease stock for ${item.name}`}
                          className="w-6 h-6 rounded flex items-center justify-center text-[#D1D5DB] hover:bg-white/10 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-[#F5F5F7] font-semibold tabular-nums">
                          {item.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => onAdjustStock(item.id, 1)}
                          aria-label={`Increase stock for ${item.name}`}
                          className="w-6 h-6 rounded flex items-center justify-center text-[#D1D5DB] hover:bg-white/10 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onToggleInStock(item.id)}
                        className={`px-3 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                          available
                            ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                            : 'bg-red-500/12 border-red-500/30 text-red-300 hover:bg-red-500/20'
                        }`}
                      >
                        {available ? 'In Stock' : 'Sold Out'}
                      </button>
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          aria-label={`Edit ${item.name}`}
                          className="p-1.5 rounded-lg bg-white/[0.05] border border-white/10 text-[#D1D5DB] hover:text-white hover:bg-white/[0.12] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="p-1.5 rounded-lg bg-white/[0.05] border border-white/10 text-[#9CA3AF] hover:text-red-300 hover:border-red-500/30 hover:bg-red-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
