'use client';

import { useEffect, useState, useCallback, lazy, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { cmsAdminService, CmsCareer } from '@/lib/api';

// Lazy load RichTextEditor
const RichTextEditor = lazy(() => import('@/components/editor/RichTextEditor'));
import {
  Plus,
  Search,
  Edit,
  Trash2,
  MapPin,
  Clock,
  Calendar,
  Filter,
  X,
  Briefcase,
  Users,
  AlertCircle,
  DollarSign,
} from 'lucide-react';

type CareerStatus = 'draft' | 'published' | 'closed';
type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'internship' | 'remote';
type ExperienceLevel = 'fresher' | 'junior' | 'mid' | 'senior' | 'lead' | 'manager';

const statusLabels: Record<CareerStatus, { label: string; color: string; bg: string }> = {
  published: { label: 'Đang tuyển', color: 'text-green-600', bg: 'bg-green-100' },
  closed: { label: 'Đã đóng', color: 'text-red-600', bg: 'bg-red-100' },
  draft: { label: 'Nháp', color: 'text-gray-600', bg: 'bg-gray-100' },
};

const employmentTypeLabels: Record<EmploymentType, string> = {
  'full-time': 'Toàn thời gian',
  'part-time': 'Bán thời gian',
  contract: 'Hợp đồng',
  internship: 'Thực tập',
  remote: 'Remote',
};

const experienceLevelLabels: Record<ExperienceLevel, string> = {
  fresher: 'Fresher',
  junior: 'Junior',
  mid: 'Middle',
  senior: 'Senior',
  lead: 'Lead',
  manager: 'Manager',
};

export default function CmsCareersPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [careers, setCareers] = useState<CmsCareer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingCareer, setEditingCareer] = useState<CmsCareer | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    department: '',
    location: '',
    employmentType: 'full-time' as EmploymentType,
    experienceLevel: 'junior' as ExperienceLevel,
    salaryRange: '',
    description: '',
    requirements: '',
    benefits: '',
    status: 'draft' as CareerStatus,
    expiresAt: '',
  });

  const fetchCareers = useCallback(async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (filterStatus) params.status = filterStatus;
      const response = await cmsAdminService.getCareers(params);
      const data = response.data || response;
      if (Array.isArray(data)) {
        setCareers(data);
      } else if (response.success && response.data) {
        setCareers(response.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchCareers();
    }
  }, [isAuthenticated, fetchCareers]);

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const handleTitleChange = (title: string) => {
    setFormData((prev) => ({
      ...prev,
      title,
      slug: generateSlug(title),
    }));
  };

  const resetForm = () => {
    setFormData({
      title: '',
      slug: '',
      department: '',
      location: '',
      employmentType: 'full-time',
      experienceLevel: 'junior',
      salaryRange: '',
      description: '',
      requirements: '',
      benefits: '',
      status: 'draft',
      expiresAt: '',
    });
    setEditingCareer(null);
  };

  const handleEdit = (career: CmsCareer) => {
    setEditingCareer(career);
    setFormData({
      title: career.title,
      slug: career.slug,
      department: career.department || '',
      location: career.location || '',
      employmentType: career.employmentType,
      experienceLevel: career.experienceLevel,
      salaryRange: career.salaryRange || '',
      description: career.description || '',
      requirements: career.requirements || '',
      benefits: career.benefits || '',
      status: career.status,
      expiresAt: career.expiresAt ? career.expiresAt.split('T')[0] : '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        title: formData.title,
        slug: formData.slug,
        department: formData.department || undefined,
        location: formData.location || undefined,
        employmentType: formData.employmentType,
        experienceLevel: formData.experienceLevel,
        salaryRange: formData.salaryRange || undefined,
        description: formData.description || undefined,
        requirements: formData.requirements || undefined,
        benefits: formData.benefits || undefined,
        status: formData.status,
        isFeatured: false,
      };

      if (editingCareer) {
        await cmsAdminService.updateCareer(editingCareer.careerId, data);
      } else {
        await cmsAdminService.createCareer(data);
      }

      setShowModal(false);
      resetForm();
      fetchCareers();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể lưu vị trí');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa vị trí này?')) return;
    try {
      await cmsAdminService.deleteCareer(id);
      fetchCareers();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể xóa vị trí');
    }
  };

  const filteredCareers = careers.filter((career) =>
    career.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    career.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isAuthenticated) return null;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Quản lý tuyển dụng</h1>
            <p className="text-gray-600">Đăng và quản lý vị trí tuyển dụng</p>
          </div>
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
          >
            <Plus className="h-5 w-5" />
            Đăng tuyển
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
                  placeholder="Tìm kiếm vị trí..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-gray-400" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="open">Đang tuyển</option>
                <option value="closed">Đã đóng</option>
                <option value="draft">Nháp</option>
              </select>
            </div>
          </div>
        </div>

        {/* Careers Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin h-8 w-8 border-4 border-red-500 border-t-transparent rounded-full mx-auto" />
              <p className="mt-4 text-gray-600">Đang tải...</p>
            </div>
          ) : filteredCareers.length === 0 ? (
            <div className="p-8 text-center">
              <Briefcase className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">Chưa có vị trí tuyển dụng nào</p>
              <button
                onClick={() => setShowModal(true)}
                className="mt-4 text-red-600 hover:text-red-700 font-medium"
              >
                Đăng tuyển vị trí đầu tiên
              </button>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Vị trí
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Phòng ban
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Loại hình
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Trạng thái
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ứng viên
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredCareers.map((career) => (
                  <tr key={career.careerId} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-gray-900">{career.title}</p>
                        <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                          <MapPin className="h-4 w-4" />
                          {career.location}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-gray-600">{career.department}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <span className="block text-sm text-gray-600">
                          {employmentTypeLabels[career.employmentType]}
                        </span>
                        <span className="block text-xs text-gray-400">
                          {experienceLevelLabels[career.experienceLevel]}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${statusLabels[career.status].bg} ${statusLabels[career.status].color}`}
                      >
                        {statusLabels[career.status].label}
                      </span>
                      {career.expiresAt && (
                        <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                          <Clock className="h-3 w-3" />
                          Hạn: {new Date(career.expiresAt).toLocaleDateString('vi-VN')}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-gray-600">
                        <Users className="h-4 w-4" />
                        0
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(career)}
                          className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Chỉnh sửa"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(career.careerId)}
                          className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Xóa"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                {editingCareer ? 'Chỉnh sửa vị trí' : 'Đăng tuyển mới'}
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
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tiêu đề vị trí *
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    required
                    placeholder="VD: Senior Frontend Developer"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Slug</label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => setFormData((prev) => ({ ...prev, slug: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phòng ban *
                  </label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={(e) => setFormData((prev) => ({ ...prev, department: e.target.value }))}
                    required
                    placeholder="VD: Engineering"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Địa chỉ *
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
                    required
                    placeholder="VD: Hồ Chí Minh"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Loại hình
                  </label>
                  <select
                    value={formData.employmentType}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        employmentType: e.target.value as EmploymentType,
                      }))
                    }
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="full-time">Toàn thời gian</option>
                    <option value="part-time">Bán thời gian</option>
                    <option value="contract">Hợp đồng</option>
                    <option value="internship">Thực tập</option>
                    <option value="remote">Remote</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cấp bậc
                  </label>
                  <select
                    value={formData.experienceLevel}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        experienceLevel: e.target.value as ExperienceLevel,
                      }))
                    }
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="fresher">Fresher</option>
                    <option value="junior">Junior</option>
                    <option value="mid">Middle</option>
                    <option value="senior">Senior</option>
                    <option value="lead">Lead</option>
                    <option value="manager">Manager</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mức lương
                  </label>
                  <input
                    type="text"
                    value={formData.salaryRange}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, salaryRange: e.target.value }))
                    }
                    placeholder="VD: 20-40 triệu"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Trạng thái
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, status: e.target.value as CareerStatus }))
                    }
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="draft">Nháp</option>
                    <option value="published">Đang tuyển</option>
                    <option value="closed">Đã đóng</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Hạn nộp hồ sơ
                  </label>
                  <input
                    type="date"
                    value={formData.expiresAt}
                    onChange={(e) => setFormData((prev) => ({ ...prev, expiresAt: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mô tả công việc *
                  </label>
                  <Suspense fallback={<div className="h-[200px] border rounded-lg animate-pulse bg-gray-50" />}>
                    <RichTextEditor
                      content={formData.description}
                      onChange={(html) =>
                        setFormData((prev) => ({ ...prev, description: html }))
                      }
                      placeholder="Nhập mô tả công việc..."
                    />
                  </Suspense>
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Yêu cầu
                  </label>
                  <Suspense fallback={<div className="h-[200px] border rounded-lg animate-pulse bg-gray-50" />}>
                    <RichTextEditor
                      content={formData.requirements}
                      onChange={(html) =>
                        setFormData((prev) => ({ ...prev, requirements: html }))
                      }
                      placeholder="Nhập yêu cầu ứng viên..."
                    />
                  </Suspense>
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Quyền lợi
                  </label>
                  <Suspense fallback={<div className="h-[200px] border rounded-lg animate-pulse bg-gray-50" />}>
                    <RichTextEditor
                      content={formData.benefits}
                      onChange={(html) =>
                        setFormData((prev) => ({ ...prev, benefits: html }))
                      }
                      placeholder="Nhập quyền lợi..."
                    />
                  </Suspense>
                </div>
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
                  {editingCareer ? 'Cập nhật' : 'Đăng tuyển'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
