'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  ChevronDown, 
  ThumbsUp, 
  ThumbsDown, 
  HelpCircle,
  Loader2,
  MessageCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { cmsService } from '@/lib/api';
import { MarketingPageHero } from '@/components/marketing-page-hero';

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
      console.log('FAQ API response:', response);
      // API returns array directly or { success, data }
      const data = response.data || response;
      console.log('FAQ data:', data);
      if (Array.isArray(data)) {
        console.log('Setting FAQ groups, count:', data.length);
        setFaqGroups(data);
      } else {
        console.log('Data is not array:', typeof data);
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
    .filter((group) => 
      group.faqs.length > 0 && 
      (activeCategory === null || group.category.categoryId === activeCategory)
    );

  const totalFaqs = faqGroups.reduce((sum, g) => sum + g.faqs.length, 0);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-10 h-10 animate-spin text-orange-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <MarketingPageHero
        iconName="help"
        title="Câu hỏi"
        accent="thường gặp"
        description={`Tìm trong ${totalFaqs}+ câu hỏi về hạt gạo thưởng, đổi thưởng, đơn hàng và tài khoản.`}
      >
        <div>
            {/* Search */}
            <div className="mb-5">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Tìm kiếm câu hỏi..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-12 h-12 text-base rounded-xl border-gray-200 shadow-sm"
                />
              </div>
            </div>

            {/* Category Filter */}
            <div className="flex flex-wrap gap-2">
              <Button
                variant={activeCategory === null ? 'default' : 'outline'}
                onClick={() => setActiveCategory(null)}
                className={activeCategory === null ? 'bg-orange-500 hover:bg-orange-600 rounded-full' : 'rounded-full'}
              >
                Tất cả
              </Button>
              {faqGroups.map((group) => (
                <Button
                  key={group.category.categoryId}
                  variant={activeCategory === group.category.categoryId ? 'default' : 'outline'}
                  onClick={() => setActiveCategory(group.category.categoryId)}
                  className={activeCategory === group.category.categoryId ? 'bg-orange-500 hover:bg-orange-600 rounded-full' : 'rounded-full'}
                >
                  <span className="mr-1">{categoryIcons[group.category.name] || '❓'}</span>
                  {group.category.name}
                </Button>
              ))}
            </div>
        </div>
      </MarketingPageHero>

      <div className="container mx-auto px-4 pb-20">
        <div className="max-w-3xl mx-auto">
          {filteredGroups.length === 0 ? (
            <Card className="border border-gray-100 shadow-sm">
              <CardContent className="p-12 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Không tìm thấy kết quả</h3>
                <p className="text-gray-500">Thử tìm kiếm với từ khóa khác hoặc liên hệ hỗ trợ</p>
              </CardContent>
            </Card>
          ) : (
            filteredGroups.map((group, groupIndex) => (
              <motion.div 
                key={group.category.categoryId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: groupIndex * 0.1 }}
                className="mb-8"
              >
                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="text-2xl">{categoryIcons[group.category.name] || '❓'}</span>
                  {group.category.name}
                </h2>
                <div className="space-y-3">
                  {group.faqs.map((faq) => (
                    <Card key={faq.faqId} className="border border-gray-100 shadow-sm transition-all overflow-hidden">
                      <button
                        onClick={() => toggleFaq(faq.faqId)}
                        className="w-full p-5 text-left flex items-center justify-between gap-4"
                      >
                        <span className="font-medium text-gray-900">{faq.question}</span>
                        <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${expandedFaqs.has(faq.faqId) ? 'rotate-180' : ''}`} />
                      </button>
                      <AnimatePresence>
                        {expandedFaqs.has(faq.faqId) && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                          >
                            <div className="px-5 pb-5 border-t border-gray-100">
                              <p className="text-gray-600 pt-4 whitespace-pre-line">{faq.answer}</p>
                              
                              {/* Helpful Vote */}
                              <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-4">
                                <span className="text-sm text-gray-500">Câu trả lời này có hữu ích không?</span>
                                <div className="flex gap-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={(e) => { e.stopPropagation(); handleVote(faq.faqId, true); }}
                                    disabled={votedFaqs.has(faq.faqId)}
                                    className="rounded-lg"
                                  >
                                    <ThumbsUp className="w-4 h-4 mr-1" /> Có
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={(e) => { e.stopPropagation(); handleVote(faq.faqId, false); }}
                                    disabled={votedFaqs.has(faq.faqId)}
                                    className="rounded-lg"
                                  >
                                    <ThumbsDown className="w-4 h-4 mr-1" /> Không
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </Card>
                  ))}
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Contact CTA */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-16 max-w-2xl mx-auto">
          <Card className="border-0 shadow-lg bg-gradient-to-r from-red-500 to-orange-500 text-white">
            <CardContent className="p-8 text-center">
              <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-90" />
              <h2 className="text-2xl font-bold mb-3">Không tìm thấy câu trả lời?</h2>
              <p className="mb-6 opacity-90">Đội ngũ hỗ trợ của chúng tôi luôn sẵn sàng giúp đỡ bạn</p>
              <Button asChild variant="secondary" className="rounded-xl px-8">
                <a href="/contact">Liên hệ hỗ trợ</a>
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
