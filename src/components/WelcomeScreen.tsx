interface WelcomeScreenProps {
  onOpen: () => void
}

export function WelcomeScreen({ onOpen }: WelcomeScreenProps) {
  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-8">
      <div className="max-w-md text-center">
        <div className="text-5xl mb-4 select-none">◻</div>
        <h1 className="text-3xl font-semibold text-gray-900 mb-2 tracking-tight">
          Canvas
        </h1>
        <p className="text-gray-400 text-base mb-10 leading-relaxed">
          A visual workspace for your ideas, notes, and running projects.
          <br />
          Everything stays on your machine.
        </p>

        <button
          type="button"
          onClick={onOpen}
          className="inline-flex items-center gap-2 px-6 py-3 bg-gray-900 text-white rounded-xl text-sm font-medium hover:bg-gray-700 transition-colors cursor-pointer"
        >
          <span>📁</span>
          Open Workspace Folder
        </button>

        <p className="text-gray-300 text-xs mt-4">
          Your browser will ask for permission to access a local folder.
        </p>

        <div className="mt-12 grid grid-cols-3 gap-6 text-center">
          <FeatureItem icon="✍️" label="Text nodes" desc="Rich text with bold, italic, code" />
          <FeatureItem icon="🖼" label="Images" desc="URL or drag & drop files" />
          <FeatureItem icon="🌐" label="Live embeds" desc="localhost URLs included" />
        </div>
      </div>
    </div>
  )
}

function FeatureItem({ icon, label, desc }: { icon: string; label: string; desc: string }) {
  return (
    <div>
      <div className="text-2xl mb-1">{icon}</div>
      <div className="text-xs font-medium text-gray-700">{label}</div>
      <div className="text-xs text-gray-400 mt-0.5">{desc}</div>
    </div>
  )
}
