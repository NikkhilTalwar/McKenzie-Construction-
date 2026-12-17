

gsap.registerPlugin(SplitText, ScrollTrigger, ScrollSmoother, ScrollToPlugin, DrawSVGPlugin, Flip, CustomEase); 




// let split1 = SplitText.create(".title1",{
//     type: "words, chars",
// });

// gsap.from(split1.chars, {
//     y: -30,
//     opacity: 0,
//     stagger: 0.04,
//     duration: 1.5,
//     // ease: "elastic.out(1,0.9)"
//     ease: "back.out(1.7)",
// });

// let split2 = SplitText.create(".title2",{
//     type: "lines, chars",
// });

// gsap.from(split2.chars, {
//     y: -30,
//     opacity: 0,
//     stagger: 0.04,
//     duration:1.5,
//     ease: "elastic.out(1,0.9)"
// });





// const tl = gsap.timeline({
//   scrollTrigger: {
//     trigger: ".process",
//     start: "12% 27%",
   
//     pin: true,
//     scrub: true,
//     markers: true,
//   }
// });





// preloader: the opening heading waits for it (setupSplits below); it finishes further down
let preloaderDone = false;

const quotes = document.querySelectorAll(".about-text");

function setupSplits() {
  quotes.forEach((quote) => {
    // Reset if needed
    if (quote.anim) {
      quote.anim.progress(1).kill();
      quote.split.revert();
    }

    quote.split = SplitText.create(quote, {
      type: "words",
      linesClass: "split-line"
    });

    // Set up the anim. While the preloader is up, it waits (paused, words hidden) and the
    // preloader plays it; after that it's tied to the scroll position as before.
    quote.anim = gsap.from(quote.split.words, {
      paused: !preloaderDone,
      scrollTrigger: !preloaderDone ? undefined : {
        trigger: quote,
        toggleActions: "restart pause resume reverse",
        start: "20% 80%",
        // markers: { startColor: "#dfdcff", endColor: "transparent" }
      },
      duration: 0.6,
      ease: "power1.inOut",
      opacity: 0,
      stagger: { from: "center", each:
        0.04}
      })

    // For debugging purposes
    // quote.anim.scrollTrigger.addEventListener("refreshInit", () => {
    //   console.log("refreshing", quote);
    // } );             
  });
}

ScrollTrigger.addEventListener("refresh", setupSplits);
setupSplits();

let smoother = ScrollSmoother.create({
    wrapper: '#smooth-wrapper',
    content: '#smooth-content',
    smooth: 1,
    effects: true
});

smoother.effects(".img-container",{speed: "auto"});

// custom scroller (the browser's own scrollbar is hidden in style.css): a short gradient pill on
// the right that follows the smoothed scroll, so it glides with the page. Drag it to scroll.
{
  const thumb = document.createElement("div");
  thumb.className = "scroll-thumb";
  thumb.setAttribute("aria-hidden", "true");
  document.body.appendChild(thumb);
  const content = document.querySelector("#smooth-content");
  const edge = () => parseFloat(getComputedStyle(thumb).top); // gap kept at the top and bottom
  const travel = () => window.innerHeight - 2 * edge() - thumb.offsetHeight;
  let lastY = null;

  gsap.ticker.add(() => {
    const max = ScrollTrigger.maxScroll(window);
    const progress = max > 0 ? gsap.utils.clamp(0, 1, -gsap.getProperty(content, "y") / max) : 0;
    const y = Math.round(progress * travel() * 10) / 10;
    if (y !== lastY) { thumb.style.transform = `translate3d(0, ${y}px, 0)`; lastY = y; }
  });

  let dragStartY = 0, dragStartScroll = 0;
  thumb.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    dragStartY = e.clientY;
    dragStartScroll = smoother.scrollTop();
    thumb.setPointerCapture(e.pointerId);
    thumb.classList.add("is-dragging");
  });
  thumb.addEventListener("pointermove", (e) => {
    if (!thumb.hasPointerCapture(e.pointerId)) return;
    const perPx = ScrollTrigger.maxScroll(window) / Math.max(travel(), 1);
    smoother.scrollTop(dragStartScroll + (e.clientY - dragStartY) * perPx);
  });
  const endDrag = (e) => {
    if (thumb.hasPointerCapture(e.pointerId)) thumb.releasePointerCapture(e.pointerId);
    thumb.classList.remove("is-dragging");
  };
  thumb.addEventListener("pointerup", endDrag);
  thumb.addEventListener("pointercancel", endDrag);
}

// preloader: counts up as the page's images load. At 100% the number and bar fade, the opening
// heading animates in on the preloader's colour, then that colour fades to show the photos.
{
  const preloader = document.querySelector(".preloader");
  const count = preloader.querySelector(".preloader-count");
  const fill = preloader.querySelector(".preloader-bar-fill");
  const heroCover = document.querySelector(".hero-cover");

  // always open at the top, where the heading is
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);
  smoother.scrollTop(0);
  smoother.paused(true);

  const shown = { value: 0 };
  let pageLoaded = document.readyState === "complete";
  let finished = false;

  const render = () => {
    count.textContent = `${Math.round(shown.value)}%`;
    fill.style.transform = `scaleX(${shown.value / 100})`;
  };

  const finish = () => {
    if (finished) return;
    finished = true;
    preloaderDone = true;
    // the services hover photos (19, about 1.6MB) and the portfolio photos only appear further
    // down the page, so index.html gives them data-src instead of src and the loading screen
    // doesn't wait for them; they start downloading now
    document.querySelectorAll("img[data-src]").forEach((img) => {
      img.src = img.dataset.src;
      img.removeAttribute("data-src");
    });
    gsap.timeline()
      .to(preloader.querySelector(".preloader-inner"), { autoAlpha: 0, duration: 0.5, ease: "power1.out" })
      // the hero cover is the same colour and underneath, so dropping the full-screen layer
      // changes nothing you can see; the heading (above the hero cover) can now show
      .set(preloader, { display: "none" })
      .add(() => quotes.forEach((quote) => quote.anim.play(0)))
      // once the heading is in, fade the colour to show the photos, and bring in the nav
      .to(heroCover, { autoAlpha: 0, duration: 1.5, ease: "power1.inOut" }, `+=${(quotes[0] ? quotes[0].anim.duration() : 0) + 0.5}`)
      .fromTo(".site-nav", { opacity: 0 }, { opacity: 1, duration: 1.5, ease: "power1.inOut", clearProps: "opacity" }, "<")
      .add(() => {
        document.documentElement.classList.remove("is-preloading");
        heroCover.remove();
        smoother.paused(false);
        startPhotoTurns(); // the opening photos start taking turns (hero section below)
      });
  };

  // ease the number toward how much has actually loaded; finish once it reaches 100
  const goTo = (value) => {
    gsap.to(shown, {
      value,
      duration: value === 100 ? 0.8 : 0.6,
      ease: "power1.out",
      overwrite: true,
      onUpdate: render,
      onComplete: () => value === 100 && pageLoaded && finish()
    });
  };

  const images = [...document.images];
  let loaded = images.filter((img) => img.complete).length;
  const progress = () => (pageLoaded ? 100 : Math.min(99, (loaded / Math.max(1, images.length)) * 100));
  images.forEach((img) => {
    if (img.complete) return;
    const done = () => { loaded++; if (!pageLoaded) goTo(progress()); };
    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", done, { once: true });
  });

  // the load event also waits for videos, fonts in CSS, SVG images etc.
  window.addEventListener("load", () => { pageLoaded = true; goTo(100); }, { once: true });
  goTo(progress());
}







