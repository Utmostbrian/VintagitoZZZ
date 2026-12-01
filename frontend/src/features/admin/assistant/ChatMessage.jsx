import { GREETING, formatTime, inlineParts, messageBlocks } from './chatFormat';

// Relleno de cada burbuja en el wireframe P-12 y su ancho como fracción de los 760 px del hilo.
const BUBBLES = {
  usuario: { box: 'bg-ink text-paper md:max-w-[70%] lg:w-[calc(529/760*100%)] lg:max-w-full pt-[14px] pb-[19px]', label: 'mb-[9px] text-paper', time: 'pr-[11px]' },
  saludo: { box: 'bg-paper md:max-w-[85%] lg:w-[calc(590/760*100%)] lg:max-w-full pt-[15px] pb-[14px]', label: 'mb-[9px] text-muted', time: 'pl-1' },
  asistente: { box: 'bg-paper md:max-w-[85%] lg:w-[calc(665/760*100%)] lg:max-w-full pt-[15px] pb-[10px]', label: 'mb-3 text-muted', time: 'pl-1' },
};

function bubbleKind(message) {
  if (message.autor === 'usuario') return 'usuario';
  return message.id === GREETING.id ? 'saludo' : 'asistente';
}

function InlineText({ text }) {
  return inlineParts(text).map(({ text: part, strong }, index) => (strong ? <strong key={index}>{part}</strong> : part));
}

function MessageText({ texto }) {
  return (
    <div className="max-w-[380px] space-y-2.5 text-sm leading-5">
      {messageBlocks(texto).map((block, index) => {
        if (block.type === 'paragraph') {
          return (
            <p key={index} className="whitespace-pre-line">
              <InlineText text={block.text} />
            </p>
          );
        }
        const List = block.ordered ? 'ol' : 'ul';
        return (
          <List key={index} className={`space-y-1 pl-5 ${block.ordered ? 'list-decimal' : 'list-disc'}`}>
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>
                <InlineText text={item} />
              </li>
            ))}
          </List>
        );
      })}
    </div>
  );
}

// En el aviso de «escribiendo» la etiqueta se oculta al lector de pantalla: solo se anuncia el estado.
function Bubble({ kind, labelHidden, children, ...props }) {
  const bubble = BUBBLES[kind];
  return (
    <div {...props} className={`w-fit max-w-full rounded-panel border-2 border-ink px-4 ${bubble.box}`}>
      <p aria-hidden={labelHidden} className={`text-[10px] leading-none font-semibold uppercase ${bubble.label}`}>
        {kind === 'usuario' ? 'Tú' : 'Asistente'}
      </p>
      {children}
    </div>
  );
}

/** Burbuja del hilo: ASISTENTE con borde negro y TÚ en negro, como en el wireframe P-12. */
export function ChatMessage({ message }) {
  const kind = bubbleKind(message);
  return (
    <li className={`flex flex-col ${kind === 'usuario' ? 'items-end' : 'items-start'}`}>
      <Bubble kind={kind}>
        <MessageText texto={message.texto} />
      </Bubble>
      {message.fecha && (
        <time dateTime={message.fecha} className={`mt-[11px] text-[10px] leading-none text-muted ${BUBBLES[kind].time}`}>
          {formatTime(message.fecha)}
        </time>
      )}
    </li>
  );
}

const TYPING_DOT_DELAYS_MS = [0, 150, 300];

/** Respuesta en camino: la misma burbuja del asistente con tres puntos; quietos si se pide menos movimiento. */
export function TypingMessage() {
  return (
    <li className="flex flex-col items-start">
      <Bubble kind="asistente" labelHidden role="status" aria-live="polite">
        <span aria-hidden="true" className="flex h-5 items-center gap-1.5">
          {TYPING_DOT_DELAYS_MS.map((delay) => (
            <span key={delay} className="size-1.5 rounded-full bg-muted motion-safe:animate-bounce" style={{ animationDelay: `${delay}ms` }} />
          ))}
        </span>
        <span className="sr-only">VINTAGITO IA está escribiendo…</span>
      </Bubble>
    </li>
  );
}
