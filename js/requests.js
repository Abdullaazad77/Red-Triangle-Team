// Same Apps Script endpoints and payloads. Never retry a POST with unknown outcome.
const requestTools = (() => {
    const ordersUrl = "https://script.google.com/macros/s/AKfycbxY0JJ4KT1RpYPEjwaLeuU3FLJM9-aBUzdlIg8MGLCUwuAyBRiKjkgGEMq8NeUQ7Uf1/exec";
    async function send(url, data, timeout = 45000, onRejected, confirm) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeout);
        try {
            const response = await fetch(url, {
                method: 'POST',
                credentials: 'omit',
                referrerPolicy: 'no-referrer',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify(data),
                signal: controller.signal
            });
            if (!response.ok) return false;
            const body = await response.text();
            if (confirm) {
                const result = JSON.parse(body);
                if (result?.success === false) onRejected?.(result.reason);
                return confirm(result);
            }
            if (/^(success|ok)$/i.test(body.trim())) return true;
            const result = JSON.parse(body);
            if (typeof result === 'string') return /^(success|ok)$/i.test(result.trim());
            const flags = [result?.success, result?.ok, result?.status, result?.result]
                .filter(value => value != null).map(value => String(value).trim().toLowerCase());
            if (result?.error || flags.some(value => ['false', 'error', 'failed', 'failure', 'rejected', '0'].includes(value))) {
                if (typeof result.reason === 'string') onRejected?.(result.reason);
                return false;
            }
            return result === true || flags.some(value => ['true', 'success', 'ok'].includes(value));
        } catch {
            return false;
        } finally {
            clearTimeout(timer);
        }
    }

    // Defense in depth for fields likely to be written to Sheets.
    function sheetText(value) {
        const text = value.trim();
        return text.startsWith('=') ? "'" + text : text;
    }
    return { send, sheetText, ordersUrl };
})();
