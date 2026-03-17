import { KeyBindings } from './src/keybindings.ts'

const o = {
  counter: 0
}

const kb = new KeyBindings<typeof o>()

kb.attach(document, o)
kb.set('a', (ev, o) => {
  if (!ev.altKey) return
  console.log(o.counter++)
})

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function $(id: string): HTMLElement {
  const el = document.getElementById(id)
  if (!el) throw new Error(`#${id} not found`)
  return el
}

function getFocusable(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
  )
}

// ---------------------------------------------------------------------------
// USE CASE 3 — Modal / Dialog
// ---------------------------------------------------------------------------

type ModalState = {
  onConfirm: () => void
  onCancel: () => void
}

const modalBindings = new KeyBindings<ModalState>()

modalBindings
  .set('Escape', (e, state) => {
    e.preventDefault()
    state.onCancel()
  })
  .set('Enter', (e, state) => {
    // Only confirm if focus is NOT already on a button (avoid double-fire)
    if ((e.target as HTMLElement).tagName === 'BUTTON') return
    e.preventDefault()
    state.onConfirm()
  })
  .set('Tab', (e, modal) => {
    // Trap focus inside modal
    const overlay = $('modal-overlay')
    const focusable = getFocusable(overlay)
    if (focusable.length === 0) return

    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault()
        last.focus()
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
  })

function openModal(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    const overlay = $('modal-overlay')
    const msg = $('modal-message')
    msg.textContent = message

    overlay.classList.remove('hidden')
    overlay.setAttribute('aria-hidden', 'false')

    // Focus the confirm button by default
    $('modal-confirm').focus()

    const state: ModalState = {
      onConfirm: () => closeModal(true),
      onCancel: () => closeModal(false),
    }

    function closeModal(result: boolean) {
      overlay.classList.add('hidden')
      overlay.setAttribute('aria-hidden', 'true')
      modalBindings.disattach()
      resolve(result)
    }

    // Attach to the overlay so focus is contained
    modalBindings.attach(overlay, state)

    // Wire up buttons
    $('modal-confirm').onclick = () => state.onConfirm()
    $('modal-cancel').onclick = () => state.onCancel()
  })
}

$('open-modal-btn').addEventListener('click', async () => {
  const confirmed = await openModal('Are you sure you want to delete this item?')
  $('modal-result').textContent = confirmed
    ? '✅ Confirmed — item deleted.'
    : '❌ Cancelled — nothing changed.'
})

// ---------------------------------------------------------------------------
// USE CASE 5 — Command Palette
// ---------------------------------------------------------------------------

type PaletteState = {
  getIndex: () => number
  setIndex: (i: number) => void
  getResults: () => CommandItem[]
  selectCurrent: () => void
  close: () => void
}

type CommandItem = {
  label: string
  description: string
  action: () => void
}

const COMMANDS: CommandItem[] = [
  { label: 'New File', description: 'Create a new document', action: () => notify('📄 New file created') },
  { label: 'Open Settings', description: 'Open the settings panel', action: () => notify('⚙️ Settings opened') },
  { label: 'Toggle Sidebar', description: 'Show or hide the sidebar', action: () => notify('🗂 Sidebar toggled') },
  { label: 'Run Tests', description: 'Execute the test suite', action: () => notify('🧪 Tests running…') },
  { label: 'Git Commit', description: 'Stage and commit current changes', action: () => notify('✅ Committed') },
  { label: 'Format Document', description: 'Auto-format the current file', action: () => notify('✨ Document formatted') },
  { label: 'Open Terminal', description: 'Launch an integrated terminal', action: () => notify('💻 Terminal opened') },
  { label: 'Search Files', description: 'Find files by name', action: () => notify('🔍 Searching files…') },
]

const paletteBindings = new KeyBindings<PaletteState>()

