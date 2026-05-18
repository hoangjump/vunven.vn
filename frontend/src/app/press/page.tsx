'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Newspaper,
  Calendar,
  Download,
  FileText,
  Image as ImageIcon,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FadeInView } from '@/components/ui/fade-in-view';
import { cmsService } from '@/lib/api';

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
  { name: 'Press Kit 2026', type: 'zip', size: '15 MB' },
];

const mediaLogos = ['VnExpress', 'CafeF', 'Zing News', 'GenK', 'VietnamNet', 'Báo Mới'];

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
      year: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Hero */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mx-auto max-w-3xl text-center">
              <p className="mb-3 text-uppercase-tag uppercase tracking-[0.32px] text-vv-textMuted">
                Truyền thông
              </p>
              <h1 className="text-display-xl text-ink">Thông tin báo chí</h1>
              <p className="mx-auto mt-4 max-w-2xl text-body-md text-vv-textMuted">
                Thông cáo, tài liệu thương hiệu và đầu mối liên hệ truyền thông của
                Vun Vén.
              </p>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Press Releases */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <h2 className="text-display-md text-ink mb-8">Thông cáo báo chí</h2>
          </FadeInView>

          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-10 w-10 animate-spin text-vv-orange" />
            </div>
          ) : pressReleases.length === 0 ? (
            <FadeInView direction="up">
              <div className="rounded-md border border-hairline bg-canvas p-12 text-center shadow-card">
                <Newspaper className="mx-auto mb-4 h-12 w-12 text-vv-textMuted" />
                <p className="text-body-md text-vv-textMuted">Chưa có thông cáo báo chí nào</p>
              </div>
            </FadeInView>
          ) : (
            <div className="grid gap-6 tablet:grid-cols-2">
              {pressReleases.map((release, index) => (
                <FadeInView key={release.postId} direction="up" delay={index * 0.05}>
                  <Link href={`/press/${release.slug}`}>
                    <div className="group overflow-hidden rounded-md border border-hairline bg-canvas shadow-card transition-colors hover:border-hairline h-full">
                      <div className="h-48 bg-surface-soft flex items-center justify-center">
                        {release.featuredImage ? (
                          <img
                            src={release.featuredImage}
                            alt={release.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Newspaper className="h-16 w-16 text-vv-textMuted" />
                        )}
                      </div>
                      <div className="p-6">
                        <div className="mb-3 flex items-center gap-3 text-body-sm text-vv-textMuted">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" /> {formatDate(release.publishedAt)}
                          </span>
                          {release.category && (
                            <span className="rounded-full bg-surface-soft px-2 py-0.5 text-body-sm">
                              {release.category.name}
                            </span>
                          )}
                        </div>
                        <h3 className="text-title-md text-ink mb-2 line-clamp-2 group-hover:text-vv-orange transition-colors">
                          {release.title}
                        </h3>
                        <p className="text-body-sm text-vv-textMuted line-clamp-2 mb-4">
                          {release.excerpt}
                        </p>
                        <span className="inline-flex items-center text-body-sm text-vv-orange">
                          Đọc thêm <ArrowRight className="ml-1 h-4 w-4" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </FadeInView>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Media Mentions */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <h2 className="text-display-md text-ink mb-8">Được đưa tin bởi</h2>
          </FadeInView>
          <FadeInView direction="up" delay={0.1}>
            <div className="grid grid-cols-3 gap-4 tablet:grid-cols-6">
              {mediaLogos.map((name) => (
                <div
                  key={name}
                  className="flex h-24 items-center justify-center rounded-md border border-hairline bg-canvas shadow-card"
                >
                  <span className="text-body-sm text-vv-textMuted text-center">{name}</span>
                </div>
              ))}
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Media Assets */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <h2 className="text-display-md text-ink mb-8">Tài liệu truyền thông</h2>
          </FadeInView>
          <FadeInView direction="up" delay={0.1}>
            <div className="grid gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
              {mediaAssets.map((asset) => (
                <div
                  key={asset.name}
                  className="group cursor-pointer rounded-md border border-hairline bg-canvas p-5 shadow-card transition-colors hover:border-hairline"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-surface-soft transition-colors group-hover:bg-vv-orange">
                      {asset.type === 'image' ? (
                        <ImageIcon className="h-6 w-6 text-vv-orange transition-colors group-hover:text-on-primary" />
                      ) : (
                        <FileText className="h-6 w-6 text-vv-orange transition-colors group-hover:text-on-primary" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-title-md text-ink truncate">{asset.name}</h3>
                      <p className="text-body-sm text-vv-textMuted">{asset.size}</p>
                    </div>
                    <Download className="h-5 w-5 shrink-0 text-vv-textMuted transition-colors group-hover:text-vv-orange" />
                  </div>
                </div>
              ))}
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Brand Colors */}
      <section>
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <h2 className="text-display-md text-ink mb-8">Màu sắc thương hiệu</h2>
          </FadeInView>
          <FadeInView direction="up" delay={0.1}>
            <div className="grid grid-cols-2 gap-4 tablet:grid-cols-4">
              <div className="overflow-hidden rounded-md border border-hairline shadow-card">
                <div className="h-24 bg-vv-orange" />
                <div className="p-4">
                  <p className="text-title-md text-ink">VunVen Orange</p>
                  <p className="text-body-sm text-vv-textMuted">#f47b20</p>
                </div>
              </div>
              <div className="overflow-hidden rounded-md border border-hairline shadow-card">
                <div className="h-24 bg-ink" />
                <div className="p-4">
                  <p className="text-title-md text-ink">Ink</p>
                  <p className="text-body-sm text-vv-textMuted">#222222</p>
                </div>
              </div>
              <div className="overflow-hidden rounded-md border border-hairline shadow-card">
                <div className="h-24 bg-surface-soft border-b border-hairline-soft" />
                <div className="p-4">
                  <p className="text-title-md text-ink">Surface Soft</p>
                  <p className="text-body-sm text-vv-textMuted">#f7f7f7</p>
                </div>
              </div>
              <div className="overflow-hidden rounded-md border border-hairline shadow-card">
                <div className="h-24 bg-canvas border-b border-hairline-soft" />
                <div className="p-4">
                  <p className="text-title-md text-ink">Canvas</p>
                  <p className="text-body-sm text-vv-textMuted">#ffffff</p>
                </div>
              </div>
            </div>
          </FadeInView>
        </div>
      </section>
    </div>
  );
}
