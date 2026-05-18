'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  MapPin,
  Clock,
  DollarSign,
  ChevronRight,
  Search,
  Heart,
  Trophy,
  Coffee,
  Laptop,
  Plane,
  GraduationCap,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FadeInView } from '@/components/ui/fade-in-view';
import { cmsService } from '@/lib/api';

interface Career {
  careerId: number;
  slug: string;
  title: string;
  department: string;
  location: string;
  employmentType: string;
  experienceLevel: string;
  salaryRange: string;
  description: string;
  isFeatured: boolean;
  status: string;
}

interface Category {
  categoryId: number;
  slug: string;
  name: string;
  type: string;
}

const benefits = [
  { icon: DollarSign, title: 'Lương cạnh tranh', description: 'Top thị trường + thưởng hấp dẫn' },
  { icon: Heart, title: 'Bảo hiểm toàn diện', description: 'Bảo hiểm sức khỏe cho cả gia đình' },
  { icon: Laptop, title: 'Work from home', description: 'Linh hoạt làm việc từ xa' },
  { icon: Coffee, title: 'Văn phòng hiện đại', description: 'Đồ ăn nhẹ, cà phê miễn phí' },
  { icon: Plane, title: 'Du lịch hàng năm', description: 'Team building & company trip' },
  { icon: GraduationCap, title: 'Học tập & phát triển', description: 'Ngân sách đào tạo không giới hạn' },
];

const employmentTypeLabels: Record<string, string> = {
  'full-time': 'Full-time',
  'part-time': 'Part-time',
  'contract': 'Contract',
  'internship': 'Internship',
  'remote': 'Remote',
};