paletteBindings
  .set('ArrowDown', (e, s) => {
    e.preventDefault()
    const next = (s.getIndex() + 1) % s.getResults().length
    s.setIndex(next)
    renderPaletteResults(s.getResults(), next)
  })
  .set('ArrowUp', (e, s) => {
    e.preventDefault()
    const prev = (s.getIndex() - 1 + s.getResults().length) % s.getResults().length
    s.setIndex(prev)
    renderPaletteResults(s.getResults(), prev)
  })
  .set('Enter', (e, s) => {
    e.preventDefault()
    s.selectCurrent()
  })
  .set('Escape', (e, s) => {
    e.preventDefault()
    s.close()
  })

let paletteIndex = 0
let paletteResults: CommandItem[] = [...COMMANDS]

function renderPaletteResults(results: CommandItem[], activeIndex: number) {
  const list = $('palette-list')
  list.innerHTML = ''

  if (results.length === 0) {
    list.innerHTML = '<li class="palette-empty">No commands found</li>'
    return
  }

  results.forEach((cmd, i) => {
    const li = document.createElement('li')
    li.className = 'palette-item' + (i === activeIndex ? ' active' : '')
    li.innerHTML = `
      <span class="palette-label">${cmd.label}</span>
      <span class="palette-desc">${cmd.description}</span>
    `
    li.addEventListener('mouseenter', () => {
      paletteIndex = i
      renderPaletteResults(paletteResults, i)
    })
    li.addEventListener('click', () => {
      cmd.action()
      closePalette()
    })
    list.appendChild(li)
  })

  // Scroll active item into view
  const activeEl = list.querySelectorAll('.palette-item')[activeIndex] as HTMLElement
  activeEl?.scrollIntoView({ block: 'nearest' })
}

function openPalette() {
  const palette = $('command-palette')
  const input = $('palette-input') as HTMLInputElement
  palette.classList.remove('hidden')
  palette.setAttribute('aria-hidden', 'false')

  paletteIndex = 0
  paletteResults = [...COMMANDS]
  input.value = ''
  renderPaletteResults(paletteResults, paletteIndex)
  input.focus()

  const state: PaletteState = {
    getIndex: () => paletteIndex,
    setIndex: (i) => { paletteIndex = i },
    getResults: () => paletteResults,
    selectCurrent: () => {
      paletteResults[paletteIndex]?.action()
      closePalette()
    },
    close: closePalette,
  }

  paletteBindings.attach(palette, state)
}

function closePalette() {
  const palette = $('command-palette')
  palette.classList.add('hidden')
  palette.setAttribute('aria-hidden', 'true')
  paletteBindings.disattach()
}

// Filter on input
$('palette-input').addEventListener('input', (e) => {
  const query = (e.target as HTMLInputElement).value.toLowerCase()
  paletteResults = COMMANDS.filter(
    (c) => c.label.toLowerCase().includes(query) || c.description.toLowerCase().includes(query)
  )
  paletteIndex = 0
  renderPaletteResults(paletteResults, paletteIndex)
})

// Click-outside to close
$('command-palette').addEventListener('click', (e) => {
  if (e.target === $('command-palette')) closePalette()
})

// Global Ctrl+K / Cmd+K to open palette
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault()
    const palette = $('command-palette')
    if (palette.classList.contains('hidden')) {
      openPalette()
    } else {
      closePalette()
    }
  }
})

$('open-palette-btn').addEventListener('click', openPalette)

// ---------------------------------------------------------------------------
// Notification helper
// ---------------------------------------------------------------------------

function notify(message: string) {
  const area = $('notification-area')
  const toast = document.createElement('div')
  toast.className = 'toast'
  toast.textContent = message
  area.appendChild(toast)

  // Trigger animation
  requestAnimationFrame(() => toast.classList.add('show'))
  setTimeout(() => {
    toast.classList.remove('show')
    setTimeout(() => toast.remove(), 300)
  }, 2500)
}

Object.assign(window, { KeyBindings: KeyBindings })
