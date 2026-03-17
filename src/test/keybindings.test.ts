/**
 * @jest-environment jsdom
 */

import { KeyBindings } from '../keybindings'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function makeKeyboardEvent(key: string): KeyboardEvent {
  return new KeyboardEvent('keydown', { key, bubbles: true })
}

function makeGenericEvent(): Event {
  return new Event('keydown')
}

// ---------------------------------------------------------------------------
// constructor / Map inheritance
// ---------------------------------------------------------------------------
describe('KeyBindings – constructor & Map inheritance', () => {
  it('creates an empty instance that is a Map', () => {
    const kb = new KeyBindings<null>()
    expect(kb).toBeInstanceOf(Map)
    expect(kb.size).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// set / get
// ---------------------------------------------------------------------------
describe('KeyBindings – set / get', () => {
  it('stores and retrieves a handler by key', () => {
    const kb = new KeyBindings<null>()
    const fn = jest.fn()
    kb.set('Enter', fn)
    expect(kb.get('Enter')).toBe(fn)
  })

  it('returns undefined for an unregistered key', () => {
    const kb = new KeyBindings<null>()
    expect(kb.get('Enter')).toBeUndefined()
  })

  it('overwrites a previous handler for the same key', () => {
    const kb = new KeyBindings<null>()
    const fn1 = jest.fn()
    const fn2 = jest.fn()
    kb.set('Enter', fn1)
    kb.set('Enter', fn2)
    expect(kb.get('Enter')).toBe(fn2)
  })

  it('returns the KeyBindings instance (fluent API)', () => {
    const kb = new KeyBindings<null>()
    const result = kb.set('Escape', jest.fn())
    expect(result).toBe(kb)
  })
})

// ---------------------------------------------------------------------------
// execute
// ---------------------------------------------------------------------------
describe('KeyBindings – execute', () => {
  it('calls the matching handler with (event, t)', () => {
    const kb = new KeyBindings<string>()
    const fn = jest.fn()
    kb.set('Enter', fn)

    const e = makeKeyboardEvent('Enter')
    kb.execute(e, 'ctx')

    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith(e, 'ctx')
  })

  it('does nothing when the key has no registered handler', () => {
    const kb = new KeyBindings<null>()
    // Should not throw
    expect(() => kb.execute(makeKeyboardEvent('Enter'), null)).not.toThrow()
  })

  it('ignores non-KeyboardEvent events', () => {
    const kb = new KeyBindings<null>()
    const fn = jest.fn()
    kb.set('Enter', fn)

    kb.execute(makeGenericEvent() as KeyboardEvent, null)

    expect(fn).not.toHaveBeenCalled()
  })

  it('passes the context value (T) correctly to the handler', () => {
    const kb = new KeyBindings<{ id: number }>()
    const received: Array<{ id: number }> = []
    kb.set('Tab', (_e, t) => received.push(t))

    const ctx = { id: 42 }
    kb.execute(makeKeyboardEvent('Tab'), ctx)

    expect(received).toEqual([ctx])
  })
})

// ---------------------------------------------------------------------------
// attach & disattach
// ---------------------------------------------------------------------------

describe('KeyBindings – attach', () => {
  it('attach with any HTMLElement', () => {
    const kb = new KeyBindings<string>()
    const fn = jest.fn()
    kb.set('ArrowDown', fn)

    const el = document.createElement('span')
    kb.attach(el, 'ctx', () => true)

    el.dispatchEvent(makeKeyboardEvent('ArrowDown'))
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('attach with Document', () => {
    const kb = new KeyBindings<string>()
    const fn = jest.fn()
    kb.set('ArrowDown', fn)

    const el = document
    kb.attach(el, 'ctx', () => true)

    el.dispatchEvent(makeKeyboardEvent('ArrowDown'))
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('fires the bound handler when a matching key is pressed', () => {
    const kb = new KeyBindings<string>()
    const fn = jest.fn()
    kb.set('ArrowDown', fn)

    const el = document.createElement('div')
    kb.attach(el, 'ctx', () => true)

    el.dispatchEvent(makeKeyboardEvent('ArrowDown'))
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('fires by default when the when the guard function is undefined', () => {
    const kb = new KeyBindings<string>()
    const fn = jest.fn()
    kb.set('ArrowDown', fn)

    const el = document.createElement('div')
    kb.attach(el, 'ctx')

    el.dispatchEvent(makeKeyboardEvent('ArrowDown'))
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('does NOT fire when the guard function returns false', () => {
    const kb = new KeyBindings<null>()
    const fn = jest.fn()
    kb.set('ArrowDown', fn)

    const el = document.createElement('div')
    kb.attach(el, null, () => false)

    el.dispatchEvent(makeKeyboardEvent('ArrowDown'))
    expect(fn).not.toHaveBeenCalled()
  })

  it('calls the guard with the KeyboardEvent', () => {
    const kb = new KeyBindings<null>()
    kb.set('Enter', jest.fn())

    const el = document.createElement('div')
    const guard = jest.fn(() => true)
    kb.attach(el, null, guard)

    const e = makeKeyboardEvent('Enter')
    el.dispatchEvent(e)

    expect(guard).toHaveBeenCalledTimes(1)
    expect(guard).toHaveBeenCalledWith(expect.any(KeyboardEvent))
  })

  it('ignores non-keyboard events dispatched on the element', () => {
    const kb = new KeyBindings<null>()
    const fn = jest.fn()
    kb.set('click', fn)          // contrived key name

    const el = document.createElement('div')
    kb.attach(el, null, () => true)

    // Dispatch a plain Event (not a KeyboardEvent) on the keydown listener path
    // We do this by directly calling the internal listener via a MouseEvent
    el.dispatchEvent(new MouseEvent('keydown'))   // not a KeyboardEvent instance
    expect(fn).not.toHaveBeenCalled()
  })

  it('detaches the previous element when attach is called a second time', () => {
    const kb = new KeyBindings<null>()
    const fn = jest.fn()
    kb.set('Enter', fn)

    const el1 = document.createElement('div')
    const el2 = document.createElement('div')

    kb.attach(el1, null, () => true)
    kb.attach(el2, null, () => true) // should call disattach on el1 first

    // el1 must no longer fire
    el1.dispatchEvent(makeKeyboardEvent('Enter'))
    expect(fn).not.toHaveBeenCalled()

    // el2 should fire
    el2.dispatchEvent(makeKeyboardEvent('Enter'))
    expect(fn).toHaveBeenCalledTimes(1)
  })
})

describe('KeyBindings – disattach', () => {
  it('disattach works with document as target', () => {
    const kb = new KeyBindings<null>()
    const fn = jest.fn()
    kb.set('Escape', fn)

    const el = document
    kb.attach(el, null, () => true)

    el.dispatchEvent(makeKeyboardEvent('Escape'))
    expect(fn).toHaveBeenCalledTimes(1)

    kb.disattach()

    el.dispatchEvent(makeKeyboardEvent('Escape'))
    expect(fn).toHaveBeenCalledTimes(1) // still 1 – not called again
  })


  it('stops firing after disattach is called', () => {
    const kb = new KeyBindings<null>()
    const fn = jest.fn()
    kb.set('Escape', fn)

    const el = document.createElement('div')
    kb.attach(el, null, () => true)

    el.dispatchEvent(makeKeyboardEvent('Escape'))
    expect(fn).toHaveBeenCalledTimes(1)

    kb.disattach()

    el.dispatchEvent(makeKeyboardEvent('Escape'))
    expect(fn).toHaveBeenCalledTimes(1) // still 1 – not called again
  })

  it('is a no-op when called before any attach', () => {
    const kb = new KeyBindings<null>()
    expect(() => kb.disattach()).not.toThrow()
  })

  it('is safe to call multiple times', () => {
    const kb = new KeyBindings<null>()
    const el = document.createElement('div')
    kb.attach(el, null, () => true)

    kb.disattach()
    expect(() => kb.disattach()).not.toThrow()
  })
})

// ---------------------------------------------------------------------------
// Edge / integration cases
// ---------------------------------------------------------------------------

describe('KeyBindings – edge cases', () => {
  it('supports arbitrary string keys (custom / non-standard)', () => {
    const kb = new KeyBindings<null>()
    const fn = jest.fn()
    kb.set('ü', fn)

    kb.execute(makeKeyboardEvent('ü'), null)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('supports generic type parameter (object context)', () => {
    interface State { count: number }
    const kb = new KeyBindings<State>()
    const state: State = { count: 0 }
    kb.set('ArrowUp', (_e, s) => { s.count++ })

    kb.execute(makeKeyboardEvent('ArrowUp'), state)
    expect(state.count).toBe(1)
  })

  it('can hold multiple keys and dispatches only the matching one', () => {
    const kb = new KeyBindings<null>()
    const fnEnter = jest.fn()
    const fnEscape = jest.fn()
    kb.set('Enter', fnEnter)
    kb.set('Escape', fnEscape)

    kb.execute(makeKeyboardEvent('Enter'), null)

    expect(fnEnter).toHaveBeenCalledTimes(1)
    expect(fnEscape).not.toHaveBeenCalled()
  })
})
