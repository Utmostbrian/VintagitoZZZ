import { GREETING, formatTime } from './chatFormat';

// Ancho y relleno de cada burbuja medidos en el wireframe P-12 (lienzo de 1440 px).
const BUBBLES = {
  usuario: { box: 'bg-ink text-paper md:max-w-[70%] lg:w-[529px] lg:max-w-full pt-[14px] pb-[19px]', label: 'mb-[9px] text-paper', time: 'pr-[11px]' },
  saludo: { box: 'bg-paper md:max-w-[85%] lg:w-[590px] lg:max-w-full pt-[15px] pb-[14px]', label: 'mb-[9px] text-muted', time: 'pl-1' },
  asistente: { box: 'bg-paper md:max-w-[85%] lg:w-[665px] lg:max-w-full pt-[15px] pb-[10px]', label: 'mb-3 text-muted', time: 'pl-1' },
};

function bubbleKind(message) {
  if (message.autor === 'usuario') return 'usuario';
  return message.id === GREETING.id ? 'saludo' : 'asistente';
}

function MessageText({ texto }) {
  return (
    <div className="max-w-[380px] space-y-2.5 text-sm leading-5">
      {texto.split(/\n{2,}/).map((paragraph, index) => (
        <p key={index} className="whitespace-pre-line">
          {paragraph}
        </p>
      ))}
    </div>
  );
}

/** Burbuja del hilo: ASISTENTE con borde negro y TÚ en negro, como en el wireframe P-12. */
export function ChatMessage({ message }) {
  const fromUser = message.autor === 'usuario';
  const bubble = BUBBLES[bubbleKind(message)];
  return (
    <li className={`flex flex-col ${fromUser ? 'items-end' : 'items-start'}`}>
      <div className={`w-fit max-w-full rounded-panel border-2 border-ink px-4 ${bubble.box}`}>
        <p className={`text-[10px] leading-none font-semibold uppercase ${bubble.label}`}>{fromUser ? 'Tú' : 'Asistente'}</p>
        <MessageText texto={message.texto} />
      </div>
      {message.fecha && (
        <time dateTime={message.fecha} className={`mt-[11px] text-[10px] leading-none text-muted ${bubble.time}`}>
          {formatTime(message.fecha)}
        </time>
      )}
    </li>
  );
}