// nav menu animation
const menu = document. querySelector(" .menu") ;
const menuBg = document.querySelector(" .menu-bg") ;
const menuItems = document.querySelectorAll(" .menu-item") ;
const navToggler = document. querySelector(" .nav-toggler");
const siteNav = document.querySelector(".site-nav");
// the menu stays hidden while it's closed (.menu.is-menu-hidden in style.css says why)
menu.classList.add("is-menu-hidden");

const items = [...menuItems].map((item) => {
  const index = item.querySelector(" .item-index");
  const label = item.querySelector(" .item-label");
  const divider = item.querySelector(" .item-divider");
  
  const chars = new SplitText (label, { type: "chars", mask: "chars" }).chars;
  const [firstChar, ...trailingChars] = chars;

  const trailingCharBox = document.createElement("span");
  trailingCharBox.className = "item-body";
  trailingChars.forEach ((char) => 
    trailingCharBox.appendChild(char.parentElement),
  ) ;
  label.after(trailingCharBox);

  const indexWord = new SplitText(index, { type: "words", mask: "words" })
    .words;


  gsap. set (firstChar, { yPercent: 90 });
  // the small numbers go fully below their mask: at 90% their tops showed as faint dashes
  // down the left edge of the page while the menu was closed
  gsap. set (indexWord, { yPercent: 100 });
  gsap. set (trailingChars, { xPercent: 115 }); 
  gsap. set (trailingCharBox, { width: 0 });


  
  return { indexWord, firstChar, trailingChars, trailingCharBox, divider };
});

function flickerTextTo(element, text) {
  element. flickerSplit?.revert();
  element. textContent = text;
  element. flickerSplit = new SplitText (element, { type: "chars"});
  gsap. fromTo(
    element. flickerSplit.chars,
    {opacity: 0},
    {
    opacity: 1, 
    duration: 0.05, 
    ease: "power2.inOut",
    overwrite: true,
    stagger: { amount: 0.3, from: "random" },
    },
  );
}
const tl = gsap. timeline({ paused: true, defaults: { ease: "power3.out" } });


let isMenuOpen = false;
let menuExit; // the slide-off tween while the menu is closing
const MENU_OPEN_SPEED = 1.6; // >1 plays the open animation faster (1 = original timing)

// once the menu is fully off-screen: rewind the open timeline (without firing callbacks),
// put the menu back in place for next time, and let the page scroll again
const onMenuClosed = () => {
  tl.pause(0);
  gsap.set(menu, { xPercent: 0 });
  menu.classList.add("is-menu-hidden"); // hidden until next time (see style.css)
  smoother.paused(false);
  siteNav.classList.remove("menu-open");
  watchScrollAttempts(false);
};

const setMenuOpen = (open) => {
  if (open === isMenuOpen) return;
  isMenuOpen = open;
  // page can't scroll while the menu is open; it's unpaused when the close animation finishes
  if (isMenuOpen) {
    smoother.paused(true);
    siteNav.classList.add("menu-open");
    watchScrollAttempts(true);
  }
  menu.classList.toggle("is-menu-open", isMenuOpen);
  if (isMenuOpen) menu.classList.remove("is-menu-hidden");
  if (isMenuOpen) {
    // reopened mid-exit: drop the slide-off and replay the open animation from the start
    if (menuExit) {
      menuExit.kill();
      menuExit = null;
      tl.pause(0);
      gsap.set(menu, { xPercent: 0 });
    }
    tl.timeScale(MENU_OPEN_SPEED).play();
  } else {
    // closing: the card and its words slide off to the left together, as they are
    // (no word-hiding animation), then everything resets off-screen
    tl.pause();
    menuExit = gsap.to(menu, {
      xPercent: -100,
      duration: 0.6,
      ease: "power3.in",
      onComplete: () => {
        menuExit = null;
        onMenuClosed();
      }
    });
  }
  flickerTextTo(navToggler, isMenuOpen ? "Close" : "Menu");
};

navToggler.addEventListener("click", () => setMenuOpen(!isMenuOpen));

// clicking a menu item closes the menu and scrolls to its section;
// clicking anywhere else in the open menu just closes it
menu.addEventListener("click", (e) => {
  const item = e.target.closest(".menu-item");
  if (!item) {
    setMenuOpen(false);
    return;
  }
  const target = document.querySelector(item.getAttribute("href"));
  if (!target) return;
  e.preventDefault();
  setMenuOpen(false);
  smoother.paused(false); // don't wait for the close animation to allow scrolling
  smoother.scrollTo(target, true, "top top");
});

// a scroll attempt while the menu is open (or still closing) only closes it; the page doesn't move
const closeMenuOnScroll = (e) => {
  if (!smoother.paused()) return;
  e.preventDefault();
  if (isMenuOpen) setMenuOpen(false);
};
// These listeners have to be able to cancel the scroll (passive: false), which makes the
// browser wait for this script before every scroll step (choppy scrolling, worst on phones).
// So they're only attached while the menu is open or closing (setMenuOpen / onMenuClosed).
function watchScrollAttempts(on) {
  const method = on ? "addEventListener" : "removeEventListener";
  window[method]("wheel", closeMenuOnScroll, { passive: false });
  window[method]("touchmove", closeMenuOnScroll, { passive: false });
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && isMenuOpen) setMenuOpen(false);
});

// hovering a menu row plays the wind gif behind it, from its first frame each time.
// Browsers only restart a gif for a URL they haven't shown yet, so each hover gets a new one:
// a blob URL of the already-downloaded file, or (opened straight from disk, where fetch is
// blocked) a new query string.
const WIND_SRC = "Media/menu-wind1.gif";
let windBlob;
let windCount = 0;
fetch(WIND_SRC)
  .then((res) => (res.ok ? res.blob() : null))
  .then((blob) => { windBlob = blob; })
  .catch(() => {});

