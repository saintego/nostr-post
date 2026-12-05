import type { SecurityLevel } from '../types';

/** `<nostr-chat>`'s attributes as one object (`config`), e.g. from a manifest or a CMS */
export interface ChatConfig {
  transport?: string;
  target?: string;
  members?: string | readonly string[];
  relays?: string | readonly string[];
  plugins?: string | readonly string[];
  mode?: 'read' | 'write' | 'read-write';
  minSecurity?: SecurityLevel;
  allowDowngrade?: boolean;
  heading?: string;
  theme?: string;
}

const text = (value: string | readonly string[]): string =>
  typeof value === 'string' ? value : value.join(',');

/** The element's properties a config sets; lists may be arrays in it */
export const configProperties = (config: ChatConfig): Record<string, unknown> => {
  const { members, relays, plugins, ...rest } = config;
  return {
    ...rest,
    ...(members ? { members: text(members) } : {}),
    ...(relays ? { relays: text(relays) } : {}),
    ...(plugins ? { plugins: text(plugins) } : {}),
  };
};
