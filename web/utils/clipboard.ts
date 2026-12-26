/**
 * Copy text to clipboard with fallback support
 * Supports both modern Clipboard API and legacy execCommand
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    // Try modern Clipboard API first (preferred)
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }

    // Fallback for older browsers or non-secure contexts
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    textArea.style.opacity = '0';

    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    const success = document.execCommand('copy');
    document.body.removeChild(textArea);

    return success;
  } catch (error) {
    console.warn('Failed to copy to clipboard:', error);
    return false;
  }
}

/**
 * Copies text that may still be loading, and throws when that fails. Safari
 * only allows this when the promise is handed over during the click.
 */
export async function copyLater(text: string | Promise<string>) {
  const value = Promise.resolve(text);
  if (window.isSecureContext && typeof ClipboardItem !== 'undefined') {
    const blob = value.then((t) => new Blob([t], { type: 'text/plain' }));
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ 'text/plain': blob }),
      ]);
      return;
    } catch {
      // The text may have failed to load: awaiting it below says why.
    }
  }
  if (!(await copyToClipboard(await value))) {
    throw new Error('The browser did not allow copying');
  }
}
