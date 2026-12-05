/** Sets an element's properties and listens to its events */

import { type RefObject, useEffect, useRef } from 'react';

type Listeners = Record<string, ((detail: never) => void) | undefined>;

export function useElement<T extends HTMLElement>(
  properties: Partial<T>,
  listeners: Listeners = {}
): RefObject<T | null> {
  const ref = useRef<T>(null);
  const latest = useRef(listeners);
  latest.current = listeners;
  const names = Object.keys(listeners).join(',');
  // Lit compares each value itself, so setting them after every render costs nothing
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    for (const [name, value] of Object.entries(properties)) {
      if (value !== undefined) Object.assign(element, { [name]: value });
    }
  });
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const listen = (e: Event) => latest.current[e.type]?.((e as CustomEvent).detail as never);
    const events = names.split(',').filter(Boolean);
    for (const name of events) element.addEventListener(name, listen);
    return () => {
      for (const name of events) element.removeEventListener(name, listen);
    };
  }, [names]);
  return ref;
}
