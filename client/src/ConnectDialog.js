import React, { useState } from 'react';
import axios from 'axios';
import Dialog from './Dialog';

const MODES = [
  { id: 'demo', label: 'Demo password', placeholder: 'Enter the demo password', missing: 'Enter the demo password.' },
  { id: 'personal', label: 'OpenAI API key', placeholder: 'sk-…', missing: 'Enter an OpenAI API key.' }
];

export const accessHeaders = ({ mode, secret }) =>
  mode === 'personal' ? { 'X-OpenAI-Api-Key': secret } : { 'X-Demo-Password': secret };

function ConnectDialog({ apiUrl, onConnected, onClose }) {
  const [modeId, setModeId] = useState('demo');
  const [secret, setSecret] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const mode = MODES.find((item) => item.id === modeId);

  const connect = async (event) => {
    event.preventDefault();
    const access = { mode: modeId, secret: secret.trim() };
    if (!access.secret) {
      setMessage(mode.missing);
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await axios.post(`${apiUrl}/session/connect`, {}, { headers: accessHeaders(access) });
      onConnected(access);
    } catch (error) {
      setMessage(error.response?.data?.error || 'Flow couldn’t reach the AI service. The server may be offline.');
      setBusy(false);
    }
  };

  return (
    <Dialog title="Connect AI" onClose={onClose}>
      <p>Your flowchart already works without AI. If you connect it, your code is sent to OpenAI, which groups the steps and gives them clearer names.</p>
      <form onSubmit={connect}>
        <div className="segmented" role="group" aria-label="How to connect">
          {MODES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={modeId === item.id}
              onClick={() => {
                setModeId(item.id);
                setSecret('');
                setMessage('');
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
        <input
          className="text-field"
          type="password"
          aria-label={mode.label}
          autoComplete="off"
          placeholder={mode.placeholder}
          value={secret}
          onChange={(event) => {
            setSecret(event.target.value);
            setMessage('');
          }}
        />
        {message && <p className="form-error" role="alert">{message}</p>}
        <button className="button button-primary button-wide" type="submit" disabled={busy}>
          {busy ? 'Connecting…' : 'Connect'}
        </button>
      </form>
    </Dialog>
  );
}

export default ConnectDialog;