menuItems.forEach((item) => {
  const wind = document.createElement("div");
  wind.className = "menu-wind1";
  menuBg.appendChild(wind);
  let blobUrl;

  item.addEventListener("mouseenter", () => {
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    blobUrl = windBlob ? URL.createObjectURL(windBlob) : null;
    wind.style.backgroundImage = `url("${blobUrl || `${WIND_SRC}?${++windCount}`}")`;
    // line the strip up with the row (measured here so it's right after a resize)
    wind.style.top = `${item.offsetTop - menuBg.offsetTop}px`;
    wind.style.height = `${item.offsetHeight}px`;
    wind.classList.add("is-blowing");
  });
  item.addEventListener("mouseleave", () => wind.classList.remove("is-blowing"));
});

// the trail cards and then the card slide in from the left, each a moment after the last, and
// ease to a stop (no overshoot); then the words reveal on the card.
const menuTrail = gsap.utils.toArray(".menu-trail");
tl.fromTo([...menuTrail, menuBg],
  // x: 0 clears the px offset GSAP reads in from the CSS's parked translateX(-110%);
  // without it the card would stay off-screen even at xPercent 0
  { x: 0, xPercent: -110, scaleY: 0.9 },
  { xPercent: 0, scaleY: 1, transformOrigin: "left center", duration: 0.8, ease: "power4.out", stagger: 0.08 },
  0);

items. forEach(
  ({ indexWord, firstChar, trailingChars, trailingCharBox, divider }, i) => {
    const startTime = 0.5 + i * 0.15;

    // easeReverse: true = the words leave with the same snappy out-ease they arrive with
    tl.to([indexWord, firstChar], { yPercent: 0, duration: 0.75, easeReverse: true }, startTime)
    .to(
    divider,
      { scaleY: 1, duration: 1, ease: "power3.out" },
      startTime + 0.05,
    )
    .to(
      trailingCharBox,
      {
        // function value so it's re-measured when the timeline is invalidated on resize
        width: () => trailingCharBox.scrollWidth,
        duration: 1,
        ease: "power4.inOut",
        easeReverse: "power3.out",
      },
      startTime + 0.25,
    )
    .to(
      trailingChars,
      { xPercent: 0, duration: 0.75, stagger: 0.05, easeReverse: true },
      startTime + 0.5,
    );
  },
);


// the kind of pointer last pressed ("mouse", "touch" or "pen"); touch screens get their own
// behaviour for the service photos (below) and the hero panels
let lastPointerType = "mouse";
document.addEventListener("pointerdown", (e) => { lastPointerType = e.pointerType; }, true);

// services images animation
gsap.set("img.swipeimage", { yPercent: -20, xPercent: -5 });
const serviceFades = [];

let firstEnter;

gsap.utils.toArray(".font-1").forEach((el) => {
  const image = el.querySelector("img.swipeimage"),
    setX = gsap.quickTo(image, "x", { duration: 0.9, ease: "power3" }),
    setY = gsap.quickTo(image, "y", { duration: 0.9, ease: "power3" }),
    // which side of the cursor the image opens on (glides over when it flips)
    setXP = gsap.quickTo(image, "xPercent", { duration: 0.5, ease: "power3" }),
    setYP = gsap.quickTo(image, "yPercent", { duration: 0.5, ease: "power3" }),
    align = (e) => {
      // cursor position relative to the image's positioned container (the services section)
      const box = (image.offsetParent || document.body).getBoundingClientRect();
      const x = e.clientX - box.left;
      const y = e.clientY - box.top;

      // normally the image opens right of and below the cursor (-5% / -20%). If it would
      // run past the window's right or bottom edge, open it on the opposite side instead
      // (mirrored offsets), as long as that side has more room.
      const vw = document.documentElement.clientWidth, vh = window.innerHeight;
      const w = image.offsetWidth, h = image.offsetHeight; // untransformed size
      const flipX = e.clientX + w * 0.95 > vw && e.clientX > vw - e.clientX;
      const flipY = e.clientY + h * 0.8 > vh && e.clientY > vh - e.clientY;
      const xp = flipX ? -95 : -5, yp = flipY ? -80 : -20;

      if (firstEnter) {
        setX(x, x);
        setY(y, y);
        setXP(xp, xp);
        setYP(yp, yp);
        firstEnter = false;
      } else {
        setX(x);
        setY(y);
        setXP(xp);
        setYP(yp);
      }
    },
    startFollow = () => document.addEventListener("mousemove", align),
    stopFollow = () => document.removeEventListener("mousemove", align),
    fade = gsap.to(image, {
      autoAlpha: 1,
      ease: "none",
      paused: true,
      duration: 0.1,
      onReverseComplete: stopFollow
    });

  el.addEventListener("mouseenter", (e) => {
    firstEnter = true;
    fade.play();
    startFollow();
    align(e);
  });

  el.addEventListener("mouseleave", () => fade.reverse());
  // touch: tapping the same item again brings its photo back after a scroll hid it (the
  // browser doesn't send a second mouseenter for an item it thinks the mouse is still on)
  el.addEventListener("click", (e) => {
    if (lastPointerType === "mouse") return;
    firstEnter = true;
    fade.play();
    startFollow();
    align(e);
  });
  serviceFades.push(fade);
});

// on a touch screen a tap shows the service's photo (the browser sends mouseenter for it), but
// with no mouse to move off the item it would stay over the page while you scroll on; so on
// touch it fades out as soon as the page moves
window.addEventListener("scroll", () => {
  if (lastPointerType === "mouse") return;
  serviceFades.forEach((fade) => { if (fade.progress() > 0 && !fade.reversed()) fade.reverse(); });
}, { passive: true });


// process step images, in page order: steps 1-4
// steps 1 and 3 slide in from the right, steps 2 and 4 from the left
const stepImages = gsap.utils.toArray(".step1img img, .step2img img, .step4img img");
const stepImageIn = (i) => ({
  x: i % 2 === 0 ? 50 : -50, // starts close to its final spot
  autoAlpha: 0,
  duration: 1.25,
  ease: "power2.out"
});

