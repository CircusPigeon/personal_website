// The sign moos, the trailer plays with sound, clips loop while they're on screen,
// and the cow circles Sunday on Chuck's planner when you scroll to it.
(function () {
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var sign = document.querySelector(".sign");
    var moos = ["/projects/breakowt/moo-1.mp3", "/projects/breakowt/moo-2.mp3", "/projects/breakowt/moo-3.mp3"];
    var last = -1;
    if (sign) {
        sign.addEventListener("click", function () {
            var i;
            do { i = Math.floor(Math.random() * moos.length); } while (i === last && moos.length > 1);
            last = i;
            try { new Audio(moos[i]).play().catch(function () {}); } catch (e) {}
            sign.classList.remove("wobble");
            void sign.offsetWidth;
            sign.classList.add("wobble");
        });
    }

    var frame = document.querySelector(".frame");
    var trailer = document.getElementById("trailer");
    var play = document.querySelector(".play");
    if (frame && trailer && play) {
        // the big button stands in for the controls until the trailer starts (without JS they stay)
        trailer.controls = false;
        play.addEventListener("click", function () {
            trailer.muted = false;
            trailer.play().catch(function () {});
        });
        trailer.addEventListener("play", function () {
            frame.classList.add("playing");
            trailer.controls = true;
        });
    }

    var clips = Array.prototype.slice.call(document.querySelectorAll(".clip video"));
    var planner = document.querySelector(".planner");
    if (!("IntersectionObserver" in window)) {
        if (planner) planner.classList.add("seen");
        clips.forEach(function (v) { v.controls = true; });
        return;
    }
    if (planner) {
        var po = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) { planner.classList.add("seen"); po.disconnect(); }
            });
        }, { threshold: 0.6 });
        po.observe(planner);
    }
    if (still) {
        // no autoplay: a click plays and pauses
        clips.forEach(function (v) {
            v.addEventListener("click", function () { if (v.paused) v.play().catch(function () {}); else v.pause(); });
        });
        return;
    }
    var co = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            var v = e.target;
            if (e.isIntersecting) v.play().catch(function () {});
            else v.pause();
        });
    }, { threshold: 0.35 });
    clips.forEach(function (v) { co.observe(v); });
})();
