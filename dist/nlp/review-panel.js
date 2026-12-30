import {spanDrafts} from './workspace.js';

function element(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

// Keep document content out of HTML parsing. One decision applies to the
// complete line. A rejected or pending interpretation never becomes a fact.
export function showSpans(root, doc) {
  const drafts = spanDrafts(doc);
  root.replaceChildren();
  root.open = false;
  root.append(element('summary','Evidence spans · '+drafts.length+' of '+doc.text.split('\n').filter(t=>t.trim()).length+' lines'));
  root.append(element('p','Research annotations only. Check every field against the original. Unlisted fields are missing. Unrecognized lines stay unresolved. Decisions are saved separately and never change the timeline.'));
  const decisions = drafts.map(row => {
    const section = document.createElement('section');
    section.append(element('strong','Line '+row.source.line),element('blockquote',row.text));
    for (const mention of row.mentions) {
      const f = mention.fields;
      section.append(element('strong', f.name.value+' · '+mention.assertion.value+' (inferred)'));
      const list = document.createElement('ul');
      for (const [field, span] of Object.entries(f)) {
        const raw = row.text.slice(span.start,span.end);
        const value = raw === span.value ? raw : raw+' → '+span.value;
        list.append(element('li',field+' · '+value+' ['+span.start+', '+span.end+')'+
          (field==='quantity'?' · strength or dose unclear':'')));
      }
      section.append(list);
    }
    const label = element('label','Annotation review for line '+row.source.line);
    const select = document.createElement('select');
    select.add(new Option('Pending','pending'));
    select.add(new Option('I verified all spans against the original','confirmed'));
    select.add(new Option('Reject interpretation','rejected'));
    select.value = row.confirmation;
    label.append(select);
    section.append(label);
    root.append(section);
    return select;
  });
  return () => drafts.map((row,i) => ({...row,confirmation:decisions[i].value || 'pending'}));
}
