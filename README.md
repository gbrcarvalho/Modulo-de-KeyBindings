# KeyBindings

Um leve, type-safe mapeador de tecla -> ação para TypeScript. Acople, execute e remova atalhos de teclado de forma limpa e organizada qualquer elemento HTML, incluindo o document, tendo total controle de quando as ações serão executadas.

---

## Funcionalidades

- ✅ Mapeador de comandos type-safe usando genericos do TypeScript
- ✅ Acoplar e desacoplar event listeners, sem vazamento de memória
- ✅ Controle de execução com o callback passado no metodo de acoplamento
- ✅ Extende a estrutura `Map` nativa — API pequena e familiar
- ✅ Funciona com qualquer element HTML 
- ✅ Sem dependências 

---

## Instalação

Copie `keybindings.ts` para o seu projeto TypeScript. Sem necessidade de Gerenciador de Pacotes.

```ts
import { KeyBindings } from './keybindings'
```

---

## Uso

### Exemplo Básico

```ts
type EditorState = { content: string }

const bindings = new KeyBindings<EditorState>()

bindings.set('Escape', (e, state) => {
  e.preventDefault()
  console.log('Fechando Editor...')
})

bindings.set('Enter', (e, state) => {
  console.log('Salvando:', state.content)
})

const editorEl = document.getElementById('editor')!
const state: EditorState = { content: '' }

bindings.attach(editorEl, state, (e) => {
  // Só executa os comandos quando o editor está focado
  return document.activeElement === editorEl
})
```

### Desacoplando Event Listeners

```ts
bindings.disattach()
```

### Execução manual de um comando

```ts
element.addEventListener('keydown', (e) => {
  bindings.execute(e, myState)
})
```

---

## API

### `new KeyBindings<T>()`

Cria uma nova instancia `KeyBindings`. `T` é o tipo do objeto passado em todos os comandos.

---

### `.set(eventKey, action)`

Associa uma tecla a uma função específica que deve ser executada quando a tecla for pressionada.

| Parameter      | Type                                    | Description |
|----------------|-----------------------------------------|-----------------------------------------------------------|
| `eventKey`     | `KeyboardKey`                           | O valor `KeyboardEvent.key` que obtém a função salva      |
| `action`       | `(ev: KeyboardEvent, actor: T) => void` | Função chamada quando a tecla é pressionada, se permitido |

```ts
bindings.set('ArrowDown', (e, state) => {
  e.preventDefault()
  state.selectedIndex++
})
```

---

### `.attach(eventTarget, actor, shouldExecuteChecker?)`

Acopla um `keydown` listener a um elemento HTML.

| Parameter               | Type                             | Description                             |
|-------------------------|----------------------------------|-----------------------------------------|
| `eventTarget`           | `HTMLElement`                    | O element que escuta o evento           |
| `actor`                 | `T`                              | Objeto passado para executar as ações   |
| `shouldExecuteChecker?` | `(ev: KeyboardEvent) => boolean` | Retorna `true` para permitir a execução |

> Chamar `.attach()` mais de uma vez automaticamente chama `.disattach()` primeiro, para não criar listeners duplicados.

---

### `.disattach()`

Remove o `keydown` listener atual. Seguro de chamar várias vezes, mesmo se já estiver desacoplado.

---

### `.execute(ev: KeyboardEvent, actor: T)`

Aciona manualmente o comando da tecla respectiva.

---

### `.get(key)`

Retorna o handler mapeado para a tecla 'key', ou `undefined` se não existir.

---

## Notas de design

**Por que extender `Map`?**
Entrega uma interface pequena e familiar para o dev TypeScript/JavaScript para mapear comandos.

**Por que o callback `shouldExecuteChecker`?**
Isso permite desacoplar quando comandos são chamados de como são registrados. Isso é útil em SPAs onde multiplos componentes escutam eventos do teclado simultaneamente.

**Porque genericos?**
Comandos muitas vezes precisam ler ou alterar estados de objetos de forma compartilhada(conteudo de um editor, indice de seleção, posição em um jogo). Passar um tipo generico permite manipular qualquer tipo de objeto diretamente, evita uso de closures e mantém as funções puras e testáveis.

---

## Licença

MIT
