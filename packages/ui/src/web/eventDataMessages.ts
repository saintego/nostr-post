/** User-facing text of <str-event-data>, with English defaults; apps override it (`messages`) */
export interface EventDataMessages {
  tags: string;
  json: string;
  copyJson: string;
  signature: string;
}

export const DEFAULT_EVENT_DATA_MESSAGES: EventDataMessages = {
  tags: 'Tags',
  json: 'JSON',
  copyJson: 'Copy event JSON',
  signature: 'Signature',
};
