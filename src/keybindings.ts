/**
 * KeyBindings Versão 1
 * Objeto para administrar keyboard event listeners em um elemento específico, tornando fácil e dinâmico
 * o mapeamento de tecla -> ação e a limpeza desses event listeners, importante para que não haja vazamento 
 * de memória.
 */

export type KeyboardKey =
  'ArrowDown' | 'ArrowUp' | 'ArrowLeft' | 'ArrowRight' |
  'Home' | 'End' | 'PageUp' | 'PageDown' |
  'Enter' | 'Escape' | 'Tab' | 'Backspace' |
  'Delete' | ' ' | 'Shift' | 'Control' |
  'Alt' | 'Meta' | 'F1' | 'F2' |
  'F3' | 'F4' | 'F5' | 'F6' |
  'F7' | 'F8' | 'F9' | 'F10' |
  'F11' | 'F12' | (string & {})

export type ShouldExecute = boolean
export type Action<T> = (e: KeyboardEvent, actor: T) => void
export type EventListenerParams = {
  eventTarget: HTMLElement | Document,
  eventType?: HTMLElementEventMap
  eventHandler: (ev: KeyboardEvent) => void
}

export interface IKeyBindings<T> extends Map<KeyboardKey, Action<T>> {
  attach(eventTarget: HTMLElement, actor: T, shouldExecuteChecker?: (ev: KeyboardEvent) => ShouldExecute): void
  disattach(): void
  set(eventKey: KeyboardKey, eventHandler: Action<T>): this
  get(eventKey: KeyboardKey): Action<T> | undefined
  execute(ev: KeyboardEvent, actor: T): void
}

export class KeyBindings<T> extends Map<KeyboardKey, Action<T>> implements IKeyBindings<T> {
  #listener?: EventListenerParams

  constructor() {
    super()
  }

  attach(eventTarget: HTMLElement | Document, actor: T, shouldExecuteChecker?: (ev: KeyboardEvent) => ShouldExecute) {
    this.disattach()

    const eventHandler = (ev: KeyboardEvent) => {
      if (!(ev instanceof KeyboardEvent)) return
      const shouldExecute = shouldExecuteChecker ? shouldExecuteChecker(ev) : true
      if (!shouldExecute) return
      this.execute(ev, actor)
    }

    if (eventTarget instanceof HTMLElement) {
      eventTarget.addEventListener('keydown', eventHandler)
    } else if (eventTarget instanceof Document) {
      eventTarget.addEventListener('keydown', eventHandler)
    }

    this.#listener = {
      eventTarget,
      eventHandler
    }
  }

  disattach() {
    if (!this.#listener) return

    const { eventTarget, eventHandler } = this.#listener
    if (eventTarget instanceof HTMLElement) {
      eventTarget.removeEventListener('keydown', eventHandler)
    } else if (eventTarget instanceof Document) {
      eventTarget.removeEventListener('keydown', eventHandler)
    }
  }

  set(eventKey: KeyboardKey, action: Action<T>) {
    return super.set(eventKey, action)
  }

  get(eventKey: KeyboardKey): Action<T> | undefined {
    return super.get(eventKey)
  }

  execute(ev: KeyboardEvent, actor: T) {
    if (!(ev instanceof KeyboardEvent)) return
    this.get(ev.key)?.(ev, actor)
  }
}
