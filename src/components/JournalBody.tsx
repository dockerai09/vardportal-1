import type { JournalSection } from '../types';

/* The note as the journal prints it: uppercase sökord headings, sub-headings
 * indented beneath, and empty sökord omitted entirely. Shared by the staff
 * preview and the patient's own view so the two can never drift apart. */

export function hasContent(section: JournalSection): boolean {
  return Boolean(
    section.text.trim() || (section.subsections ?? []).some((s) => s.text.trim()),
  );
}

export function JournalBody({ sections }: { sections: JournalSection[] }) {
  const filled = sections.filter(hasContent);

  if (filled.length === 0) {
    return <p className="jbody__empty">Anteckningen saknar innehåll.</p>;
  }

  return (
    <>
      {filled.map((s) => (
        <section key={s.sokord} className="jbody__section">
          <h4>{s.sokord.toUpperCase()}</h4>
          {s.text.trim() && <p>{s.text}</p>}
          {(s.subsections ?? [])
            .filter((sub) => sub.text.trim())
            .map((sub) => (
              <div key={sub.name} className="jbody__sub">
                <h5>{sub.name}</h5>
                <p>{sub.text}</p>
              </div>
            ))}
        </section>
      ))}
    </>
  );
}

/** Plain-text rendering, for the download the journal offers on every note. */
export function noteToText(
  sections: JournalSection[],
  header: { title: string; at: string; author: string; unit: string },
): string {
  const lines = [
    header.title,
    header.at,
    '',
    'Registrerad av',
    header.author,
    header.unit,
    '',
  ];
  for (const s of sections.filter(hasContent)) {
    lines.push(s.sokord.toUpperCase());
    if (s.text.trim()) lines.push(s.text, '');
    for (const sub of (s.subsections ?? []).filter((x) => x.text.trim())) {
      lines.push(`  ${sub.name}`, `  ${sub.text}`, '');
    }
    lines.push('');
  }
  return lines.join('\n');
}
