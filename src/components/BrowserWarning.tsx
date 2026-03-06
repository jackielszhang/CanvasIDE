export function BrowserWarning() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
      <div className="max-w-md text-center">
        <div className="text-5xl mb-6">🌐</div>
        <h1 className="text-2xl font-semibold text-gray-900 mb-3">
          Chrome or Edge required
        </h1>
        <p className="text-gray-500 leading-relaxed mb-6">
          Canvas uses the{' '}
          <a
            href="https://developer.mozilla.org/en-US/docs/Web/API/File_System_Access_API"
            target="_blank"
            rel="noreferrer"
            className="text-blue-500 hover:underline"
          >
            File System Access API
          </a>{' '}
          to save your work locally. This API is only available in Chromium-based browsers.
        </p>
        <div className="flex gap-3 justify-center">
          <a
            href="https://www.google.com/chrome/"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 transition-colors"
          >
            Download Chrome
          </a>
          <a
            href="https://www.microsoft.com/en-us/edge"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 bg-gray-700 text-white rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors"
          >
            Download Edge
          </a>
        </div>
      </div>
    </div>
  )
}
