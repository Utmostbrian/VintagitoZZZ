import { useEffect, useRef, useState } from 'react';
import { moveItem } from './editorState';

const KEY_OFFSETS = { ArrowLeft: -1, ArrowRight: 1 };

/**
 * Orden manual de una lista del borrador: se arrastra el elemento o se mueve con ← → desde su control, que conserva el
 * foco en el lugar nuevo. `announcement` es el aviso para lectores de pantalla («… movida a la posición n de m.»).
 */
export function useReorder(items, onChange, nameOf) {
  const [announcement, setAnnouncement] = useState('');
  const draggedIndex = useRef(null);
  const controls = useRef(new Map());
  const pendingFocus = useRef(null);

  useEffect(() => {
    if (!pendingFocus.current) return;
    controls.current.get(pendingFocus.current)?.focus();
    pendingFocus.current = null;
  }, [items]);

  const move = (from, to) => {
    const next = moveItem(items, from, to);
    if (next === items) return;
    pendingFocus.current = items[from].key;
    setAnnouncement(`${nameOf(items[from])} movida a la posición ${to + 1} de ${items.length}.`);
    onChange(next);
  };

  const itemProps = (item, index) => ({
    draggable: true,
    onDragStart: (event) => {
      draggedIndex.current = index;
      event.dataTransfer?.setData('text/plain', nameOf(item));
    },
    onDragOver: (event) => event.preventDefault(),
    onDrop: (event) => {
      event.preventDefault();
      if (draggedIndex.current !== null) move(draggedIndex.current, index);
      draggedIndex.current = null;
    },
  });

  const controlProps = (item, index) => ({
    ref: (node) => (node ? controls.current.set(item.key, node) : controls.current.delete(item.key)),
    onKeyDown: (event) => {
      const offset = KEY_OFFSETS[event.key];
      if (!offset) return;
      event.preventDefault();
      move(index, index + offset);
    },
  });

  return { announcement, itemProps, controlProps };
}
