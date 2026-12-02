import { readFile } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';
const template = process.argv.find(x => x.startsWith('--template='))?.slice(11);
if (!template?.includes('{lang}')) throw Error('Use --template=path_{lang}.json');
const apply = process.argv.includes('--apply');
const rows = [];
for (const language of ['ko','en','fr']) {
  const data = JSON.parse(await readFile(template.replace('{lang}',language),'utf8'));
  if (!Array.isArray(data) || !data.length) throw Error(`Expected nonempty array: ${language}`);
  const seen = new Set();
  for (const item of data) {
    const date = item.publish_date;
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date || seen.has(date)) throw Error(`Invalid/duplicate date: ${date}`);
    seen.add(date);
    const row = {language,status:'draft'};
    for (const field of ['title','commentary','question_god','question_apply','prayer']) {
      if (typeof item[field] !== 'string' || !item[field].trim()) throw Error(`Missing ${field}: ${date} ${language}`);
      row[field]=item[field];
    }
    for (const field of ['praise_song','theologian_quote']) { if (item[field]!=null && typeof item[field]!=='string') throw Error(`Invalid ${field}`); row[field]=item[field]??null; }
    rows.push({date,row});
  }
}
console.log(`Validated ${rows.length} translations. ${apply?'Writing drafts':'Dry run; no writes'}`);
if (apply) {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw Error('Missing server-only credentials');
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const payload=[];
  for (const {date,row} of rows) {
    const {data,error}=await db.from('meditations').select('id').eq('publish_date',date).single();
    if(error || !data) throw Error(`Missing base meditation: ${date}`);
    payload.push({...row,meditation_id:data.id});
  }
  // Insert only: never overwrite existing published translations.
  const {error}=await db.from('meditation_translations').insert(payload);
  if(error) throw Error(error.message);
  console.log('Drafts inserted. Review and publish separately.');
}
