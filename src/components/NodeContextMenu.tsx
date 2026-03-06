import { useEffect, useRef } from 'react'

interface NodeContextMenuProps {
  x: number
  y: number
  onSelect: (type: 'text' | 'image' | 'embed') => void
  onClose: () => void
}

const NODE_TYPES = [
  { type: 'text' as const, icon: 'T', label: 'Text', desc: 'Rich text note' },
  { type: 'image' as const, icon: '🖼', label: 'Image', desc: 'URL or file drop' },
  { type: 'embed' as const, icon: '🌐', label: 'Embed', desc: 'Website or localhost' },
]

export function NodeContextMenu({ x, y, onSelect, onClose }: NodeContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('mousedown', handler)
    window.addEventListener('keydown', keyHandler)
    return () => {
      window.removeEventListener('mousedown', handler)
      window.removeEventListener('keydown', keyHandler)
    }
  }, [onClose])

  // Clamp to viewport
  const menuWidth = 180
  const clampedX = Math.min(x, window.innerWidth - menuWidth - 8)

  return (
    <div
      ref={menuRef}
      className="fixed z-50 bg-white border border-gray-200 rounded-xl shadow-lg py-1.5 overflow-hidden"
      style={{ left: clampedX, top: y, width: menuWidth }}
    >
      <p className="text-[10px] text-gray-400 uppercase tracking-wider px-3 py-1 font-medium">
        Add node
      </p>
      {NODE_TYPES.map(({ type, icon, label, desc }) => (
        <button
          key={type}
          type="button"
          className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-gray-50 transition-colors text-left"
          onClick={() => {
            onSelect(type)
            onClose()
          }}
        >
          <span className="text-base w-5 text-center">{icon}</span>
          <div>
            <div className="text-xs font-medium text-gray-700">{label}</div>
            <div className="text-[10px] text-gray-400">{desc}</div>
          </div>
        </button>
      ))}
    </div>
  )
}
