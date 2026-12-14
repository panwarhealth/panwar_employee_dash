import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ts, type Client } from '@/api/timesheets';
import { errorText } from '@/hooks/useTimesheets';
import { TsModal } from './TsModal';

export function ClientModal({
  client,
  onClose,
  onSaved,
}: {
  client: Client | null;
  onClose: () => void;
  onSaved?: (client: Client) => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(client?.name ?? '');
  const [prefix, setPrefix] = useState(client?.codePrefix ?? '');
  const [ownCodes, setOwnCodes] = useState(client?.suppliesOwnCodes ?? false);
  const [color, setColor] = useState(client?.color ?? '');
  const [logoUrl, setLogoUrl] = useState(client?.logoUrl ?? '');

  const save = useMutation({
    mutationFn: () => {
      const body = {
        name,
        codePrefix: ownCodes ? null : prefix,
        suppliesOwnCodes: ownCodes,
        color: color || null,
        logoUrl: logoUrl.trim() || null,
      };
      return client ? ts.updateClient(client.id, body) : ts.createClient(body);
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['ts', 'clients'] });
      onSaved?.(saved);
      onClose();
    },
  });

  return (
    <TsModal onClose={onClose}>
      <div className="tool">Client</div>
      <div className="field" style={{ marginTop: 8 }}>
        <label>Client name</label>
        <input className="inp" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      {!ownCodes && (
        <div className="field">
          <label>Job code prefix</label>
          <input
            className="inp"
            style={{ width: 120 }}
            value={prefix}
            onChange={(e) => setPrefix(e.target.value.toUpperCase())}
          />
        </div>
      )}
      <label className="ck2">
        <input type="checkbox" checked={ownCodes} onChange={(e) => setOwnCodes(e.target.checked)} />{' '}
        Client gives us their own job codes
      </label>
      <div className="field" style={{ marginTop: 12 }}>
        <label>Job board colour</label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input
            type="color"
            aria-label="Job board colour"
            value={color || '#5f636a'}
            onChange={(e) => setColor(e.target.value)}
            style={{ width: 44, height: 32, padding: 0, border: 0, background: 'none' }}
          />
          <span style={{ fontSize: 13, color: '#6a6b6d' }}>{color || 'No colour set'}</span>
          {color && (
            <button type="button" className="link" onClick={() => setColor('')}>
              Clear
            </button>
          )}
        </div>
      </div>
      <div className="field">
        <label>Logo link</label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input
            className="inp"
            placeholder="https://"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            style={{ flex: 1 }}
          />
          {logoUrl.startsWith('https://') && (
            <img
              src={logoUrl}
              alt=""
              style={{ width: 32, height: 32, objectFit: 'contain', borderRadius: 6 }}
            />
          )}
        </div>
      </div>
      {save.error && <p className="err">{errorText(save.error)}</p>}
      <div className="mfoot">
        <button
          type="button"
          className="primary"
          disabled={save.isPending}
          onClick={() => save.mutate()}
        >
          Save client
        </button>
        <button type="button" className="link" onClick={onClose}>
          Cancel
        </button>
      </div>
    </TsModal>
  );
}
