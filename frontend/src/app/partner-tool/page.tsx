import Link from 'next/link';

export default function PartnerToolIndex() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-orange-100 px-4">
      <div className="text-center max-w-md">
        <div className="text-5xl mb-6">🛠️</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-3">
          Vun Vén Partner Tool
        </h1>
        <p className="text-gray-600 mb-8">
          Trang landing page cua doi tac VunVen. Vui long truy cap dung link tu doi tac.
        </p>
        <Link
          href="https://vunven.vn/partner"
          className="inline-block px-6 py-3 bg-orange-500 text-white font-medium rounded-lg hover:bg-orange-600 transition-colors"
        >
          Tim hieu ve Partner
        </Link>
      </div>
    </div>
  );
}