// process steps svg animations
const tl1 = gsap
  .timeline({
    // repeat: -1,
    defaults:{ duration: 2, ease: 'power1.inOut' },
    scrollTrigger: {
      trigger: '#step1svg',
      start: 'top 70%',
      end: 'bottom 70%',
      // scrub: true,
      // markers: true,
    }
  })
  .set('#step1svg', { opacity: 1 })
  .from('#s', { drawSVG:'0% 0%', duration: 0.5 })
  .from('#tep', { drawSVG:'0% 0%', duration: 1 })
  .from('#t', { drawSVG:'0% 0%', duration:0.25 })
  .from('#dash', { drawSVG:'0% 0%', duration: 0.25, ease: 'power2.inOut' })
  .from('#one', {drawSVG:'0%', duration: 0.75, ease: 'power1.inOut' })
  .from(stepImages[0], stepImageIn(0), 0) // at time 0: image slides in alongside the label drawing


const tl2 = gsap
  .timeline({
    // repeat: -1,
    defaults:{ duration: 1.75, ease: 'power1.inOut' },
    scrollTrigger: {
      trigger: '#step2svg',
      start: 'top 70%',
      end: 'bottom 70%',
      // scrub: true,
      // markers: true,
    }
  })
  .set('#step2svg', { opacity: 1 })
  .from('#s2', { drawSVG:'0% 0%', duration: 0.5 })
  .from('#tep2', { drawSVG:'0% 0%', duration: 1 })
  .from('#t2', { drawSVG:'0% 0%', duration:0.25 })
  .from('#dash2', { drawSVG:'0% 0%', duration: 0.25, ease: 'power2.inOut' })
  .from('#two', {drawSVG:'0%', duration: 0.75, ease: 'power1.inOut' })
  .from(stepImages[1], stepImageIn(1), 0) // at time 0: image slides in alongside the label drawing


  // .to('path', { drawSVG:'100% 100%' })

const tl3 = gsap
  .timeline({
    // repeat: -1,
    defaults:{ duration: 1.75, ease: 'power1.inOut' },
    scrollTrigger: {
      trigger: '#step3svg',
      start: 'top 70%',
      end: 'bottom 70%',
      // scrub: true,
      // markers: true,
    }
  })
  .set('#step3svg', { opacity: 1 })
  .from('#s3', { drawSVG:'0% 0%', duration: 0.5 })
  .from('#tep3', { drawSVG:'0% 0%', duration: 1 })
  .from('#t3', { drawSVG:'0% 0%', duration:0.25 })
  .from('#dash3', { drawSVG:'0% 0%', duration: 0.25, ease: 'power2.inOut' })
  .from('#three', {drawSVG:'0%', duration: 0.75, ease: 'power1.inOut' })
  .from(stepImages[2], stepImageIn(2), 0) // at time 0: image slides in alongside the label drawing

const tl4 = gsap
  .timeline({
    // repeat: -1,
    defaults:{ duration: 1.75, ease: 'power1.inOut' },
    scrollTrigger: {
      trigger: '#step4svg',
      start: 'top 70%',
      end: 'bottom 70%',
      // scrub: true,
      // markers: true,
    }
  })
  .set('#step4svg', { opacity: 1 })
  .from('#s4', { drawSVG:'0% 0%', duration: 0.5 })
  .from('#tep4', { drawSVG:'0% 0%', duration: 1 })
  .from('#t4', { drawSVG:'0% 0%', duration:0.25 })
  .from('#dash4', { drawSVG:'0% 0%', duration: 0.25, ease: 'power2.inOut' })
  .from('#four', {drawSVG:'0%', duration: 0.75, ease: 'power1.inOut' })
  .from(stepImages[3], stepImageIn(3), 0) // at time 0: image slides in alongside the label drawing







// process step text: each paragraph gets its own split and its own ScrollTrigger, so every
// step's text reveals when that step scrolls in (not all four at once). Returning the tween
// from onSplit lets autosplit rebuild it (trigger included) when the lines re-wrap.
const stepSplits = new Map(); // paragraph -> its SplitText (alignStepSvgs reads the words)
gsap.utils.toArray(".process-stepl, .process-stepr").forEach((text) => {
  stepSplits.set(text, SplitText.create(text, {
    type: "words, chars",
    mask: "lines",
    autosplit: true,
    onSplit: (self) => gsap.from(self.chars, {
      y: -10,
      opacity: 0,
      scale: 0.5,
      stagger: 0.01,
      duration: 1,
      ease: "elastic.out(1,0.9)",
      scrollTrigger: { trigger: text, start: "top 70%" }
    })
  }));
});


// nav menu: the font size follows the screen, so re-measure the word widths after a resize
// (phones fire resize when their address bar shows or hides; the menu's sizes don't change
// then, so that's skipped: only a change of width or of the menu's font size re-measures)
let menuResizeTimer;
const getMenuSizeKey = () => `${window.innerWidth}|${getComputedStyle(menuItems[0]).fontSize}`;
let menuSizeKey = getMenuSizeKey();
window.addEventListener("resize", () => {
  clearTimeout(menuResizeTimer);
  menuResizeTimer = setTimeout(() => {
    const key = getMenuSizeKey();
    if (key === menuSizeKey) return;
    menuSizeKey = key;
    const progress = tl.progress();
    // suppress events so this rebuild doesn't fire onReverseComplete and unpause scrolling
    tl.progress(0, true).invalidate().progress(progress, true);
  }, 150);
});

// portfolio: flip caterpillar
const caterpillar = document.querySelector(".caterpillar");
const caterpillarNext = document.getElementById("caterpillar-next");
const caterpillarPrev = document.getElementById("caterpillar-prev");
let caterpillarAnimating = false;

const updateCaterpillar = (forward) => {
  const cards = gsap.utils.toArray("img:not(.hide)", caterpillar);
  const first = cards[0];
  const last = cards[cards.length - 1];
  const state = Flip.getState(cards);
  const source = forward ? first : last;

  const newCard = document.createElement("img");
  newCard.src = source.src;
  newCard.alt = source.alt;
  gsap.set(newCard, { scale: 0, opacity: 0 });

  if (forward) {
    caterpillar.append(newCard);
  } else {
    caterpillar.prepend(newCard);
  }
  source.classList.add("hide");

  Flip.from(state, {
    targets: caterpillar.querySelectorAll("img"),
    fade: true,
    absoluteOnLeave: true,
    // returned tweens are added to the Flip timeline, so onComplete waits for them
    onEnter: (els) =>
      gsap.fromTo(els,
        { opacity: 0, scale: 0 },
        { opacity: 1, scale: 1, transformOrigin: forward ? "bottom right" : "bottom left" }
      ),
    onLeave: (els) =>
      gsap.to(els, {
        opacity: 0,
        scale: 0,
        transformOrigin: forward ? "bottom left" : "bottom right"
      }),
    onComplete: () => {
      // drop the card that cycled out; reset any card that was only hidden by CSS (small screens)
      caterpillar.querySelectorAll("img.hide").forEach((el) => el.remove());
      gsap.set(caterpillar.querySelectorAll("img"), { clearProps: "opacity,scale,transform,transformOrigin" });
      caterpillarAnimating = false;
    }
  });
};

