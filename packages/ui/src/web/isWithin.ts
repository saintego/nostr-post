/** Whether the element, or anything around it (through shadow roots), has the attribute */
export function isWithin(element: Element, attribute: string): boolean {
  for (let at: Element | null = element; at; ) {
    if (at.hasAttribute(attribute)) return true;
    const root = at.getRootNode();
    at = at.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
  }
  return false;
}
