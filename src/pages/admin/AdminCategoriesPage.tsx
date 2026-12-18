import React, { useEffect, useState } from 'react';
import { Pencil, Plus, X } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { PriorityLabel } from '../../components/StatusBadge';
import { adminApi, categoryApi, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Category, Priority } from '../../types/campusflow';

export const AdminCategoriesPage: React.FC = () => {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    defaultPriority: 'MEDIUM' as Priority,
    slaHours: 24,
    active: true,
  });

  const load = () => {
    categoryApi
      .list()
      .then(setCategories)
      .catch((err) => showToast(extractApiError(err), 'error'));
  };

  useEffect(load, [showToast]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', description: '', defaultPriority: 'MEDIUM', slaHours: 24, active: true });
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      description: cat.description,
      defaultPriority: cat.defaultPriority,
      slaHours: cat.slaHours,
      active: cat.active,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await adminApi.updateCategory(editing.id, form);
        showToast('Category updated.', 'success');
      } else {
        await adminApi.createCategory(form);
        showToast('Category created.', 'success');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(extractApiError(err), 'error');
    }
  };

  return (
    <DashboardLayout
      title="Complaint Categories & SLA Targets"
      breadcrumb="Categories"
      action={
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      }
    >
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Default Priority</th>
                <th className="py-3 px-4">SLA Target</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {categories.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <p className="font-medium text-slate-900">{c.name}</p>
                    <p className="text-xs text-slate-500">{c.description}</p>
                  </td>
                  <td className="py-3 px-4"><PriorityLabel priority={c.defaultPriority} /></td>
                  <td className="py-3 px-4 font-mono text-xs tabular-nums">{c.slaHours}h</td>
                  <td className="py-3 px-4 text-xs font-medium">
                    <span className={c.active ? 'text-emerald-700' : 'text-slate-400'}>
                      {c.active ? 'Active' : 'Archived'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-slate-300 rounded hover:bg-slate-50"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900">
                {editing ? 'Edit Category' : 'New Complaint Category'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Category Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Default Priority</label>
                  <select
                    value={form.defaultPriority}
                    onChange={(e) => setForm({ ...form, defaultPriority: e.target.value as Priority })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">SLA Target (Hours)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.slaHours}
                    onChange={(e) => setForm({ ...form, slaHours: Number(e.target.value) })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />
                <span>Category active for student submissions</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
