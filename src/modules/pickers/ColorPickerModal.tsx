import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react'
import { hexToHsv, hsvToHex } from '../tokens/colors/colorUtils'
import { useThemeMode } from '../theme/ThemeModeContext'
import { TextField } from '../../components/adapters/TextField'
import { Modal } from '../../components/adapters/Modal'

export type ColorPickerModalProps = {
  open: boolean
  defaultHex: string
  onClose: () => void
  onAccept: (hex: string) => void
}

export function ColorPickerModal({ open, defaultHex, onClose, onAccept }: ColorPickerModalProps) {
  const svRef = useRef<HTMLDivElement | null>(null)
  const hRef = useRef<HTMLDivElement | null>(null)
  const [hsvState, setHsvState] = useState<{ h: number; s: number; v: number }>(() =>
    hexToHsv(/^#([0-9a-f]{6})$/i.test(defaultHex) ? defaultHex : '#000000'),
  )
  const [hexInput, setHexInput] = useState<string>(() =>
    (/^#([0-9a-f]{6})$/i.test(defaultHex) ? defaultHex : '#000000').toLowerCase(),
  )

  // Keep a ref to hsvState so mousemove handlers always see the latest value
  const hsvRef = useRef(hsvState)
  useLayoutEffect(() => {
    hsvRef.current = hsvState
  })

  // Reset the picker to defaultHex whenever the modal opens or defaultHex changes while open
  const [prevOpen, setPrevOpen] = useState(open)
  const [prevDefaultHex, setPrevDefaultHex] = useState(defaultHex)
  if (open !== prevOpen || defaultHex !== prevDefaultHex) {
    setPrevOpen(open)
    setPrevDefaultHex(defaultHex)
    if (open) {
      const hex = /^#([0-9a-f]{6})$/i.test(defaultHex) ? defaultHex : '#000000'
      setHsvState(hexToHsv(hex))
      setHexInput(hex.toLowerCase())
    }
  }

  useEffect(() => {
    if (open) {
      // Close any open overlays when the modal opens
      window.dispatchEvent(new CustomEvent('closeAllPickersAndPanels'))
    }
  }, [open, defaultHex])

  const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

  const updateSV = useCallback((clientX: number, clientY: number) => {
    const el = svRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const s = clamp((clientX - rect.left) / rect.width, 0, 1)
    const v = clamp(1 - (clientY - rect.top) / rect.height, 0, 1)
    const next = { ...hsvRef.current, s, v }
    setHsvState(next)
    hsvRef.current = next
    setHexInput(hsvToHex(next.h, next.s, next.v).toLowerCase())
  }, [])

  const updateH = useCallback((clientX: number) => {
    const el = hRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const h = clamp(((clientX - rect.left) / rect.width) * 360, 0, 360)
    const next = { ...hsvRef.current, h }
    setHsvState(next)
    hsvRef.current = next
    setHexInput(hsvToHex(next.h, next.s, next.v).toLowerCase())
  }, [])

  const handleAccept = () => {
    const hex = hsvToHex(hsvState.h, hsvState.s, hsvState.v).toLowerCase()
    onAccept(hex)
  }

  const thumbLeft = `${hsvState.s * 100}%`
  const thumbTop = `${(1 - hsvState.v) * 100}%`
  const hueThumbLeft = `${(hsvState.h / 360) * 100}%`
  const gradientColor = hsvToHex(hsvState.h, 1, 1)
  const currentHex = hsvToHex(hsvState.h, hsvState.s, hsvState.v).toLowerCase()
  const { mode } = useThemeMode()

  const layer3Base = `--recursica_brand_layer_3_properties`

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title="Add color scale"
      layer="layer-3"
      primaryActionLabel="Create Scale"
      onPrimaryAction={handleAccept}
      secondaryActionLabel="Cancel"
      onSecondaryAction={onClose}
      showFooter={true}
      padding={true}
      zIndex={20000}
      trapFocus={false}
    >
      <div style={{ display: 'grid', gap: 16 }}>
        <div
          ref={svRef}
          onMouseDown={(e) => {
            e.preventDefault()
            e.stopPropagation()
            updateSV(e.clientX, e.clientY)
            const move = (ev: MouseEvent) => {
              ev.preventDefault()
              updateSV(ev.clientX, ev.clientY)
            }
            const up = () => {
              window.removeEventListener('mousemove', move)
              window.removeEventListener('mouseup', up)
            }
            window.addEventListener('mousemove', move)
            window.addEventListener('mouseup', up)
          }}
          style={{
            position: 'relative',
            width: '100%',
            height: 200,
            borderRadius: 8,
            background: `linear-gradient(0deg, #000, transparent), linear-gradient(90deg, #fff, ${gradientColor})`,
            cursor: 'crosshair',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: thumbLeft,
              top: thumbTop,
              transform: 'translate(-50%, -50%)',
              width: 14,
              height: 14,
              borderRadius: '50%',
              border: '2px solid #fff',
              boxShadow: '0 0 0 1px rgba(0,0,0,0.5)',
              pointerEvents: 'none',
            }}
          />
        </div>

        <div
          ref={hRef}
          onMouseDown={(e) => {
            e.preventDefault()
            e.stopPropagation()
            updateH(e.clientX)
            const move = (ev: MouseEvent) => {
              ev.preventDefault()
              updateH(ev.clientX)
            }
            const up = () => {
              window.removeEventListener('mousemove', move)
              window.removeEventListener('mouseup', up)
            }
            window.addEventListener('mousemove', move)
            window.addEventListener('mouseup', up)
          }}
          style={{
            position: 'relative',
            width: '100%',
            height: 16,
            borderRadius: 8,
            background: 'linear-gradient(90deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)',
            cursor: 'ew-resize',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: hueThumbLeft,
              top: '50%',
              transform: 'translate(-50%, -50%)',
              width: 16,
              height: 16,
              borderRadius: '50%',
              border: '2px solid #fff',
              boxShadow: '0 0 0 1px rgba(0,0,0,0.5)',
              pointerEvents: 'none',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: 8,
              background: currentHex,
              border: `1px solid var(${layer3Base}-border-color, rgba(0,0,0,0.1))`,
              flexShrink: 0,
            }}
          />
          <TextField
            value={hexInput}
            onChange={(e) => {
              const raw = e.currentTarget.value
              setHexInput(raw)
              const m = raw.match(/^#?[0-9a-fA-F]{6}$/i)
              if (m) {
                const normalized = (raw.startsWith('#') ? raw : `#${raw}`).toLowerCase()
                setHsvState(hexToHsv(normalized))
              }
            }}
            placeholder="#000000"
            style={{ flex: 1, fontSize: 14 }}
            layer="layer-3"
          />
        </div>
      </div>
    </Modal>
  )
}
