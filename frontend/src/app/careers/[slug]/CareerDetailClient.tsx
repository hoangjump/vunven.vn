'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon,
  MapPinIcon,
  ClockIcon,
  CurrencyDollarIcon,
  BuildingOffice2Icon,
  CalendarIcon,
  ShareIcon,
  EnvelopeIcon,
} from '@heroicons/react/24/outline';
import { cmsService } from '@/lib/api';
import { sanitizeHtml } from '@/lib/utils/sanitizer';
import toast from 'react-hot-toast';

interface Career {
  careerId: number;
  title: string;
  slug: string;
  department: string;
  location: string;
  employmentType: string;
  salaryRange: string;
  description: string;
  requirements: string;
  benefits: string;
  isFeatured: boolean;
  createdAt: string;
}

export default function CareerDetailClient() {
  const params = useParams();
  const router = useRouter();
  const [career, setCareer] = useState<Career | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (params.slug) {
      loadCareer(params.slug as string);
    }
  }, [params.slug]);

  const loadCareer = async (slug: string) => {
    try {
      const data = await cmsService.getCareerBySlug(slug);
      if (data) {
        setCareer(data);
      } else {
        router.push('/careers');
      }
    } catch (error) {
      console.error('Failed to load career:', error);
      router.push('/careers');
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: career?.title,
          text: `Tuyển dụng: ${career?.title}`,
          url: window.location.href,
        });
      } catch (error) {
        // User cancelled share
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Đã sao chép link');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!career) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-br from-primary-600 to-primary-700 text-white">
        <div className="max-w-4xl mx-auto px-4 py-12">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-primary-100 hover:text-white mb-6 transition-colors"
          >
            <ArrowLeftIcon className="w-5 h-5" />
            Quay lại
          </button>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <span className="inline-block px-3 py-1 bg-white/20 rounded-full text-sm mb-4">
              {career.department}
            </span>
            <h1 className="text-3xl md:text-4xl font-bold mb-6">{career.title}</h1>
            
            <div className="flex flex-wrap gap-4 text-primary-100">
              <span className="flex items-center gap-2">
                <MapPinIcon className="w-5 h-5" />
                {career.location}
              </span>
              <span className="flex items-center gap-2">
                <ClockIcon className="w-5 h-5" />
                {career.employmentType}
              </span>
              {career.salaryRange && (
                <span className="flex items-center gap-2">
                  <CurrencyDollarIcon className="w-5 h-5" />
                  {career.salaryRange}
                </span>
              )}
              <span className="flex items-center gap-2">
                <CalendarIcon className="w-5 h-5" />
                Đăng ngày {new Date(career.createdAt).toLocaleDateString('vi-VN')}
              </span>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2 space-y-8"
          >
            {/* Description */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Mô tả công việc</h2>
              <div 
                className="prose prose-gray max-w-none"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(career.description) }}
              />
            </div>

            {/* Requirements */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Yêu cầu</h2>
              <div 
                className="prose prose-gray max-w-none"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(career.requirements) }}
              />
            </div>

            {/* Benefits */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Quyền lợi</h2>
              <div 
                className="prose prose-gray max-w-none"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(career.benefits) }}
              />
            </div>
          </motion.div>

          {/* Sidebar */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-4"
          >
            {/* Apply Card */}
            <div className="bg-white rounded-xl shadow-sm p-6 sticky top-4">
              <h3 className="font-semibold text-gray-900 mb-4">Ứng tuyển vị trí này</h3>
              
              <a
                href={`mailto:hr@vunven.vn?subject=Ứng%20tuyển:%20${encodeURIComponent(career.title)}`}
                className="w-full btn-primary flex items-center justify-center gap-2 py-3 mb-4"
              >
                <EnvelopeIcon className="w-5 h-5" />
                Gửi CV qua Email
              </a>

              <button
                onClick={handleShare}
                className="w-full btn-outline flex items-center justify-center gap-2 py-3"
              >
                <ShareIcon className="w-5 h-5" />
                Chia sẻ
              </button>

              <p className="text-sm text-gray-500 mt-4">
                Gửi CV kèm thư xin việc đến <strong>hr@vunven.vn</strong>
              </p>
            </div>

            {/* Job Info */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Thông tin</h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-3">
                  <BuildingOffice2Icon className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-gray-500">Phòng ban</p>
                    <p className="font-medium text-gray-900">{career.department}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <MapPinIcon className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-gray-500">Địa chỉ</p>
                    <p className="font-medium text-gray-900">{career.location}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <ClockIcon className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-gray-500">Hình thức</p>
                    <p className="font-medium text-gray-900">{career.employmentType}</p>
                  </div>
                </div>
                {career.salaryRange && (
                  <div className="flex items-center gap-3">
                    <CurrencyDollarIcon className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-gray-500">Mức lương</p>
                      <p className="font-medium text-green-600">{career.salaryRange}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
