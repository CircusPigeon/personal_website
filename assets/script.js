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

// ---------- Autoplaying figure videos ----------
// The research page runs a looping animation as a figure. Honour the OS
// "reduce motion" setting: pause it and leave the poster frame showing,
// with controls so it can still be watched deliberately.
if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('video.pub-media[autoplay]').forEach(function (v) {
        v.removeAttribute('autoplay');
        v.removeAttribute('loop');
        v.controls = true;
        v.pause();
    });
    // The BREAKOWT clip on the projects page is only decoration: just hold its poster.
    document.querySelectorAll('.feature-media video[autoplay]').forEach(function (v) {
        v.removeAttribute('autoplay');
        v.pause();
    });
}

// Click (or Enter/Space when focused) toggles playback. The element carries
// role="button" + tabindex, so the keyboard path has to be wired by hand --
// a <video> without native controls isn't focusable or activatable on its own.
document.querySelectorAll('video.pub-media').forEach(function (v) {
    function toggle() {
        if (v.paused) { v.play(); } else { v.pause(); }
    }
    v.addEventListener('click', toggle);
    v.addEventListener('keydown', function (e) {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'Spacebar') {
            e.preventDefault();   // stop Space from scrolling the page
            toggle();
        }
    });
    // Keep the accessible name in step with what activating it will do.
    function syncLabel() {
        v.setAttribute('aria-pressed', String(!v.paused));
    }
    v.addEventListener('play', syncLabel);
    v.addEventListener('pause', syncLabel);
    syncLabel();
});

// ---------- Email copy ----------
// The address is put together at click time, so it never appears in the
// served HTML. "Copied" shows only once the copy has really succeeded; if the
// browser refuses, the toast shows the address so it can be copied by hand.
function copyFallback(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'absolute';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    return ok;
}
document.querySelectorAll('.email-copy').forEach(function (btn) {
    btn.addEventListener('click', function () {
        var email = btn.dataset.user + '@' + btn.dataset.domain;
        var done = function () { showToast('Copied to clipboard'); };
        var failed = function () { showToast(copyFallback(email) ? 'Copied to clipboard' : email); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(email).then(done, failed);
        } else {
            failed();
        }
    });
});

// ---------- Project descriptions ----------
// A card shows three lines of its description and a "More" button that opens
// the rest. Both are added here, so without script the whole text shows, and
// a description short enough to fit gets no button.
document.querySelectorAll('.card-desc').forEach(function (p) {
    p.classList.add('is-clamped');
    if (p.scrollHeight <= p.clientHeight + 1) {
        p.classList.remove('is-clamped');
        return;
    }
    var more = document.createElement('button');
    more.type = 'button';
    more.className = 'card-more';
    more.textContent = 'More';
    more.setAttribute('aria-expanded', 'false');
    p.insertAdjacentElement('afterend', more);
    more.addEventListener('click', function () {
        var open = p.classList.toggle('is-clamped') === false;
        more.textContent = open ? 'Less' : 'More';
        more.setAttribute('aria-expanded', String(open));
    });
});
