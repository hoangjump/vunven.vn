'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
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
  Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { cmsService } from '@/lib/api';
import { BrandWordmark, MarketingPageHero } from '@/components/marketing-page-hero';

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
  { icon: GraduationCap, title: 'Học tập & phát triển', description: 'Ngân sách đào tạo không giới hạn' }
];

const employmentTypeLabels: Record<string, string> = {
  'full-time': 'Full-time',
  'part-time': 'Part-time',
  'contract': 'Contract',
  'internship': 'Internship',
  'remote': 'Remote'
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
          cmsService.getCategories('career')
        ]);
        
        // API returns {data, total, page, limit} or {success, data}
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
    const matchDepartment = activeDepartment === 'all' || 
      career.department?.toLowerCase() === activeDepartment.toLowerCase();
    return matchSearch && matchDepartment;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <MarketingPageHero
        iconName="briefcase"
        title="Cơ hội nghề nghiệp tại"
        accent={<BrandWordmark />}
        description="Tham gia đội ngũ xây dựng nền tảng hạt gạo thưởng cho người mua sắm online tại Việt Nam."
        stats={[
          { value: '50+', label: 'Thành viên' },
          { value: careers.length, label: 'Vị trí đang tuyển' },
          { value: '3', label: 'Văn phòng' },
        ]}
      />

      {/* Why Join Us */}
      <section className="py-12 bg-gray-50">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <h2 className="text-2xl font-bold text-center mb-2">
              <span className="text-gray-900">Tại sao chọn </span>
              <BrandWordmark className="mx-1" />
              <span className="text-gray-900">?</span>
            </h2>
            <p className="text-gray-600 text-center mb-10">Quyền lợi hấp dẫn dành cho nhân viên</p>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {benefits.map((benefit, index) => (
                <Card key={index} className="border border-gray-100 shadow-sm transition-all hover:border-orange-100">
                  <CardContent className="p-5 flex items-start gap-4">
                    <div className="w-12 h-12 bg-orange-50 text-orange-600 rounded-xl flex items-center justify-center shrink-0">
                      <benefit.icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{benefit.title}</h3>
                      <p className="text-sm text-gray-600">{benefit.description}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Job Listings */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <h2 className="text-2xl font-bold text-center mb-10">
              <span className="text-gray-900">Vị trí </span>
              <span className="text-orange-500">đang tuyển</span>
            </h2>

            {/* Search & Filter */}
            <div className="max-w-4xl mx-auto mb-8">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Tìm kiếm vị trí..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-12 h-12 rounded-xl border-gray-200"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={activeDepartment === 'all' ? 'default' : 'outline'}
                    onClick={() => setActiveDepartment('all')}
                    size="sm"
                    className={activeDepartment === 'all' ? 'bg-gradient-to-r from-red-500 to-orange-500 rounded-full' : 'rounded-full'}
                  >
                    Tất cả
                  </Button>
                  {departments.map((dept) => (
                    <Button
                      key={dept.categoryId}
                      variant={activeDepartment === dept.slug ? 'default' : 'outline'}
                      onClick={() => setActiveDepartment(dept.slug)}
                      size="sm"
                      className={activeDepartment === dept.slug ? 'bg-gradient-to-r from-red-500 to-orange-500 rounded-full' : 'rounded-full'}
                    >
                      {dept.name}
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            {/* Job Cards */}
            <div className="max-w-4xl mx-auto space-y-4">
              {loading ? (
                <Card className="border-0 shadow-lg">
                  <CardContent className="p-12 text-center">
                    <Loader2 className="w-12 h-12 text-orange-500 mx-auto mb-4 animate-spin" />
                    <p className="text-gray-500">Đang tải danh sách vị trí...</p>
                  </CardContent>
                </Card>
              ) : filteredCareers.length === 0 ? (
                <Card className="border-0 shadow-lg">
                  <CardContent className="p-12 text-center">
                    <Briefcase className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Không tìm thấy vị trí phù hợp</h3>
                    <p className="text-gray-500">Thử tìm kiếm với từ khóa khác hoặc xem tất cả vị trí</p>
                  </CardContent>
                </Card>
              ) : (
                filteredCareers.map((career, index) => (
                  <motion.div key={career.careerId} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
                    <Link href={`/careers/${career.slug}`}>
                      <Card className="border-0 shadow-md hover:shadow-lg transition-all cursor-pointer group">
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h3 className="text-lg font-semibold text-gray-900 group-hover:text-orange-500 transition-colors">{career.title}</h3>
                                {career.isFeatured && (
                                  <span className="px-2 py-0.5 bg-red-100 text-red-600 text-xs font-medium rounded-full">
                                    Hot
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-4 h-4" /> {career.location || 'TP. Hồ Chí Minh'}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Clock className="w-4 h-4" /> {employmentTypeLabels[career.employmentType] || career.employmentType}
                                </span>
                                {career.salaryRange && (
                                  <span className="flex items-center gap-1">
                                    <DollarSign className="w-4 h-4" /> {career.salaryRange}
                                  </span>
                                )}
                              </div>
                            </div>
                            <Button variant="ghost" size="icon" className="shrink-0 group-hover:bg-orange-100 group-hover:text-orange-500 rounded-full">
                              <ChevronRight className="w-5 h-5" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card className="border-0 shadow-xl bg-gradient-to-r from-red-500 to-orange-500 text-white max-w-3xl mx-auto">
              <CardContent className="p-10 text-center">
                <Trophy className="w-12 h-12 mx-auto mb-4 opacity-90" />
                <h2 className="text-2xl font-bold mb-3">Không tìm thấy vị trí phù hợp?</h2>
                <p className="mb-6 opacity-90">Gửi CV của bạn và chúng tôi sẽ liên hệ khi có vị trí phù hợp</p>
                <Button asChild variant="secondary" className="rounded-xl px-8">
                  <a href="mailto:hr@vunven.vn">Gửi CV ngay</a>
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
