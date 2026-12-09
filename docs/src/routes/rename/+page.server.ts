// The rename guide's tables come from the public rows of the rename map
// (sources/rename/, written by scripts/sync-rename-map.mjs), which the rename
// script leaves as they are.
import tables from '../../../sources/rename/tables.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ tables });
