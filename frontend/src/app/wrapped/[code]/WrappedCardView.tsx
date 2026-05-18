'use client';

import { useRef, useEffect } from 'react';
import { FadeInView } from '@/components/ui/fade-in-view';
import { Button } from '@/components/ui/button';
import { Share2, Download } from 'lucide-react';

interface WrappedCardViewProps {
  code: string;
  html: string;
}

export default function WrappedCardView({ code, html }: WrappedCardViewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (iframeRef.current) {
      const doc = iframeRef.current.contentDocument;
      if (doc) {
        doc.open();
        doc.write(html);
        doc.close();
      }
    }
  }, [html]);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/wrapped/${code}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'VunVen Wrapped - Tổng kết mua sắm',
          text: 'Xem tổng kết mua sắm của mình trên VunVen!',
          url: shareUrl,
        });
      } catch {
        // User cancelled share
      }
    } else {
      await navigator.clipboard.writeText(shareUrl);
    }
  };

  return (
    <div className="bg-canvas text-ink min-h-screen">
      <div className="mx-auto max-w-[1280px] px-4 py-section">
        {/* Page heading */}
        <FadeInView direction="up">
          <div className="mb-8">
            <h1 className="text-display-lg text-ink">Wrapped</h1>
            <p className="text-body-md text-vv-textMuted mt-2">
              Tổng kết mua sắm của bạn trên VunVen
            </p>
          </div>
        </FadeInView>

        {/* Wrapped card content */}
        <FadeInView direction="up" delay={0.1}>
          <div className="rounded-md border border-hairline overflow-hidden shadow-card">
            <iframe
              ref={iframeRef}
              className="w-full border-0"
              style={{ minHeight: '600px' }}
              title="VunVen Wrapped Card"
              sandbox="allow-same-origin"
            />
          </div>
        </FadeInView>

        {/* Actions */}
        <FadeInView direction="up" delay={0.2}>
          <div className="mt-6 flex items-center justify-center gap-4">
            <Button
              variant="primary"
              size="md"
              className="rounded-full"
              onClick={handleShare}
            >
              <Share2 className="mr-2 h-4 w-4" />
              Chia sẻ
            </Button>
            <Button
              variant="secondary"
              size="md"
              className="rounded-full"
              onClick={() => window.print()}
            >
              <Download className="mr-2 h-4 w-4" />
              Tải về
            </Button>
          </div>
        </FadeInView>
      </div>
    </div>
  );
}
