'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import StaffLayout from '@/components/layout/StaffLayout';
import { cmsApi } from '@/lib/api';
import { HelpCircle, Plus, Edit, Trash2, ChevronDown, ChevronRight, X } from 'lucide-react';

interface FaqCategory {
  categoryId: number;
  slug: string;
  name: string;
  type: string;
  sortOrder: number;
  isActive: boolean;
}

interface FAQ {
  faqId: number;
  categoryId: number;
  question: string;
  answer: string;
  sortOrder: number;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  category?: FaqCategory;
}

export default function FAQsPage() {
  const router = useRouter();
  const { isAuthenticated, hasPermission } = useAuthStore();
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [categories, setCategories] = useState<FaqCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingFaq, setEditingFaq] = useState<FAQ | null>(null);
  const [expandedIds, setExpandedIds] = useState<number[]>([]);
  const [formData, setFormData] = useState({
    question: '',
    answer: '',
    categoryId: 0,
    sortOrder: 0,
    isActive: true
  });

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    if (!hasPermission('cms_faqs', 'read')) {
      router.push('/dashboard');
      return;
    }
    fetchCategories();
    fetchFAQs();
  }, [isAuthenticated]);

  const fetchCategories = async () => {
    try {
      const response = await cmsApi.getCategories('faq');
      const cats = Array.isArray(response) ? response : (response?.data || []);
      setCategories(cats);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const fetchFAQs = async () => {
    try {
      setLoading(true);
      const response = await cmsApi.getFaqs({ active: 'all' });
      const data = Array.isArray(response) ? response : (response?.data || []);
      setFaqs(data);
    } catch (error) {
      console.error('Failed to fetch FAQs:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (id: number) => {
    setExpandedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const openCreateModal = () => {
    setEditingFaq(null);
    setFormData({
      question: '',
      answer: '',
      categoryId: categories.length > 0 ? categories[0].categoryId : 0,
      sortOrder: faqs.length,
      isActive: true
    });
    setShowModal(true);
  };

  const openEditModal = (faq: FAQ) => {
    setEditingFaq(faq);
    setFormData({
      question: faq.question,
      answer: faq.answer,
      categoryId: faq.categoryId,
      sortOrder: faq.sortOrder ?? 0,
      isActive: faq.isActive
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!formData.question || !formData.answer) {
      alert('Vui lòng nhập đầy đủ thông tin');
      return;
    }
    try {
      const payload = {
        question: formData.question,
        answer: formData.answer,
        categoryId: formData.categoryId || null,
        sortOrder: formData.sortOrder,
        isActive: formData.isActive,
      };
      if (editingFaq) {
        if (!hasPermission('cms_faqs', 'update')) {
          alert('Bạn không có quyền cập nhật');
          return;
        }
        await cmsApi.updateFaq(editingFaq.faqId, payload);
      } else {
        if (!hasPermission('cms_faqs', 'create')) {
          alert('Bạn không có quyền tạo mới');
          return;
        }
        await cmsApi.createFaq(payload);
      }
      setShowModal(false);
      fetchFAQs();
    } catch (error) {
      alert('Không thể lưu');
    }
  };

  const handleDelete = async (id: number) => {
    if (!hasPermission('cms_faqs', 'delete')) {
      alert('Bạn không có quyền xóa');
      return;
    }
    if (!confirm('Bạn có chắc muốn xóa câu hỏi này?')) return;
    try {
      await cmsApi.deleteFaq(id);
      fetchFAQs();
    } catch (error) {
      alert('Không thể xóa');
    }
  };

  // Group FAQs by category — use joined category from backend, or group by categoryId
  const getCategoryName = (faq: FAQ): string => {
    return faq.category?.name || 'Chưa phân loại';
  };

  const groupedFaqs = (() => {
    // Build groups from actual FAQ data
    const groupMap = new Map<number | null, { name: string; items: FAQ[] }>();
    
    for (const faq of faqs) {
      const key = faq.categoryId ?? null;
      if (!groupMap.has(key)) {
        groupMap.set(key, { name: getCategoryName(faq), items: [] });
      }
      groupMap.get(key)!.items.push(faq);
    }
    
    return Array.from(groupMap.entries()).map(([catId, group]) => ({
      categoryId: catId,
      label: group.name,
      items: group.items,
    }));
  })();

  if (!isAuthenticated) return null;

  return (
    <StaffLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Quản lý FAQ</h1>
            <p className="text-gray-500 mt-1">Quản lý câu hỏi thường gặp</p>
          </div>
          {hasPermission('cms_faqs', 'create') && (
            <button 
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <Plus className="h-4 w-4" />
              Thêm FAQ
            </button>
          )}
        </div>

        {/* FAQ List */}
        {loading ? (
          <div className="bg-white rounded-xl shadow p-8 text-center text-gray-500">
            Đang tải...
          </div>
        ) : faqs.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-8 text-center text-gray-500">
            <HelpCircle className="h-12 w-12 mx-auto text-gray-300 mb-2" />
            <p>Chưa có câu hỏi nào</p>
          </div>
        ) : (
          <div className="space-y-6">
            {groupedFaqs.map((group) => (
              <div key={group.categoryId ?? 'none'} className="bg-white rounded-xl shadow overflow-hidden">
                <div className="bg-gray-50 px-4 py-3 border-b">
                  <h2 className="font-semibold text-gray-700">{group.label}</h2>
                </div>
                <div className="divide-y">
                  {group.items.map((faq) => (
                    <div key={faq.faqId} className={!faq.isActive ? 'opacity-60' : ''}>
                      <div 
                        className="p-4 cursor-pointer hover:bg-gray-50 flex items-center justify-between"
                        onClick={() => toggleExpand(faq.faqId)}
                      >
                        <div className="flex items-center gap-3">
                          {expandedIds.includes(faq.faqId) 
                            ? <ChevronDown className="h-5 w-5 text-gray-400" />
                            : <ChevronRight className="h-5 w-5 text-gray-400" />
                          }
                          <span className="font-medium">{faq.question}</span>
                          {!faq.isActive && (
                            <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded">
                              Ẩn
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {hasPermission('cms_faqs', 'update') && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditModal(faq);
                              }}
                              className="p-2 hover:bg-gray-100 rounded"
                            >
                              <Edit className="h-4 w-4 text-blue-500" />
                            </button>
                          )}
                          {hasPermission('cms_faqs', 'delete') && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(faq.faqId);
                              }}
                              className="p-2 hover:bg-gray-100 rounded"
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </button>
                          )}
                        </div>
                      </div>
                      {expandedIds.includes(faq.faqId) && (
                        <div className="px-4 pb-4 pl-12 text-gray-600 whitespace-pre-wrap">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full">
            <div className="border-b p-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingFaq ? 'Sửa FAQ' : 'Thêm FAQ'}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-gray-100 rounded">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Câu hỏi *</label>
                <input
                  type="text"
                  value={formData.question}
                  onChange={(e) => setFormData({ ...formData, question: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="VD: Làm thế nào để nhận cashback?"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Câu trả lời *</label>
                <textarea
                  value={formData.answer}
                  onChange={(e) => setFormData({ ...formData, answer: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  rows={5}
                  placeholder="Nhập câu trả lời..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Danh mục</label>
                  <select
                    value={formData.categoryId}
                    onChange={(e) => setFormData({ ...formData, categoryId: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value={0}>-- Chọn danh mục --</option>
                    {categories.map((cat) => (
                      <option key={cat.categoryId} value={cat.categoryId}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Thứ tự</label>
                  <input
                    type="number"
                    value={formData.sortOrder}
                    onChange={(e) => setFormData({ ...formData, sortOrder: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="rounded"
                />
                <label htmlFor="isActive" className="text-sm">Hiển thị</label>
              </div>
            </div>
            <div className="bg-gray-50 border-t p-4 flex gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 py-2 border rounded-lg hover:bg-gray-100"
              >
                Hủy
              </button>
              <button
                onClick={handleSubmit}
                className="flex-1 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                {editingFaq ? 'Cập nhật' : 'Tạo mới'}
              </button>
            </div>
          </div>
        </div>
      )}
    </StaffLayout>
  );
}