caterpillarNext.addEventListener("click", () => {
  if (caterpillarAnimating) return;
  caterpillarAnimating = true;
  updateCaterpillar(true);
});

caterpillarPrev.addEventListener("click", () => {
  if (caterpillarAnimating) return;
  caterpillarAnimating = true;
  updateCaterpillar(false);
});

// portfolio: click an image to enlarge it, click again to send it back
const caterpillarModal = document.querySelector(".caterpillar-modal");
const caterpillarModalContent = caterpillarModal.querySelector(".content");
const caterpillarModalOverlay = caterpillarModal.querySelector(".overlay");
let openCard = null;
let openPlaceholder = null;

// Flies the enlarged image between its slot on the page and the middle of the screen. The image
// stays in the modal at full size the whole way and only scales as a layer, so it moves smoothly
// (resizing it, or scaling it up from its small size, makes the browser redraw it at a slightly
// different whole-pixel spot every frame: the wobble) and never draws onto the page itself.
const flyCaterpillarCard = (card, slot, opening, onComplete) => {
  gsap.set(card, { clearProps: "transform,clipPath" });
  const big = card.getBoundingClientRect();
  const slotRadius = parseFloat(getComputedStyle(slot).borderTopLeftRadius) || 0;
  const bigRadius = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
  const pad = parseFloat(getComputedStyle(card).paddingLeft) || 0;
  // the photo itself inside its box (object-fit: contain)
  const ratio = card.naturalWidth / card.naturalHeight || 1;
  const photoW = Math.min(big.width - 2 * pad, (big.height - 2 * pad) * ratio);
  const photoH = photoW / ratio;
  const mix = gsap.utils.interpolate;

  // t: 0 = in the slot, 1 = enlarged
  const place = (t) => {
    const box = slot.getBoundingClientRect(); // every frame, in case the page is still scrolling
    const slotScale = Math.max(box.width / photoW, box.height / photoH);
    const scale = mix(slotScale, 1, t);
    // the slot crops the photo (object-fit: cover), so ease that crop in and out too
    const cropX = (big.width - mix(box.width / slotScale, photoW, t)) / 2;
    const cropY = (big.height - mix(box.height / slotScale, photoH, t)) / 2;
    const radius = mix(slotRadius / slotScale, bigRadius, t);
    const x = (1 - t) * (box.left + box.width / 2 - big.left - big.width / 2);
    const y = (1 - t) * (box.top + box.height / 2 - big.top - big.height / 2);
    card.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
    card.style.clipPath = `inset(${cropY}px ${cropX}px round ${radius}px)`;
  };

  const fly = { t: opening ? 0 : 1 };
  place(fly.t);
  gsap.to(fly, {
    t: opening ? 1 : 0,
    duration: 0.7,
    ease: "power1.inOut",
    onUpdate: () => place(fly.t),
    onComplete
  });
  // fades for the whole flight: this also makes the browser redraw the full screen every
  // frame, so the moving image can't leave lines behind
  gsap.to(caterpillarModalOverlay, { autoAlpha: opening ? 0.65 : 0, duration: 0.7, ease: "power1.inOut" });
};

const openCaterpillarCard = (card) => {
  caterpillarAnimating = true;

  // keep the card's slot so the layout doesn't collapse
  openPlaceholder = card.cloneNode();
  openPlaceholder.classList.add("placeholder");
  card.replaceWith(openPlaceholder);

  caterpillarModalContent.appendChild(card);
  openCard = card;

  gsap.set(caterpillarModal, { autoAlpha: 1 });
  flyCaterpillarCard(card, openPlaceholder, true, () => (caterpillarAnimating = false));
};

const closeCaterpillarCard = () => {
  if (!openCard || caterpillarAnimating) return;
  caterpillarAnimating = true;
  const card = openCard;

  flyCaterpillarCard(card, openPlaceholder, false, () => {
    // landed exactly over its slot: put it back in the page
    card.style.transform = card.style.clipPath = "";
    openPlaceholder.replaceWith(card);
    openCard = openPlaceholder = null;
    gsap.set(caterpillarModal, { autoAlpha: 0 });
    caterpillarAnimating = false;
  });
};

// delegated, because the caterpillar creates new <img> elements as it cycles
caterpillar.addEventListener("click", (e) => {
  const card = e.target.closest("img");
  if (!card || card.classList.contains("hide") || caterpillarAnimating) return;
  openCaterpillarCard(card);
});

caterpillarModal.addEventListener("click", closeCaterpillarCard);

// operations: the map image uses the same enlarge / shrink-back modal
const whereImage = document.querySelector(".where-image");
whereImage.addEventListener("click", () => {
  if (openCard || caterpillarAnimating) return; // already open: the modal's click closes it
  openCaterpillarCard(whereImage);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeCaterpillarCard();
});

// process: line each step drawing up with where its text visually starts
// (text is right-aligned or centered at some widths, so this is measured, not set in CSS)
const stepTextBoxes = gsap.utils.toArray(".step1text, .step2text");

const alignStepSvgs = () => {
  stepTextBoxes.forEach((box) => {
    const svg = box.querySelector("svg");
    const text = box.querySelector("p");
    if (!svg || !text) return;

    // measure SplitText's words: chars get scaled by the reveal animation, words don't
    let rects = (stepSplits.get(text)?.words || []).map((w) => w.getBoundingClientRect());
    if (!rects.length) {
      const range = document.createRange();
      range.selectNodeContents(text);
      rects = [...range.getClientRects()];
    }
    rects = rects.filter((r) => r.width > 0);
    if (!rects.length) return;

    const textStart = Math.min(...rects.map((r) => r.left));
    const offset = Math.max(0, textStart - box.getBoundingClientRect().left);
    svg.style.marginInlineStart = `${offset}px`;
    svg.style.maxWidth = `calc(100% - ${offset}px)`;
  });
};

let alignStepSvgsFrame;
const scheduleAlignStepSvgs = () => {
  cancelAnimationFrame(alignStepSvgsFrame);
  // wait a frame so SplitText's autosplit re-wraps the lines first
  alignStepSvgsFrame = requestAnimationFrame(() => requestAnimationFrame(alignStepSvgs));
};

const stepResizeObserver = new ResizeObserver(scheduleAlignStepSvgs);
stepTextBoxes.forEach((box) => stepResizeObserver.observe(box));
document.fonts.ready.then(scheduleAlignStepSvgs);

