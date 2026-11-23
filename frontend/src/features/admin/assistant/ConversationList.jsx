import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { normalizeText } from '@/lib/text';
import { formatDay, formatTime, isToday, sectionForQuery } from './chatFormat';

const matches = (conversation, query) =>
  [conversation.titulo, ...conversation.mensajes.map((message) => message.texto ?? '')].some((text) => normalizeText(text).includes(query));

function lastSectionLabel(conversation) {
  const answered = conversation.mensajes.findLast((message) => message.respuesta?.consulta);
  return answered ? sectionForQuery(answered.respuesta.consulta)?.label : null;
}

function subtitle(conversation) {
  const when = isToday(conversation.actualizada)
    ? formatTime(conversation.actualizada)
    : `${formatDay(conversation.actualizada)} · ${formatTime(conversation.actualizada)}`;
  const section = lastSectionLabel(conversation);
  return section ? `${when} · ${section}` : when;
}

function ConversationGroup({ title, items, activeId, onSelect }) {
  if (!items.length) return null;
  const headingId = `conversaciones-${title.toLowerCase()}`;
  return (
    <div className="mt-6">
      <h3 id={headingId} className="px-1 text-xs font-semibold text-muted uppercase">
        {title}
      </h3>
      <ul aria-labelledby={headingId} className="mt-2 space-y-1">
        {items.map((conversation) => {
          const active = conversation.id === activeId;
          return (
            <li key={conversation.id}>
              <button
                type="button"
                aria-current={active ? 'true' : undefined}
                onClick={() => onSelect(conversation.id)}
                className={`flex min-h-11 w-full items-start gap-3 rounded-panel px-3 py-4 text-left ${active ? 'bg-ink text-paper' : 'hover:bg-canvas'}`}
              >
                <Icon name="message" className={`mt-0.5 size-5 ${active ? '' : 'text-muted'}`} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{conversation.titulo}</span>
                  <span className={`mt-1 block text-xs ${active ? 'text-paper' : 'text-muted'}`}>{subtitle(conversation)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Columna «Conversaciones» del wireframe P-12: buscador, nueva conversación y grupos Hoy / Anteriores. */
export function ConversationList({ conversations, activeId, onSelect, onNew }) {
  const [search, setSearch] = useState('');
  const query = normalizeText(search.trim());
  const visible = query ? conversations.filter((conversation) => matches(conversation, query)) : conversations;
  const today = visible.filter((conversation) => isToday(conversation.actualizada));
  const previous = visible.filter((conversation) => !isToday(conversation.actualizada));

  return (
    <nav aria-label="Conversaciones" className="border-b border-field p-5 md:border-r md:border-b-0">
      <h2 className="font-heading text-lg">Conversaciones</h2>
      <label className="mt-4 flex min-h-11 items-center gap-3 rounded-panel border border-line bg-paper px-3 focus-within:border-ink">
        <Icon name="search" className="size-5 text-muted" />
        <span className="sr-only">Buscar conversación</span>
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar conversación…"
          className="min-w-0 flex-1 bg-transparent py-2 text-sm placeholder:text-muted focus:outline-none"
        />
      </label>
      <button
        type="button"
        onClick={onNew}
        className="mt-4 flex min-h-11 w-full items-center rounded-panel border border-ink px-3 text-left text-sm hover:bg-canvas"
      >
        + Nueva conversación
      </button>
      <div className="max-h-72 overflow-y-auto md:max-h-none">
        {!conversations.length && <p className="mt-6 text-sm text-muted">Todavía no tienes conversaciones.</p>}
        {conversations.length > 0 && !visible.length && <p className="mt-6 text-sm text-muted">Ninguna conversación coincide con «{search.trim()}».</p>}
        <ConversationGroup title="Hoy" items={today} activeId={activeId} onSelect={onSelect} />
        <ConversationGroup title="Anteriores" items={previous} activeId={activeId} onSelect={onSelect} />
      </div>
    </nav>
  );
}
