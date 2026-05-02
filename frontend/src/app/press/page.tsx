'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Newspaper,
  Calendar,
  Download,
  Mail,
  FileText,
  Image as ImageIcon,
  ArrowRight,
  Loader2,
  ExternalLink
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cmsService } from '@/lib/api';
import Link from 'next/link';
import { BrandWordmark, MarketingPageHero } from '@/components/marketing-page-hero';

interface PressPost {
  postId: number;
  slug: string;
  title: string;
  excerpt: string;
  featuredImage: string;
  publishedAt: string;
  viewCount: number;
  category?: {
    name: string;
    slug: string;
  };
}

const mediaAssets = [
  { name: 'Logo thương hiệu (PNG)', type: 'image', size: '2.5 MB' },
  { name: 'Logo thương hiệu (SVG)', type: 'image', size: '156 KB' },
  { name: 'Brand Guidelines', type: 'pdf', size: '5.8 MB' },
  { name: 'Press Kit 2026', type: 'zip', size: '15 MB' }
];

const mediaLogos = [
  'VnExpress', 'CafeF', 'Zing News', 'GenK', 'VietnamNet', 'Báo Mới'
];

export default function PressPage() {
  const [pressReleases, setPressReleases] = useState<PressPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPress = async () => {
      try {
        const res = await cmsService.getPressReleases({ limit: 10 });
        if (res.success) {
          setPressReleases(res.data || []);
        }
      } catch (error) {
        console.error('Error fetching press:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPress();
  }, []);

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <MarketingPageHero
        iconName="newspaper"
        title="Thông tin"
        accent="báo chí"
        description={<>Thông cáo, tài liệu thương hiệu và đầu mối liên hệ truyền thông của <BrandWordmark className="mx-1" />.</>}
      >
        <div className="space-y-3">
          {mediaAssets.slice(0, 3).map((asset) => (
            <div key={asset.name} className="flex items-center justify-between rounded-xl bg-gray-50 px-3 py-2">
              <span className="text-sm font-medium text-gray-700">{asset.name}</span>
              <span className="text-xs text-gray-400">{asset.size}</span>
            </div>
          ))}
        </div>
      </MarketingPageHero>

      <div className="container mx-auto px-4 pb-20">
        {/* Press Releases */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mb-16">
          <h2 className="text-2xl font-bold mb-6">
            <span className="text-gray-900">Thông cáo </span>
            <span className="text-orange-500">báo chí</span>
          </h2>
          
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
            </div>
          ) : pressReleases.length === 0 ? (
            <Card className="border border-gray-100 shadow-sm">
              <CardContent className="p-12 text-center">
                <Newspaper className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">Chưa có thông cáo báo chí nào</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {pressReleases.map((release) => (
                <Link key={release.postId} href={`/press/${release.slug}`}>
                  <Card className="border-0 shadow-lg hover:shadow-xl transition-all group overflow-hidden h-full">
                    <CardContent className="p-0">
                      <div className="h-48 bg-gradient-to-br from-red-100 to-orange-100 flex items-center justify-center">
                        {release.featuredImage ? (
                          <img 
                            src={release.featuredImage} 
                            alt={release.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Newspaper className="w-16 h-16 text-orange-300" />
                        )}
                      </div>
                      <div className="p-6">
                        <div className="flex items-center gap-3 text-sm text-gray-500 mb-3">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" /> {formatDate(release.publishedAt)}
                          </span>
                          {release.category && (
                            <span className="px-2 py-0.5 bg-gray-100 rounded-full text-xs">
                              {release.category.name}
                            </span>
                          )}
                        </div>
                        <h3 className="font-semibold text-gray-900 mb-2 group-hover:text-orange-500 transition-colors line-clamp-2">
                          {release.title}
                        </h3>
                        <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                          {release.excerpt}
                        </p>
                        <Button variant="ghost" className="p-0 h-auto text-orange-500 hover:text-orange-600">
                          Đọc thêm <ArrowRight className="w-4 h-4 ml-1" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </motion.div>

        {/* Media Mentions */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mb-16">
          <h2 className="text-2xl font-bold mb-6">
            <span className="text-gray-900">Được đưa tin bởi</span>
          </h2>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
            {mediaLogos.map((name, index) => (
              <Card key={index} className="border-0 shadow-md hover:shadow-lg transition-all">
                <CardContent className="p-6 flex items-center justify-center h-24">
                  <span className="text-gray-400 font-medium text-center">{name}</span>
                </CardContent>
              </Card>
            ))}
          </div>
        </motion.div>

        {/* Media Assets */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <h2 className="text-2xl font-bold mb-6">
            <span className="text-gray-900">Tài liệu </span>
            <span className="text-orange-500">truyền thông</span>
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {mediaAssets.map((asset, index) => (
              <Card key={index} className="border-0 shadow-md hover:shadow-lg transition-all cursor-pointer group">
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-red-100 to-orange-100 rounded-xl flex items-center justify-center shrink-0 group-hover:from-red-500 group-hover:to-orange-500 transition-colors">
                      {asset.type === 'image' ? (
                        <ImageIcon className="w-6 h-6 text-orange-500 group-hover:text-white transition-colors" />
                      ) : (
                        <FileText className="w-6 h-6 text-orange-500 group-hover:text-white transition-colors" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 mb-1 truncate">{asset.name}</h3>
                      <p className="text-sm text-gray-500">{asset.size}</p>
                    </div>
                    <Download className="w-5 h-5 text-gray-400 group-hover:text-orange-500 transition-colors shrink-0" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </motion.div>

        {/* Brand Colors */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-16">
          <h2 className="text-2xl font-bold mb-6">
            <span className="text-gray-900">Màu sắc </span>
            <span className="text-orange-500">thương hiệu</span>
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="border-0 shadow-md overflow-hidden">
              <div className="h-24 bg-red-500" />
              <CardContent className="p-4">
                <p className="font-medium">Primary Red</p>
                <p className="text-sm text-gray-500">#EF4444</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-md overflow-hidden">
              <div className="h-24 bg-orange-500" />
              <CardContent className="p-4">
                <p className="font-medium">Primary Orange</p>
                <p className="text-sm text-gray-500">#F97316</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-md overflow-hidden">
              <div className="h-24 bg-gray-900" />
              <CardContent className="p-4">
                <p className="font-medium">Text Dark</p>
                <p className="text-sm text-gray-500">#111827</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-md overflow-hidden">
              <div className="h-24 bg-gray-100" />
              <CardContent className="p-4">
                <p className="font-medium">Background</p>
                <p className="text-sm text-gray-500">#F3F4F6</p>
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