// services background curve: draws in as the services section scrolls through
gsap.fromTo(".services-vector path", { drawSVG: "0%" }, {
  drawSVG: "100%",
  // ease: "back.out",
  scrollTrigger: {
    trigger: ".list-1",
    start: "top 35%",
    end: "bottom 30%",
    scrub: 3,
    // markers: true
  }
});

// the tallest the screen gets. Phones hide their address bar as you scroll down, which makes
// the screen taller and the last scroll position of the page earlier, but the scroll positions
// below are worked out while the bar still shows. 100lvh is that taller height.
const tallestScreenProbe = document.createElement("div");
tallestScreenProbe.style.cssText =
  "position: fixed; top: 0; width: 0; height: 100lvh; visibility: hidden; pointer-events: none;";
document.body.appendChild(tallestScreenProbe);
const tallestScreen = () => Math.max(tallestScreenProbe.offsetHeight, window.innerHeight);

// operations, step 3 and contact background curves.
// Operations uses the same range as services; contact is the short last section,
// so it draws from when it enters the screen until the section's bottom reaches the bottom of
// the screen at its tallest. That's always reachable (the icon credits are still below it),
// even once a phone's address bar has hidden, so the curve always finishes drawing.
[
  [".where-vector path", ".where", "top 45%", "bottom 80%"],
  // step 3's arc: draws top to bottom while it crosses the screen
  [".step3-stroke path", ".step3-stroke", "top 85%", "bottom 45%"],
  [".contact-vector path", ".contact-us", "top bottom", () => `bottom bottom+=${tallestScreen() - window.innerHeight}`]
].forEach(([path, section, start, end]) => {
  gsap.fromTo(path, { drawSVG: "0%" }, {
    drawSVG: "100%",
    ease: "none",
    scrollTrigger: { trigger: section, start, end, scrub: 1 }
  });
});



// hero: 5 photo panels side by side. Hovering a panel widens it until its whole photo shows,
// the other panels narrow to share the rest, and their photos zoom out slightly.
// Photos rest a little zoomed in, so zooming out never drops below full height (no gaps).
// Kept smooth by never touching layout while it moves: every panel covers the whole section
// and is cut down to its slice with clip-path, and the photos and dividing lines move with
// transforms (GPU, sub-pixel). The widths follow their targets on a spring, so moving the
// mouse across panels redirects the motion without restarting it (no stutter).
// Left alone, the photos also take turns opening, and the mouse takes over whenever it's on
// them; phones get a stacked version (see "taking turns" further down).
const landingPanels = document.querySelector(".landing-panels");
const panels = gsap.utils.toArray(".landing-panel");
const panelImgs = panels.map((panel) => panel.querySelector(".landing-img"));
const restScale = 1.08;   // zoom of every photo when nothing is hovered
const shrunkScale = 1;    // zoom of the photos that aren't hovered (1 = exactly fills the height)
const maxOpenShare = 0.7;  // the open panel never takes more than 70% of the width
const SPRING = 10;         // spring speed: higher = snappier (10 settles in about 0.7s)
let openPanel = -1;        // the open panel: the hovered (or tapped) one, else the one whose turn it is; -1 = none, all equal
let userPanel = -1;        // the panel the mouse is over, or that was tapped open; -1 = none
let turnPanel = -1;        // the panel whose turn it is to open on its own (desktop); -1 = none

// phones: narrower than 675px, the same cut-off as the phone styles in style.css
const phoneLayout = window.matchMedia("(width < 675px)");

// the dividing lines between panels (their own elements, so they can move with transforms)
const dividers = panels.slice(1).map(() => {
  const line = document.createElement("div");
  line.className = "landing-divider";
  landingPanels.appendChild(line);
  return line;
});

// current width + scale of each panel, with their speeds (for the spring)
const state = panels.map(() => ({ w: 0, wv: 0, s: restScale, sv: 0 }));
let total = 0;
let imgWidths = [];

// width a photo needs to show in full at the section's height
const fullWidth = (img) => {
  const aspect = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 3 / 4;
  return landingPanels.clientHeight * aspect;
};

// where each panel is heading for the current hover
function targets() {
  const open = openPanel >= 0 ? Math.min(imgWidths[openPanel], total * maxOpenShare) : 0;
  const rest = openPanel >= 0 ? (total - open) / (panels.length - 1) : total / panels.length;
  return panels.map((_, i) => ({
    w: i === openPanel ? open : rest,
    s: openPanel < 0 ? restScale : i === openPanel ? 1 : shrunkScale
  }));
}

function renderPanels() {
  let left = 0;
  panels.forEach((panel, i) => {
    const { w, s } = state[i];
    panel.style.clipPath = `inset(0 ${total - left - w}px 0 ${left}px)`;
    panelImgs[i].style.transform = `translate3d(${left + (w - imgWidths[i]) / 2}px, 0, 0) scale(${s})`;
    if (i > 0) dividers[i - 1].style.transform = `translate3d(${left}px, 0, 0)`;
    left += w;
  });
}

// critically damped spring towards the targets, run only while something is moving
function stepPanels(time, deltaMs) {
  const dt = Math.min(deltaMs / 1000, 1 / 20);
  const steps = Math.ceil(dt * 240);
  const h = dt / steps;
  const k = SPRING * SPRING, c = 2 * SPRING;
  const goal = targets();
  let moving = false;
  state.forEach((st, i) => {
    for (let n = 0; n < steps; n++) {
      st.wv += (k * (goal[i].w - st.w) - c * st.wv) * h;
      st.w += st.wv * h;
      st.sv += (k * (goal[i].s - st.s) - c * st.sv) * h;
      st.s += st.sv * h;
    }
    if (Math.abs(goal[i].w - st.w) > 0.05 || Math.abs(st.wv) > 0.05 ||
        Math.abs(goal[i].s - st.s) > 1e-4 || Math.abs(st.sv) > 1e-4) moving = true;
  });
  if (!moving) {
    // settled: land exactly on the targets and stop ticking
    state.forEach((st, i) => Object.assign(st, { w: goal[i].w, wv: 0, s: goal[i].s, sv: 0 }));
    gsap.ticker.remove(stepPanels);
    panelsMoving = false;
  }
  renderPanels();
}
let panelsMoving = false;

function updateOpenPanel() {
  if (phoneLayout.matches) return; // phones have no hover or tap effect
  const i = userPanel >= 0 ? userPanel : turnPanel;
  if (i === openPanel) return;
  openPanel = i;
  if (!panelsMoving) { panelsMoving = true; gsap.ticker.add(stepPanels); }
}

