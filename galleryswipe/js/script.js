{
  const contentEl = document.querySelector(".content");
  const tl = new TimelineMax();

  tl.from(".line span", 1.8, {
    y: 100,
    ease: Power4.easeOut,
    delay: 1,
    skewY: 7,
    stagger: {
      amount: 0.3,
    },
  });

  const MathUtils = {
    lerp: (a, b, n) => (1 - n) * a + n * b,
    distance: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1),
  };

  const getMousePos = (ev) => {
    const rect = contentEl.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  };

  let mousePos = { x: 0, y: 0 };
  let lastMousePos = { x: 0, y: 0 };
  let cacheMousePos = { x: 0, y: 0 };
  let pointerType = "mouse";
  let pointerStart = null;
  let imageTrail = null;
  let pendingTapPosition = null;

  window.addEventListener("pointermove", (ev) => {
    mousePos = getMousePos(ev);
    pointerType = ev.pointerType || "mouse";
  }, { passive: true });

  contentEl.addEventListener("pointerdown", (ev) => {
    const position = getMousePos(ev);
    pointerStart = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
    pointerType = ev.pointerType || "mouse";
    mousePos = position;
    lastMousePos = position;
    cacheMousePos = position;

    if (ev.pointerType === "touch" && contentEl.setPointerCapture) {
      contentEl.setPointerCapture(ev.pointerId);
    }
  });

  window.addEventListener("pointerup", (ev) => {
    if (!pointerStart || pointerStart.id !== ev.pointerId) return;

    const start = pointerStart;
    pointerStart = null;
    const travel = MathUtils.distance(start.x, start.y, ev.clientX, ev.clientY);

    if (travel <= 12) {
      const position = getMousePos(ev);
      if (imageTrail) {
        imageTrail.showAt(position);
      } else {
        pendingTapPosition = position;
      }
    }
  });

  window.addEventListener("pointercancel", () => {
    pointerStart = null;
  });

  const getMouseDistance = () =>
    MathUtils.distance(mousePos.x, mousePos.y, lastMousePos.x, lastMousePos.y);

  class Image {
    constructor(el) {
      this.DOM = { el: el };
      this.defaultStyle = {
        scale: 1,
        x: 0,
        y: 0,
        opacity: 0,
      };
      this.getRect();
    }

    getRect() {
      this.rect = this.DOM.el.getBoundingClientRect();
    }

    isActive() {
      return TweenMax.isTweening(this.DOM.el) || this.DOM.el.style.opacity != 0;
    }
  }

  class ImageTrail {
    constructor() {
      this.DOM = { content: document.querySelector(".content") };
      this.images = [];
      [...this.DOM.content.querySelectorAll("img")].forEach((img) =>
        this.images.push(new Image(img))
      );
      this.imagesTotal = this.images.length;
      this.imgPosition = 0;
      this.zIndexVal = 1;
      this.threshold = 120;
      requestAnimationFrame(() => this.render());
    }

    render() {
      let distance = getMouseDistance();
      cacheMousePos.x = MathUtils.lerp(
        cacheMousePos.x || mousePos.x,
        mousePos.x,
        0.1
      );
      cacheMousePos.y = MathUtils.lerp(
        cacheMousePos.y || mousePos.y,
        mousePos.y,
        0.1
      );

      const movementThreshold = pointerType === "touch" ? 42 : this.threshold;
      if (distance > movementThreshold) {
        this.showNextImage();
        this.advanceImage();

        lastMousePos = mousePos;
      }

      let isIdle = true;
      for (let img of this.images) {
        if (img.isActive()) {
          isIdle = false;
          break;
        }
      }
      if (isIdle && this.zIndexVal !== 1) {
        this.zIndexVal = 1;
      }

      requestAnimationFrame(() => this.render());
    }

    showAt(position) {
      mousePos = position;
      lastMousePos = position;
      cacheMousePos = position;
      this.showNextImage();
      this.advanceImage();
    }

    advanceImage() {
      this.zIndexVal += 1;
      this.imgPosition =
        this.imgPosition < this.imagesTotal - 1 ? this.imgPosition + 1 : 0;
    }

    showNextImage() {
      const img = this.images[this.imgPosition];
      TweenMax.killTweensOf(img.DOM.el);

      new TimelineMax()
        .set(
          img.DOM.el,
          {
            startAt: { opacity: 0, scale: 1 },
            opacity: 1,
            scale: 1,
            zIndex: this.zIndexVal,
            x: cacheMousePos.x - img.rect.width / 2,
            y: cacheMousePos.y - img.rect.height / 2,
          },
          0
        )
        .to(
          img.DOM.el,
          0.9,
          {
            ease: Expo.easeOut,
            x: mousePos.x - img.rect.width / 2,
            y: mousePos.y - img.rect.height / 2,
          },
          0
        )
        .to(
          img.DOM.el,
          1,
          {
            ease: Power1.easeOut,
            opacity: 0,
          },
          0.4
        )
        .to(
          img.DOM.el,
          1,
          {
            ease: Quint.easeOut,
            scale: 0.2,
          },
          0.4
        );
    }
  }

  const preloadImages = () => {
    return new Promise((resolve, reject) => {
      imagesLoaded(document.querySelectorAll(".content__img"), resolve);
    });
  };

  preloadImages().then(() => {
    imageTrail = new ImageTrail();
    if (pendingTapPosition) {
      imageTrail.showAt(pendingTapPosition);
      pendingTapPosition = null;
    }
  });
}

var documentTitle = document.title + " ― ";

(function titleMarquee() {
  document.title = documentTitle =
    documentTitle.substring(1) + documentTitle.substring(0, 1);
  setTimeout(titleMarquee, 300);
})();

// const cv = document.querySelector(".cv");

// gsap.fromTo(
//   cv,
//   { opacity: 0 },
//   { opacity: 1, duration: 0.5, delay: 2, ease: "expo.out" }
// );

// cv.addEventListener("mouseover", () => {
//   cv.innerHTML = "Open";
// });

// cv.addEventListener("mouseout", () => {
//   cv.innerHTML = "CV";
// });

// cv.addEventListener("click", () => {
//   window.open("assets/cv.pdf", "_blank");
// });

const audio = document.getElementById("bg-music");
let audioStartPromise = null;

function startAudioFromGesture() {
  if (!audio || !audio.paused || audioStartPromise) return;

  audioStartPromise = audio.play()
    .catch((error) => {
      console.warn("Audio belum bisa diputar:", error);
    })
    .finally(() => {
      audioStartPromise = null;
    });
}

// Android may begin with a swipe; either gesture can unlock audio playback.
window.addEventListener("pointerdown", startAudioFromGesture, { passive: true });
window.addEventListener("click", startAudioFromGesture);
