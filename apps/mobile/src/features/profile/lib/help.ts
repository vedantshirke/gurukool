/** G32's questions, in order; the words live in the locale files under help.q.* and help.a.*. */
export const HELP_TOPICS = ['pay', 'confirm', 'fee', 'cash', 'claim', 'whatsapp', 'data'] as const;
export type HelpTopic = (typeof HELP_TOPICS)[number];
