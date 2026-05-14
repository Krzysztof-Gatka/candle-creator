export default function SuccessPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4 text-3xl">
          ✓
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Quote request sent!</h1>
        <p className="text-gray-500 mb-6">
          Thank you! We have received your candle configuration and will get back to you shortly.
        </p>
        <a
          href="/"
          className="inline-block bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg px-6 py-2.5 transition-colors"
        >
          Configure another candle
        </a>
      </div>
    </div>
  );
}