// hover or tap: open panel i (-1 = close). The photos stop taking turns while the visitor has
// one open, and carry on a moment after they let go
function setOpenPanel(i) {
  if (phoneLayout.matches) return;
  if (i === userPanel) return;
  userPanel = i;
  if (i >= 0) pauseDeskTurns();
  else resumeDeskTurns();
  updateOpenPanel();
}

// which panel the pointer is over, from the panels' current edges
function panelAt(clientX) {
  const x = clientX - landingPanels.getBoundingClientRect().left;
  let left = 0;
  for (let i = 0; i < state.length; i++) {
    left += state[i].w;
    if (x < left) return i;
  }
  return state.length - 1;
}

// mouse: the panel under the pointer opens, and they all close when it leaves the photos
landingPanels.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") setOpenPanel(panelAt(e.clientX)); });
landingPanels.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") setOpenPanel(panelAt(e.clientX)); });
landingPanels.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") setOpenPanel(-1); });

// touch (and pen): a tap opens a panel and it stays open; tapping it again, or anywhere off
// the photos, closes it. The mouse version can't be used: a finger fires pointerleave the
// moment it lifts (so a tap would open and shut at once), and every swipe to scroll starts
// with a pointerdown. A click only fires for a tap, never for a scroll swipe.
document.addEventListener("click", (e) => {
  if (lastPointerType === "mouse") return;
  if (landingPanels.contains(e.target)) {
    const i = panelAt(e.clientX);
    setOpenPanel(userPanel === i ? -1 : i);
  } else if (userPanel >= 0) {
    setOpenPanel(-1);
  }
});

// taking turns: once the intro has finished, the photos open one at a time on their own, in
// the orders below, pausing while the opening section is off screen. People who ask their
// device for less motion keep the still, even photos.
// Desktop: the panels open the same way hovering does (on the spring above), right to left
// and back. Hovering (or tapping) a photo takes over straight away; once the mouse leaves the
// photos, they even out and the turns carry on with the next photo in line.
const DESK_TURN_ORDER = [4, 3, 2, 1, 0, 1, 2, 3]; // right to left, then back (0 = the leftmost photo)
const DESK_TURN_EVERY = 2.4;  // seconds from one photo opening to the next (the spring takes ~0.7s of it)
const DESK_TURN_RESUME = 1;   // seconds after the mouse leaves before the turns carry on
// Phones: the photos are stacked as full-width bands, top to bottom, and take turns growing to
// show more of themselves (zooming out slightly, as on desktop). There's no hover or tap.
// The same panels are used: each still covers the whole section and is cut down to its band
// with clip-path, so nothing re-lays out while they move.
const TURN_ORDER = [0, 1, 2, 3, 4, 3, 2, 1]; // down, then back up (0 = the top photo)
const TURN_SHARE = 0.44;  // a growing photo takes 44% of the height; the other four share the rest
const TURN_MOVE = 1.1;    // seconds for one photo to grow while the last one shrinks back
const TURN_HOLD = 1.6;    // seconds each photo stays grown
const turnWeight = TURN_SHARE * (panels.length - 1) / (1 - TURN_SHARE);
const turnOpen = panels.map(() => 0); // how grown each photo is: 0 resting, 1 fully grown
let turnSizes = [], stackHeight = 0;
let turnStep = 0, turnCurrent = -1, turnTl = null, turnStarter = null;
let introDone = false, heroOnScreen = true;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// each photo covers its band at the band's tallest, centred in it
function sizeStack() {
  const W = landingPanels.clientWidth;
  stackHeight = landingPanels.clientHeight;
  const tallest = TURN_SHARE * stackHeight;
  turnSizes = panelImgs.map((img) => {
    const nw = img.naturalWidth || 3, nh = img.naturalHeight || 4;
    const f = Math.max(W / nw, tallest / nh);
    img.style.width = `${nw * f}px`;
    img.style.height = `${nh * f}px`;
    return { x: (W - nw * f) / 2, h: nh * f };
  });
}

function renderStack() {
  const H = stackHeight;
  const weights = turnOpen.map((o) => 1 + o * (turnWeight - 1));
  const sum = weights.reduce((a, b) => a + b, 0);
  let top = 0;
  panels.forEach((panel, i) => {
    const h = (weights[i] / sum) * H;
    panel.style.clipPath = `inset(${top}px 0 ${Math.max(0, H - top - h)}px 0)`;
    const zoom = restScale - (restScale - 1) * turnOpen[i];
    panelImgs[i].style.transform =
      `translate3d(${turnSizes[i].x}px, ${top + h / 2 - turnSizes[i].h / 2}px, 0) scale(${zoom})`;
    if (i > 0) dividers[i - 1].style.transform = `translate3d(0, ${top}px, 0)`;
    top += h;
  });
}

// one turn: the next photo grows while every other photo eases back to resting, then a pause
function nextTurn() {
  let next = TURN_ORDER[turnStep++ % TURN_ORDER.length];
  if (next === turnCurrent) next = TURN_ORDER[turnStep++ % TURN_ORDER.length];
  const from = turnOpen.slice();
  const p = { t: 0 };
  turnTl = gsap.timeline({ onComplete: nextTurn })
    .to(p, { t: 1, duration: TURN_MOVE, ease: "power2.inOut", onUpdate() {
      turnOpen.forEach((_, i) => { turnOpen[i] = from[i] + ((i === next ? 1 : 0) - from[i]) * p.t; });
      renderStack();
    } })
    .to({}, { duration: TURN_HOLD });
  turnCurrent = next;
  turnTl.paused(!heroOnScreen);
}

// desktop: open the next photo in line, then wait for the one after
function nextDeskTurn() {
  let next = DESK_TURN_ORDER[turnStep++ % DESK_TURN_ORDER.length];
  if (next === turnPanel) next = DESK_TURN_ORDER[turnStep++ % DESK_TURN_ORDER.length];
  turnPanel = next;
  updateOpenPanel();
  turnTl = gsap.delayedCall(DESK_TURN_EVERY, nextDeskTurn);
  turnTl.paused(!heroOnScreen);
}

// desktop: the visitor has a photo open, so the turns wait (where they are in the order)
function pauseDeskTurns() {
  stopTurns();
  turnPanel = -1;
}

// desktop: the visitor let go; carry on with the next photo in line after a moment
function resumeDeskTurns() {
  stopTurns();
  turnPanel = -1;
  if (introDone && !reduceMotion.matches) turnStarter = gsap.delayedCall(DESK_TURN_RESUME, nextDeskTurn);
}

function stopTurns() {
  if (turnStarter) turnStarter.kill();
  if (turnTl) turnTl.kill();
  turnStarter = turnTl = null;
}

