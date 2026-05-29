// Shared client-side behavior for the personal site.

// ---------- Toast notification ----------
// One element, lazily created on first use and re-used for every event.
// Announced to screen readers via role="status" + aria-live="polite".
var _toastEl = null;
var _toastTimer = null;
function showToast(message) {
    if (!_toastEl) {
        _toastEl = document.createElement('div');
        _toastEl.className = 'toast';
        _toastEl.setAttribute('role', 'status');
        _toastEl.setAttribute('aria-live', 'polite');
        document.body.appendChild(_toastEl);
    }
    _toastEl.textContent = message;
    // Force a reflow so a rapid second call re-triggers the transition.
    void _toastEl.offsetWidth;
    _toastEl.classList.add('toast--visible');

    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(function () {
        _toastEl.classList.remove('toast--visible');
    }, 2200);
}

// ---------- Email click-to-copy ----------
// Reassemble the email at click time so the raw "@" never appears in the
// served HTML. Bots scraping for emails come up empty; humans get a one-
// click copy with a toast confirmation.
document.querySelectorAll('.email-copy').forEach(function (btn) {
    btn.addEventListener('click', function () {
        var email = btn.dataset.user + '@' + btn.dataset.domain;

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(email);
        } else {
            // Fallback for very old browsers: temp textarea + execCommand
            var ta = document.createElement('textarea');
            ta.value = email;
            ta.setAttribute('readonly', '');
            ta.style.position = 'absolute';
            ta.style.left = '-9999px';
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); } catch (e) {}
            document.body.removeChild(ta);
        }

        showToast('Copied to clipboard');
    });
});

