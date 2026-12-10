const KINDS: Record<string, { label: string; colour: string }> = {
  pdf: { label: 'PDF', colour: '#c9302c' },
  doc: { label: 'DOC', colour: '#2b579a' },
  docx: { label: 'DOC', colour: '#2b579a' },
  xls: { label: 'XLS', colour: '#1f7a4d' },
  xlsx: { label: 'XLS', colour: '#1f7a4d' },
  ppt: { label: 'PPT', colour: '#c2410c' },
  pptx: { label: 'PPT', colour: '#c2410c' },
};

export function FileBadge({ name }: { name: string }) {
  const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
  const kind = KINDS[ext] ?? { label: ext.slice(0, 3).toUpperCase() || 'FILE', colour: '#6a6b6d' };
  return (
    <span
      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] text-[8px] font-semibold text-white"
      style={{ background: kind.colour }}
    >
      {kind.label}
    </span>
  );
}
