'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  MapPin,
  Clock,
  DollarSign,
  Building2,
  Calendar,
  Share2,
  Mail,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FadeInView } from '@/components/ui/fade-in-view';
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
      } catch {
        // User cancelled share
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Đã sao chép link');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <Loader2 className="h-10 w-10 animate-spin text-vv-orange" />
      </div>
    );
  }

  if (!career) {
    return null;
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Hero */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <Link
              href="/careers"
              className="mb-6 inline-flex items-center gap-2 text-body-sm text-vv-textMuted hover:text-ink transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Quay lại danh sách
            </Link>

            <div className="flex items-center gap-3 mb-4">
              <span className="rounded-full bg-surface-soft px-3 py-1 text-body-sm text-vv-textMuted">
                {career.department}
              </span>
              {career.isFeatured && (
                <span className="rounded-full bg-vv-orange/10 px-3 py-1 text-body-sm text-vv-orange font-medium">
                  Hot
                </span>
              )}
            </div>

            <h1 className="text-display-xl text-ink">{career.title}</h1>

            <div className="mt-4 flex flex-wrap gap-4 text-body-sm text-vv-textMuted">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {career.location}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {career.employmentType}
              </span>
              {career.salaryRange && (
                <span className="flex items-center gap-1.5">
                  <DollarSign className="h-4 w-4" />
                  {career.salaryRange}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4" />
                Đăng ngày {new Date(career.createdAt).toLocaleDateString('vi-VN')}
              </span>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Content */}
      <section>
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
            {/* Main Content */}
            <FadeInView direction="up" delay={0.1}>
              <div className="space-y-10">
                {/* Description */}
                <div>
                  <h2 className="text-display-sm text-ink mb-4">Mô tả công việc</h2>
                  <div
                    className="prose prose-neutral max-w-none text-body-md text-body leading-8"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(career.description) }}
                  />
                </div>

                <div className="border-t border-hairline" />

                {/* Requirements */}
                <div>
                  <h2 className="text-display-sm text-ink mb-4">Yêu cầu</h2>
                  <div
                    className="prose prose-neutral max-w-none text-body-md text-body leading-8"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(career.requirements) }}
                  />
                </div>

                <div className="border-t border-hairline" />

                {/* Benefits */}
                <div>
                  <h2 className="text-display-sm text-ink mb-4">Quyền lợi</h2>
                  <div
                    className="prose prose-neutral max-w-none text-body-md text-body leading-8"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(career.benefits) }}
                  />
                </div>
              </div>
            </FadeInView>

            {/* Sidebar */}
            <FadeInView direction="up" delay={0.2}>
              <div className="space-y-4 lg:sticky lg:top-24">
                {/* Apply Card */}
                <div className="rounded-md border border-hairline bg-canvas p-6 shadow-card">
                  <h3 className="text-title-md text-ink mb-4">Ứng tuyển vị trí này</h3>

                  <Button asChild variant="pill" className="w-full mb-3">
                    <a href={`mailto:hr@vunven.vn?subject=Ứng%20tuyển:%20${encodeURIComponent(career.title)}`}>
                      <Mail className="mr-2 h-4 w-4" />
                      Gửi CV qua Email
                    </a>
                  </Button>

                  <Button
                    variant="outline"
                    onClick={handleShare}
                    className="w-full rounded-full"
                  >
                    <Share2 className="mr-2 h-4 w-4" />
                    Chia sẻ
                  </Button>

                  <p className="mt-4 text-body-sm text-vv-textMuted">
                    Gửi CV kèm thư xin việc đến <strong className="text-ink">hr@vunven.vn</strong>
                  </p>
                </div>

                {/* Job Info */}
                <div className="rounded-md border border-hairline bg-canvas p-6 shadow-card">
                  <h3 className="text-title-md text-ink mb-4">Thông tin</h3>
                  <div className="space-y-4 text-body-sm">
                    <div className="flex items-center gap-3">
                      <Building2 className="h-5 w-5 text-vv-textMuted" />
                      <div>
                        <p className="text-vv-textMuted">Phòng ban</p>
                        <p className="text-ink font-medium">{career.department}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <MapPin className="h-5 w-5 text-vv-textMuted" />
                      <div>
                        <p className="text-vv-textMuted">Địa chỉ</p>
                        <p className="text-ink font-medium">{career.location}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Clock className="h-5 w-5 text-vv-textMuted" />
                      <div>
                        <p className="text-vv-textMuted">Hình thức</p>
                        <p className="text-ink font-medium">{career.employmentType}</p>
                      </div>
                    </div>
                    {career.salaryRange && (
                      <div className="flex items-center gap-3">
                        <DollarSign className="h-5 w-5 text-vv-textMuted" />
                        <div>
                          <p className="text-vv-textMuted">Mức lương</p>
                          <p className="text-ink font-medium">{career.salaryRange}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </FadeInView>
          </div>
        </div>
      </section>
    </div>
  );
}
