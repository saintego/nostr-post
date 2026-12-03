export interface AccountSwitcherMessages {
  accounts: string;
  active: string;
  add: string;
  remove: (name: string) => string;
  unread: (count: number) => string;
}

export const DEFAULT_ACCOUNT_SWITCHER_MESSAGES: AccountSwitcherMessages = {
  accounts: 'Accounts',
  active: 'Active',
  add: 'Add account',
  remove: (name) => `Remove ${name}`,
  unread: (count) => `${count} unread`,
};
