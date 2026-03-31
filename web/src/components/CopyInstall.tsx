import { useState, useCallback } from 'preact/hooks';

const INSTALL_CMD = 'npm install prayer-times-js';

export function CopyInstall() {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(INSTALL_CMD).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, []);

  return (
    <div class="copy-install">
      <code class="install-cmd">{INSTALL_CMD}</code>
      <button type="button" class="copy-btn" onClick={handleCopy}>
        {copied ? 'Copied!' : 'Copy'}
      </button>
    </div>
  );
}
