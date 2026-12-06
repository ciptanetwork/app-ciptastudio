import { AgencyDatabase } from './types';

export const INITIAL_AGENCY_DB: AgencyDatabase = {
  clients: [],
  folders: [],
  assets: [],
  posts: [],
  settings: {
    agencyName: 'CiptaPostStudio',
    defaultImageLanguage: 'Bahasa Indonesia',
    defaultFormat: 'feed_portrait_4_5',
    spreadsheetId: '',
    spreadsheetTitle: '',
    sheetTabName: '',
    lastSyncedAt: null,
  },
};
