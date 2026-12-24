import React, { useState } from 'react';

type Props = { subject: string; readMessage: () => string };

// Copy only on request. The visitor chooses what to paste into their own mail app.
// Keep personal fields and the conversation out of URLs, page markup and logs.
export default function EmailFallback({ subject, readMessage }: Props) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(readMessage().trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    } catch {
      setManual(true);
    }
  }
  return (
    <div className="ab-mail-fallback">
      <p role="alert">We couldn’t confirm delivery. Your draft is still here. You can copy it and email Bert directly.</p>
      <button type="button" onClick={copy}>{copied ? 'Copied' : 'Copy message'}</button>
      <a href={'mailto:bert@autobebesys.com?subject=' + encodeURIComponent(subject)}>Email Bert</a>
      {manual && <small>Select the message above and copy it to your email app.</small>}
    </div>
  );
}