// back to even photos, and start the turns again from the beginning
function restartTurns() {
  stopTurns();
  turnOpen.fill(0);
  turnStep = 0;
  turnCurrent = -1;
  turnPanel = -1;
  const canStart = introDone && !reduceMotion.matches;
  if (phoneLayout.matches) {
    renderStack();
    if (canStart) turnStarter = gsap.delayedCall(0.6, nextTurn);
  } else {
    updateOpenPanel();
    if (canStart && userPanel < 0) turnStarter = gsap.delayedCall(0.6, nextDeskTurn);
  }
}

// called by the preloader once the heading is in and the photos show
function startPhotoTurns() {
  introDone = true;
  restartTurns();
}

// pause while none of the opening section is on screen (going by its visible area, since a
// section whose edge just touches the top of the screen still counts as "intersecting")
new IntersectionObserver(([entry]) => {
  heroOnScreen = entry.intersectionRatio > 0;
  if (turnTl) turnTl.paused(!heroOnScreen);
}, { threshold: [0, 0.001] }).observe(document.querySelector(".about-us"));

// turning a phone sideways (or resizing a window) can cross the cut-off: stop whichever
// version was moving and lay the photos out for the other
phoneLayout.addEventListener("change", () => {
  gsap.ticker.remove(stepPanels);
  panelsMoving = false;
  openPanel = userPanel = turnPanel = -1;
  sizePanels();
  restartTurns();
});
reduceMotion.addEventListener("change", restartTurns);

// size each photo and snap the panels to their layout (no animation): full width side by
// side, or stacked on phones
// (skipped when the section's size hasn't changed: phones fire resize when their address bar
// shows or hides, but the section is 100svh, so it stays the same and a snap would cut a
// panel's movement short)
let panelsSizeKey = "";
function sizePanels(e) {
  const stacked = phoneLayout.matches;
  const key = `${stacked ? "stacked" : "side"} ${landingPanels.clientWidth}x${landingPanels.clientHeight}`;
  if (e && e.type === "resize" && key === panelsSizeKey) return;
  panelsSizeKey = key;
  if (stacked) {
    sizeStack();
    renderStack();
    return;
  }
  total = landingPanels.clientWidth;
  imgWidths = panelImgs.map(fullWidth);
  panelImgs.forEach((img, i) => { img.style.width = `${imgWidths[i]}px`; img.style.height = ""; });
  const goal = targets();
  state.forEach((st, i) => Object.assign(st, { w: goal[i].w, wv: 0, s: goal[i].s, sv: 0 }));
  renderPanels();
}

panelImgs.forEach((img) => img.complete ? sizePanels() : img.addEventListener("load", sizePanels));
window.addEventListener("resize", sizePanels);
sizePanels();


// services circle + process underline: the brush images sit under a mask whose stroke
// follows the brush, so drawing that stroke paints the brush in (plays once on enter)
[
  [".services-circle", 1.6],
  [".process-underline", 0.9]
].forEach(([svg, duration]) => {
  gsap.fromTo(`${svg} .brush-reveal`, { drawSVG: "0%" }, {
    drawSVG: "100%",
    duration,
    ease: "power2.inOut",
    scrollTrigger: { trigger: svg, start: "top 80%" }
  });
});

// operations arrow + portfolio star: same mask technique as above. The arrow's shaft draws,
// then its head; the star's rays all grow out from the centre, slightly staggered.
// The arrow always points at the map, wherever the layout puts it: its tail stays by the
// title, and it's scaled + rotated so the tip lands just above the map's top edge.
const whereArrow = document.querySelector(".where-arrow");
const whereTitle = document.querySelector(".where-title");
const whereMap = document.querySelector(".where-image");
const ARROW = { w: 356, h: 444, tail: [8, 10], tip: [196, 434] }; // points in arrow.svg's own units
const arrowVec = [ARROW.tip[0] - ARROW.tail[0], ARROW.tip[1] - ARROW.tail[1]];
const arrowLen = Math.hypot(...arrowVec);
const arrowAngle = Math.atan2(arrowVec[1], arrowVec[0]) * 180 / Math.PI;

function aimArrow() {
  const t = whereTitle.getBoundingClientRect();
  const m = whereMap.getBoundingClientRect();
  if (!m.width) return; // map not laid out yet
  const em = parseFloat(getComputedStyle(whereTitle).fontSize);
  const target = { x: m.left + m.width * 0.8, y: m.top - em * 0.08 };
  // start from whichever side of the title the map lies on; mirror the drawing for the left
  const mirror = target.x < t.left + t.width / 2;
  const start = { x: mirror ? t.left - em * 0.05 : t.right + em * 0.05, y: t.top + em * 0.3 };
  const dx = target.x - start.x, dy = target.y - start.y;
  const s = Math.hypot(dx, dy) / arrowLen;
  const base = mirror ? 180 - arrowAngle : arrowAngle;
  const rot = Math.atan2(dy, dx) * 180 / Math.PI - base;
  const tailX = ARROW.tail[0]; // flipping happens around the tail, so it stays put
  gsap.set(whereArrow, {
    width: ARROW.w * s,
    left: start.x - t.left - tailX * s,
    top: start.y - t.top - ARROW.tail[1] * s,
    transformOrigin: `${tailX * s}px ${ARROW.tail[1] * s}px`,
    rotation: rot,
    scaleX: mirror ? -1 : 1
  });
}
aimArrow();
window.addEventListener("resize", aimArrow);
whereMap.complete || whereMap.addEventListener("load", aimArrow);
document.fonts?.ready.then(aimArrow);

// the shaft and then the head draw in as the title comes into view (plays once on enter)
gsap.timeline({ scrollTrigger: { trigger: whereTitle, start: "top 75%" } })
  .fromTo("#where-arrow-stem-mask .brush-reveal", { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.9, ease: "power2.inOut" })
  .fromTo("#where-arrow-head-mask .brush-reveal", { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.6, ease: "power2.out" });

gsap.fromTo(".portfolio-imp .brush-reveal", { drawSVG: "0%" }, {
  drawSVG: "100%",
  duration: 0.5,
  ease: "power2.out",
  stagger: { each: 0.06, from: "random" },
  scrollTrigger: { trigger: ".portfolio-imp", start: "top 80%" }
});

// contact crowns: same mask technique. Each crown's strokes draw outward from the word,
// left crown first, then the right.
gsap.timeline({ scrollTrigger: { trigger: ".contact-title", start: "top 80%" } })
  .fromTo(".contact-crown-left .brush-reveal", { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.45, ease: "power2.out", stagger: 0.15 })
  .fromTo(".contact-crown-right .brush-reveal", { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.45, ease: "power2.out", stagger: 0.15 }, "-=0.2");
