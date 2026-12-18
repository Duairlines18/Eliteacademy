// Offline, non-mutating draft preview. No credentials or database access.
import {readFileSync} from 'node:fs';
import {previewInstitutionalDraft} from '../supabase/functions/_shared/institutional-config.mjs';
try {
  if(process.argv.length!==3) throw new Error('Usage: node scripts/preview-institutional-onboarding.mjs /path/to/private-draft.json');
  const raw=readFileSync(process.argv[2],'utf8');
  const input=JSON.parse(raw);
  console.log(JSON.stringify(previewInstitutionalDraft(input),null,2));
} catch(error) {
  // Do not echo input, paths, credentials, or underlying JSON parse contents.
  console.error(error instanceof TypeError && error.message.startsWith('Invalid institutional configuration:')
    ? error.message : 'Unable to preview draft. Supply one readable, valid JSON file.');
  process.exitCode=1;
}