export default function CareersPage() {
  const [careers, setCareers] = useState<Career[]>([]);
  const [departments, setDepartments] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDepartment, setActiveDepartment] = useState('all');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [careersRes, categoriesRes] = await Promise.all([
          cmsService.getCareers(),
          cmsService.getCategories('career'),
        ]);

        if (careersRes.data) {
          setCareers(careersRes.data || []);
        }
        if (categoriesRes.data) {
          setDepartments(categoriesRes.data || []);
        }
      } catch (error) {
        console.error('Error fetching careers:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredCareers = careers.filter((career) => {
    const matchSearch = career.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchDepartment =
      activeDepartment === 'all' ||
      career.department?.toLowerCase() === activeDepartment.toLowerCase();
    return matchSearch && matchDepartment;
  });

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Hero */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mx-auto max-w-3xl text-center">
              <p className="mb-3 text-uppercase-tag uppercase tracking-[0.32px] text-vv-textMuted">
                Tuyển dụng
              </p>
              <h1 className="text-display-xl text-ink">
                Cơ hội nghề nghiệp tại Vun Vén
              </h1>
              <p className="mx-auto mt-4 max-w-2xl text-body-md text-vv-textMuted">
                Tham gia đội ngũ xây dựng nền tảng hạt gạo thưởng cho người mua sắm
                online tại Việt Nam.
              </p>
            </div>
          </FadeInView>

          <FadeInView direction="up" delay={0.15}>
            <div className="mx-auto mt-10 grid max-w-md grid-cols-3 gap-6 text-center">
              <div>
                <p className="text-display-md text-ink tabular-nums">50+</p>
                <p className="text-body-sm text-vv-textMuted">Thành viên</p>
              </div>
              <div>
                <p className="text-display-md text-ink tabular-nums">{careers.length}</p>
                <p className="text-body-sm text-vv-textMuted">Vị trí đang tuyển</p>
              </div>
              <div>
                <p className="text-display-md text-ink tabular-nums">3</p>
                <p className="text-body-sm text-vv-textMuted">Văn phòng</p>
              </div>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Benefits */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <h2 className="text-display-md text-ink">Tại sao chọn Vun Vén?</h2>
              <p className="mt-2 text-body-sm text-vv-textMuted">
                Quyền lợi hấp dẫn dành cho nhân viên
              </p>
            </div>
          </FadeInView>

          <div className="grid grid-cols-1 gap-6 tablet:grid-cols-2 desktop:grid-cols-3">
            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <FadeInView key={benefit.title} direction="up" delay={index * 0.05}>
                  <div className="flex items-start gap-4 rounded-md border border-hairline bg-canvas p-5 shadow-card">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-surface-soft text-vv-orange">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-title-md text-ink">{benefit.title}</h3>
                      <p className="text-body-sm text-vv-textMuted">{benefit.description}</p>
                    </div>
                  </div>
                </FadeInView>
              );
            })}
          </div>
        </div>
      </section>

      {/* Job Listings */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <h2 className="text-display-md text-ink text-center mb-10">
              Vị trí đang tuyển
            </h2>
          </FadeInView>

          {/* Search & Filter */}
          <FadeInView direction="up" delay={0.1}>
            <div className="mx-auto mb-8 max-w-4xl">
              <div className="flex flex-col gap-4 tablet:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-vv-textMuted" />
                  <Input
                    type="text"
                    placeholder="Tìm kiếm vị trí..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-12 h-12 rounded-full border-hairline"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={activeDepartment === 'all' ? 'pill' : 'outline'}
                    onClick={() => setActiveDepartment('all')}
                    size="sm"
                    className="rounded-full"
                  >
                    Tất cả
                  </Button>
                  {departments.map((dept) => (
                    <Button
                      key={dept.categoryId}
                      variant={activeDepartment === dept.slug ? 'pill' : 'outline'}
                      onClick={() => setActiveDepartment(dept.slug)}
                      size="sm"
                      className="rounded-full"
                    >
                      {dept.name}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </FadeInView>

          {/* Job Cards */}
          <div className="mx-auto max-w-4xl space-y-3">
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-10 w-10 animate-spin text-vv-orange" />
              </div>
            ) : filteredCareers.length === 0 ? (
              <FadeInView direction="up">
                <div className="rounded-md border border-hairline bg-canvas p-12 text-center shadow-card">
                  <Briefcase className="mx-auto mb-4 h-12 w-12 text-vv-textMuted" />
                  <h3 className="text-title-md text-ink mb-2">Không tìm thấy vị trí phù hợp</h3>
                  <p className="text-body-sm text-vv-textMuted">
                    Thử tìm kiếm với từ khóa khác hoặc xem tất cả vị trí
                  </p>
                </div>
              </FadeInView>
            ) : (
              filteredCareers.map((career, index) => (
                <FadeInView key={career.careerId} direction="up" delay={index * 0.03}>
                  <Link href={`/careers/${career.slug}`}>
                    <div className="group rounded-md border border-hairline bg-canvas p-6 shadow-card transition-colors hover:border-hairline">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="text-title-md text-ink group-hover:text-vv-orange transition-colors">
                              {career.title}
                            </h3>
                            {career.isFeatured && (
                              <span className="rounded-full bg-vv-orange/10 px-2 py-0.5 text-badge text-vv-orange font-medium">
                                Hot
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-4 text-body-sm text-vv-textMuted">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-4 w-4" /> {career.location || 'TP. Hồ Chí Minh'}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />{' '}
                              {employmentTypeLabels[career.employmentType] || career.employmentType}
                            </span>
                            {career.salaryRange && (
                              <span className="flex items-center gap-1">
                                <DollarSign className="h-4 w-4" /> {career.salaryRange}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="shrink-0 flex h-10 w-10 items-center justify-center rounded-full bg-surface-soft text-vv-textMuted group-hover:bg-surface-strong group-hover:text-vv-orange transition-colors">
                          <ChevronRight className="h-5 w-5" />
                        </div>
                      </div>
                    </div>
                  </Link>
                </FadeInView>
              ))
            )}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section>
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
              <Trophy className="h-8 w-8 text-ink" aria-hidden />
              <h2 className="text-display-md text-ink">Không tìm thấy vị trí phù hợp?</h2>
              <p className="text-body-md text-vv-textMuted">
                Gửi CV của bạn và chúng tôi sẽ liên hệ khi có vị trí phù hợp.
              </p>
              <Button asChild variant="pill" size="pill">
                <a href="mailto:hr@vunven.vn">Gửi CV ngay</a>
              </Button>
            </div>
          </FadeInView>
        </div>
      </section>
    </div>
  );
}
