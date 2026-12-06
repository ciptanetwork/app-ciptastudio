import fs from 'node:fs/promises';
import path from 'node:path';
import { AgencyDatabase } from './types';
import { INITIAL_AGENCY_DB } from './seed-data';

const PRIMARY_DB_PATH = path.join(process.cwd(), 'data', 'agency-db.json');
const FALLBACK_DB_PATH = '/tmp/karsa-agency-db.json';

let memoryCache: AgencyDatabase | null = null;

async function resolveWritablePath(): Promise<string> {
  try {
    const dir = path.dirname(PRIMARY_DB_PATH);
    await fs.mkdir(dir, { recursive: true });
    await fs.access(dir, fs.constants.W_OK);
    return PRIMARY_DB_PATH;
  } catch {
    return FALLBACK_DB_PATH;
  }
}

export async function readAgencyDb(): Promise<AgencyDatabase> {
  for (const candidate of [PRIMARY_DB_PATH, FALLBACK_DB_PATH]) {
    try {
      const raw = await fs.readFile(candidate, 'utf-8');
      const parsed = JSON.parse(raw) as AgencyDatabase;
      if (
        !parsed.settings?.agencyName ||
        parsed.settings.agencyName === 'Karsa Studio' ||
        parsed.settings.agencyName === 'CiptaSocial'
      ) {
        parsed.settings = {
          ...parsed.settings,
          agencyName: 'CiptaPostStudio',
        };
      }
      memoryCache = parsed;
      return parsed;
    } catch {
      // Try next path
    }
  }

  if (memoryCache) {
    return memoryCache;
  }

  const targetPath = await resolveWritablePath();
  const initialCopy = structuredClone(INITIAL_AGENCY_DB);
  try {
    await fs.writeFile(targetPath, JSON.stringify(initialCopy, null, 2), 'utf-8');
  } catch {
    // Keep in memory if filesystem cannot persist
  }
  memoryCache = initialCopy;
  return initialCopy;
}

export async function writeAgencyDb(nextDb: AgencyDatabase): Promise<AgencyDatabase> {
  memoryCache = nextDb;
  const targetPath = await resolveWritablePath();
  try {
    await fs.writeFile(targetPath, JSON.stringify(nextDb, null, 2), 'utf-8');
  } catch {
    // Keep memory cache active
  }
  return nextDb;
}
