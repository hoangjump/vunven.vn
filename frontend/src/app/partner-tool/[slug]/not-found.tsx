import Link from 'next/link';

export default function PartnerPageNotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center max-w-md">
        <div className="text-6xl font-bold text-gray-200 mb-4">404</div>
        <h1 className="text-2xl font-semibold text-gray-900 mb-2">
          Trang khong ton tai
        </h1>
        <p className="text-gray-500 mb-8">
          Xin loi, trang ban dang tim khong ton tai hoac da bi xoa.
        </p>
        <Link
          href="/"
          className="inline-block px-6 py-3 bg-orange-500 text-white font-medium rounded-lg hover:bg-orange-600 transition-colors"
        >
          Ve trang chu
        </Link>
      </div>
    </div>
  );
}
