'use client';

import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  ChevronDown,
  ThumbsUp,
  ThumbsDown,
  Loader2,
  MessageCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FadeInView } from '@/components/ui/fade-in-view';
import { cmsService } from '@/lib/api';

interface Faq {
  faqId: number;
  question: string;
  answer: string;
  isFeatured: boolean;
  helpfulCount: number;
  notHelpfulCount: number;
}

interface FaqCategory {
  categoryId: number;
  name: string;
  description: string;
  icon: string;
}

interface FaqGroup {
  category: FaqCategory;
  faqs: Faq[];
}

const categoryIcons: Record<string, string> = {
  'Hạt gạo thưởng': '💰',
  'Đổi thưởng': '🏦',
  'Tài khoản': '👤',
  'Đơn hàng': '📦',
  'Khác': '❓',
};

export default function FAQPage() {
  const [faqGroups, setFaqGroups] = useState<FaqGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [expandedFaqs, setExpandedFaqs] = useState<Set<number>>(new Set());
  const [votedFaqs, setVotedFaqs] = useState<Set<number>>(new Set());

  useEffect(() => {
    loadFaqs();
  }, []);

  const loadFaqs = async () => {
    try {
      const response = await cmsService.getFaqs({ grouped: true });
      const data = response.data || response;
      if (Array.isArray(data)) {
        setFaqGroups(data);
      }
    } catch (error) {
      console.error('Failed to load FAQs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleFaq = (faqId: number) => {
    setExpandedFaqs((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(faqId)) {
        newSet.delete(faqId);
      } else {
        newSet.add(faqId);
      }
      return newSet;
    });
  };

  const handleVote = async (faqId: number, helpful: boolean) => {
    if (votedFaqs.has(faqId)) return;
    try {
      await cmsService.markFaqHelpful(faqId, helpful);
      setVotedFaqs((prev) => new Set(prev).add(faqId));
    } catch (error) {
      console.error('Failed to vote:', error);
    }
  };

  const filteredGroups = faqGroups
    .map((group) => ({
      ...group,
      faqs: group.faqs.filter(
        (faq) =>
          faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
          faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
      ),
    }))
    .filter(
      (group) =>
        group.faqs.length > 0 &&
        (activeCategory === null || group.category.categoryId === activeCategory)
    );

  const totalFaqs = faqGroups.reduce((sum, g) => sum + g.faqs.length, 0);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <Loader2 className="h-10 w-10 animate-spin text-vv-orange" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Hero */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mx-auto max-w-3xl text-center">
              <p className="mb-3 text-uppercase-tag uppercase tracking-[0.32px] text-vv-textMuted">
                Trung tâm hỗ trợ
              </p>
              <h1 className="text-display-xl text-ink">Câu hỏi thường gặp</h1>
              <p className="mx-auto mt-4 max-w-2xl text-body-md text-vv-textMuted">
                Tìm trong {totalFaqs}+ câu hỏi về hạt gạo thưởng, đổi thưởng, đơn hàng
                và tài khoản.
              </p>
            </div>
          </FadeInView>

          {/* Search & Filter */}
          <FadeInView direction="up" delay={0.1}>
            <div className="mx-auto mt-8 max-w-2xl">
              <div className="relative mb-4">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-vv-textMuted" />
                <Input
                  type="text"
                  placeholder="Tìm kiếm câu hỏi..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-12 h-12 rounded-full border-hairline shadow-card"
                />
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  variant={activeCategory === null ? 'pill' : 'outline'}
                  onClick={() => setActiveCategory(null)}
                  size="sm"
                  className="rounded-full"
                >
                  Tất cả
                </Button>
                {faqGroups.map((group) => (
                  <Button
                    key={group.category.categoryId}
                    variant={activeCategory === group.category.categoryId ? 'pill' : 'outline'}
                    onClick={() => setActiveCategory(group.category.categoryId)}
                    size="sm"
                    className="rounded-full"
                  >
                    <span className="mr-1">{categoryIcons[group.category.name] || '❓'}</span>
                    {group.category.name}
                  </Button>
                ))}
              </div>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* FAQ Content */}
      <section>
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <div className="mx-auto max-w-3xl">
            {filteredGroups.length === 0 ? (
              <FadeInView direction="up">
                <div className="rounded-md border border-hairline bg-canvas p-12 text-center shadow-card">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-soft">
                    <Search className="h-8 w-8 text-vv-textMuted" />
                  </div>
                  <h3 className="text-title-md text-ink mb-2">Không tìm thấy kết quả</h3>
                  <p className="text-body-sm text-vv-textMuted">
                    Thử tìm kiếm với từ khóa khác hoặc liên hệ hỗ trợ
                  </p>
                </div>
              </FadeInView>
            ) : (
              filteredGroups.map((group, groupIndex) => (
                <FadeInView
                  key={group.category.categoryId}
                  direction="up"
                  delay={groupIndex * 0.05}
                >
                  <div className="mb-10">
                    <h2 className="text-display-sm text-ink mb-4 flex items-center gap-2">
                      <span className="text-2xl">
                        {categoryIcons[group.category.name] || '❓'}
                      </span>
                      {group.category.name}
                    </h2>
                    <div className="space-y-3">
                      {group.faqs.map((faq) => (
                        <div
                          key={faq.faqId}
                          className="overflow-hidden rounded-md border border-hairline bg-canvas shadow-card transition-colors"
                        >
                          <button
                            onClick={() => toggleFaq(faq.faqId)}
                            className="flex w-full items-center justify-between gap-4 p-5 text-left"
                          >
                            <span className="text-title-md text-ink">{faq.question}</span>
                            <ChevronDown
                              className={`h-5 w-5 shrink-0 text-vv-textMuted transition-transform ${
                                expandedFaqs.has(faq.faqId) ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          <AnimatePresence>
                            {expandedFaqs.has(faq.faqId) && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                              >
                                <div className="border-t border-hairline-soft px-5 pb-5">
                                  <p className="pt-4 text-body-md text-vv-textMuted whitespace-pre-line leading-7">
                                    {faq.answer}
                                  </p>

                                  {/* Helpful Vote */}
                                  <div className="mt-4 flex items-center gap-4 border-t border-hairline-soft pt-4">
                                    <span className="text-body-sm text-vv-textMuted">
                                      Câu trả lời này có hữu ích không?
                                    </span>
                                    <div className="flex gap-2">
                                      <Button
                                        size="xs"
                                        variant="outline"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleVote(faq.faqId, true);
                                        }}
                                        disabled={votedFaqs.has(faq.faqId)}
                                        className="rounded-full"
                                      >
                                        <ThumbsUp className="mr-1 h-3.5 w-3.5" /> Có
                                      </Button>
                                      <Button
                                        size="xs"
                                        variant="outline"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleVote(faq.faqId, false);
                                        }}
                                        disabled={votedFaqs.has(faq.faqId)}
                                        className="rounded-full"
                                      >
                                        <ThumbsDown className="mr-1 h-3.5 w-3.5" /> Không
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      ))}
                    </div>
                  </div>
                </FadeInView>
              ))
            )}
          </div>

          {/* Contact CTA */}
          <FadeInView direction="up" delay={0.2}>
            <div className="mx-auto mt-section flex max-w-2xl flex-col items-center gap-4 text-center">
              <MessageCircle className="h-8 w-8 text-ink" aria-hidden />
              <h2 className="text-display-md text-ink">Không tìm thấy câu trả lời?</h2>
              <p className="text-body-md text-vv-textMuted">
                Đội ngũ hỗ trợ của chúng tôi luôn sẵn sàng giúp đỡ bạn.
              </p>
              <Button asChild variant="pill" size="pill">
                <a href="/contact">Liên hệ hỗ trợ</a>
              </Button>
            </div>
          </FadeInView>
        </div>
      </section>
    </div>
  );
}
