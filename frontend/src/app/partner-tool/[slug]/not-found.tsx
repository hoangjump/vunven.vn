import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function PartnerPageNotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas px-4">
      <div className="text-center max-w-md">
        <div className="text-rating-display text-hairline mb-4">404</div>
        <h1 className="text-display-lg text-ink mb-2">
          Trang không tồn tại
        </h1>
        <p className="text-body-md text-vv-textMuted mb-8">
          Xin lỗi, trang bạn đang tìm không tồn tại hoặc đã bị xóa.
        </p>
        <Link href="/">
          <Button variant="pill" size="md">
            Về trang chủ
          </Button>
        </Link>
      </div>
    </div>
  );
}
