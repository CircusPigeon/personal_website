// The sign moos, the trailer plays with sound, collage clips loop while they're on screen, and a click on any
// tile shows it big.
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

    var hero = document.querySelector("video.hero-bg");
    if (hero) {
        // (a phone may never start it: breakowt.css keeps it out of sight until it's moving)
        hero.addEventListener("timeupdate", function () { if (!hero.paused && hero.currentTime) hero.classList.add("moving"); });
        hero.addEventListener("pause", function () { hero.classList.remove("moving"); });
        if (still) { hero.removeAttribute("autoplay"); hero.pause(); }
    }

    var frame = document.querySelector(".frame");
    var trailer = document.getElementById("trailer-video");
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

    // lightbox: the same picture or clip, big
    var box = document.querySelector(".lightbox");
    var stage = box && box.querySelector(".stage");
    function close() {
        if (!box) return;
        box.hidden = true;
        stage.innerHTML = "";
    }
    document.querySelectorAll(".tile").forEach(function (tile) {
        tile.addEventListener("click", function () {
            if (!box) return;
            var media = tile.querySelector("img, video");
            var big;
            if (media.tagName === "IMG") {
                big = document.createElement("img");
                big.src = media.currentSrc || media.src;
                big.alt = media.alt;
            } else {
                big = document.createElement("video");
                big.src = media.querySelector("source").src;
                big.poster = media.poster;
                big.muted = true;
                big.loop = true;
                big.playsInline = true;
                big.autoplay = true;
                big.setAttribute("aria-label", media.getAttribute("aria-label") || "");
            }
            stage.innerHTML = "";
            stage.appendChild(big);
            box.hidden = false;
            if (big.play) big.play().catch(function () {});     // (asked for by a tap, a phone allows it)
        });
    });
    if (box) {
        box.addEventListener("click", close);
        document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    }

    // only the four most visible clips play at once, so a phone isn't decoding the whole collage
    var clips = Array.prototype.slice.call(document.querySelectorAll(".tile video"));
    clips.forEach(function (v) {
        v.parentNode.style.backgroundImage = "url('" + v.poster + "')";
        v.classList.add("waiting");
        v.addEventListener("timeupdate", function there() {
            if (!v.currentTime) return;
            v.classList.remove("waiting");
            v.removeEventListener("timeupdate", there);
        });
    });
    if (still || !("IntersectionObserver" in window)) return;
    var seen = new Map();
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { seen.set(e.target, e.isIntersecting ? e.intersectionRatio : 0); });
        var order = clips.filter(function (v) { return (seen.get(v) || 0) >= 0.3; })
            .sort(function (a, b) { return seen.get(b) - seen.get(a); });
        clips.forEach(function (v) {
            if (order.indexOf(v) > -1 && order.indexOf(v) < 4) v.play().catch(function () {});
            else v.pause();
        });
    }, { threshold: [0, 0.3, 0.6, 0.9] });
    clips.forEach(function (v) { io.observe(v); });
})();
