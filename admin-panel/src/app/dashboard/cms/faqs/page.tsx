'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { cmsAdminService, CmsFaq, CmsCategory } from '@/lib/api';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  GripVertical,
  Filter,
  X,
  HelpCircle,
  ThumbsUp,
  ThumbsDown,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';

export default function CmsFaqsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [faqs, setFaqs] = useState<CmsFaq[]>([]);
  const [categories, setCategories] = useState<CmsCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingFaq, setEditingFaq] = useState<CmsFaq | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('');

  // Form state
  const [formData, setFormData] = useState({
    question: '',
    answer: '',
    categoryId: undefined as number | undefined,
    sortOrder: 0,
    isActive: true,
  });

  const fetchFaqs = useCallback(async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (filterCategory) params.categoryId = Number(filterCategory);
      const response = await cmsAdminService.getFaqs(params);
      // Handle both formats: array directly or {success, data}
      const data = response.data || response;
      if (Array.isArray(data)) {
        setFaqs(data);
      } else if (response.success && response.data) {
        setFaqs(response.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, [filterCategory]);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await cmsAdminService.getCategories('faq');
      const data = response.data || response;
      if (Array.isArray(data)) {
        setCategories(data);
      } else if (response.success && response.data) {
        setCategories(response.data);
      }
    } catch (err) {
      console.error('Failed to fetch categories:', err);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchFaqs();
      fetchCategories();
    }
  }, [isAuthenticated, fetchFaqs, fetchCategories]);

  const resetForm = () => {
    setFormData({
      question: '',
      answer: '',
      categoryId: undefined,
      sortOrder: 0,
      isActive: true,
    });
    setEditingFaq(null);
  };

  const handleEdit = (faq: CmsFaq) => {
    setEditingFaq(faq);
    setFormData({
      question: faq.question,
      answer: faq.answer,
      categoryId: faq.categoryId,
      sortOrder: faq.sortOrder,
      isActive: faq.isActive,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingFaq) {
        await cmsAdminService.updateFaq(editingFaq.faqId, formData);
      } else {
        await cmsAdminService.createFaq(formData);
      }

      setShowModal(false);
      resetForm();
      fetchFaqs();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể lưu FAQ');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa FAQ này?')) return;
    try {
      await cmsAdminService.deleteFaq(id);
      fetchFaqs();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể xóa FAQ');
    }
  };

  const toggleActive = async (faq: CmsFaq) => {
    try {
      await cmsAdminService.updateFaq(faq.faqId, { isActive: !faq.isActive });
      fetchFaqs();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể cập nhật FAQ');
    }
  };

  const filteredFaqs = faqs.filter(
    (faq) =>
      faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Group FAQs by category
  const groupedFaqs = filteredFaqs.reduce((acc, faq) => {
    const categoryName = faq.category?.name || 'Chưa phân loại';
    if (!acc[categoryName]) {
      acc[categoryName] = [];
    }
    acc[categoryName].push(faq);
    return acc;
  }, {} as Record<string, CmsFaq[]>);

  if (!isAuthenticated) return null;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Quản lý FAQ</h1>
            <p className="text-gray-600">Câu hỏi thường gặp</p>
          </div>
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
          >
            <Plus className="h-5 w-5" />
            Thêm FAQ
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-red-500" />
            <p className="text-red-600">{error}</p>
            <button onClick={() => setError(null)} className="ml-auto">
              <X className="h-5 w-5 text-red-500" />
            </button>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-xl p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Tìm kiếm FAQ..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-gray-400" />
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="">Tất cả danh mục</option>
                {categories.map((cat) => (
                  <option key={cat.categoryId} value={cat.categoryId}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* FAQ List */}
        <div className="space-y-6">
          {loading ? (
            <div className="bg-white rounded-xl p-8 shadow-sm text-center">
              <div className="animate-spin h-8 w-8 border-4 border-red-500 border-t-transparent rounded-full mx-auto" />
              <p className="mt-4 text-gray-600">Đang tải...</p>
            </div>
          ) : Object.keys(groupedFaqs).length === 0 ? (
            <div className="bg-white rounded-xl p-8 shadow-sm text-center">
              <HelpCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">Chưa có FAQ nào</p>
              <button
                onClick={() => setShowModal(true)}
                className="mt-4 text-red-600 hover:text-red-700 font-medium"
              >
                Thêm FAQ đầu tiên
              </button>
            </div>
          ) : (
            Object.entries(groupedFaqs).map(([category, categoryFaqs]) => (
              <div key={category} className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="bg-gray-50 px-6 py-3 border-b">
                  <h3 className="font-semibold text-gray-900">{category}</h3>
                  <p className="text-sm text-gray-500">{categoryFaqs.length} câu hỏi</p>
                </div>
                <div className="divide-y divide-gray-100">
                  {categoryFaqs.map((faq) => (
                    <div
                      key={faq.faqId}
                      className={`p-4 hover:bg-gray-50 ${!faq.isActive ? 'opacity-50' : ''}`}
                    >
                      <div className="flex items-start gap-4">
                        <div className="text-gray-300 cursor-move">
                          <GripVertical className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-gray-900">{faq.question}</h4>
                          <p className="text-gray-600 text-sm mt-1 line-clamp-2">{faq.answer}</p>
                          <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <ThumbsUp className="h-3 w-3 text-green-500" />
                              {faq.helpfulCount}
                            </span>
                            <span className="flex items-center gap-1">
                              <ThumbsDown className="h-3 w-3 text-red-500" />
                              {faq.notHelpfulCount}
                            </span>
                            <span>Thứ tự: {faq.sortOrder}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => toggleActive(faq)}
                            className={`p-2 rounded-lg transition-colors ${
                              faq.isActive
                                ? 'text-green-600 hover:bg-green-50'
                                : 'text-gray-400 hover:bg-gray-100'
                            }`}
                            title={faq.isActive ? 'Đang hiển thị' : 'Đang ẩn'}
                          >
                            {faq.isActive ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                          </button>
                          <button
                            onClick={() => handleEdit(faq)}
                            className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Chỉnh sửa"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(faq.faqId)}
                            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Xóa"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                {editingFaq ? 'Chỉnh sửa FAQ' : 'Thêm FAQ mới'}
              </h2>
              <button
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Câu hỏi *
                </label>
                <input
                  type="text"
                  value={formData.question}
                  onChange={(e) => setFormData((prev) => ({ ...prev, question: e.target.value }))}
                  required
                  placeholder="VD: Làm thế nào để đổi thưởng?"
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Câu trả lời *
                </label>
                <textarea
                  value={formData.answer}
                  onChange={(e) => setFormData((prev) => ({ ...prev, answer: e.target.value }))}
                  rows={5}
                  required
                  placeholder="Nhập câu trả lời chi tiết..."
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Danh mục
                  </label>
                  <select
                    value={formData.categoryId || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        categoryId: e.target.value ? Number(e.target.value) : undefined,
                      }))
                    }
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="">Chọn danh mục</option>
                    {categories.map((cat) => (
                      <option key={cat.categoryId} value={cat.categoryId}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Thứ tự hiển thị
                  </label>
                  <input
                    type="number"
                    value={formData.sortOrder}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, sortOrder: Number(e.target.value) }))
                    }
                    min={0}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, isActive: e.target.checked }))
                    }
                    className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                  />
                  <span className="text-sm text-gray-700">Hiển thị trên website</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  {editingFaq ? 'Cập nhật' : 'Thêm FAQ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
