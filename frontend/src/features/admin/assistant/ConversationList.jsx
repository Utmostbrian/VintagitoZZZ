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

// Separaciones de cada grupo (título → lista y entre conversaciones) medidas en el wireframe P-12.
const GROUPS = [
  { title: 'Hoy', spacing: 'mt-[10px] space-y-2', today: true },
  { title: 'Anteriores', spacing: 'mt-3 space-y-1.5', today: false },
];

function ConversationGroup({ group, items, activeId, onSelect }) {
  if (!items.length) return null;
  const headingId = `conversaciones-${group.title.toLowerCase()}`;
  return (
    <div>
      <h3 id={headingId} className="text-[10px] leading-none tracking-[0.02em] text-muted uppercase">
        {group.title}
      </h3>
      <ul aria-labelledby={headingId} className={`-mx-2 lg:mr-0 ${group.spacing}`}>
        {items.map((conversation) => {
          const active = conversation.id === activeId;
          return (
            <li key={conversation.id}>
              <button
                type="button"
                aria-current={active ? 'true' : undefined}
                onClick={() => onSelect(conversation.id)}
                className={`flex h-[76px] w-full items-start gap-[13px] rounded-[7px] px-[13px] pt-[17px] text-left ${active ? 'bg-ink text-paper' : 'hover:bg-canvas'}`}
              >
                <Icon name="message" className={`size-4 shrink-0 ${active ? '' : 'text-muted'}`} />
                <span className="min-w-0">
                  <span className="block truncate text-xs leading-none font-semibold">{conversation.titulo}</span>
                  <span className={`mt-2 block text-[10px] leading-none ${active ? 'text-paper' : 'text-muted'}`}>{subtitle(conversation)}</span>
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

  return (
    <nav aria-label="Conversaciones" className="border-b border-field p-5 md:border-r md:border-b-0 lg:overflow-y-auto lg:pr-[18px]">
      <h2 className="pt-1 text-base leading-none font-semibold">Conversaciones</h2>
      <label className="mt-[22px] flex h-11 items-center gap-2.5 rounded-md bg-canvas pl-3 focus-within:outline-3 focus-within:outline-ink lg:h-[42px]">
        <Icon name="search" className="size-[18px] shrink-0 text-muted" />
        <span className="sr-only">Buscar conversación</span>
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar conversación…"
          className="min-w-0 flex-1 bg-transparent text-xs placeholder:text-strong focus:outline-none"
        />
      </label>
      <button
        type="button"
        onClick={onNew}
        className="mt-[18px] flex h-11 w-full items-center rounded-md border border-ink pl-[13px] text-left text-xs font-medium hover:bg-canvas lg:h-10"
      >
        + Nueva conversación
      </button>
      {!conversations.length && <p className="mt-6 text-sm text-strong">Todavía no tienes conversaciones.</p>}
      {conversations.length > 0 && !visible.length && <p className="mt-6 text-sm text-strong">Ninguna conversación coincide con «{search.trim()}».</p>}
      <div className="mt-[25px] space-y-11">
        {GROUPS.map((group) => (
          <ConversationGroup
            key={group.title}
            group={group}
            items={visible.filter((conversation) => isToday(conversation.actualizada) === group.today)}
            activeId={activeId}
            onSelect={onSelect}
          />
        ))}
      </div>
    </nav>
  );
}
