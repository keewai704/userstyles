// ==UserScript==
// @name           Cinematic Glow
// @description    Spread YouTube's cinematic lighting behind Zen's sidebar and toolbars
// @include        chrome://browser/content/browser.xhtml
// ==/UserScript==

(() => {
  const ACTOR = "CinematicGlow";
  const BASE = "chrome://sine/content/cinematic-glow/";
  const SAMPLE = { width: 48, height: 27 };
  const DOWNSCALE = 4;
  const SPREAD = 1.3;
  const PLAYING_DELAY = 66;
  const PAUSED_DELAY = 400;
  const IDLE_DELAY = 1000;

  try {
    ChromeUtils.registerWindowActor(ACTOR, {
      parent: { esModuleURI: BASE + "CinematicGlowParent.sys.mjs" },
      child: { esModuleURI: BASE + "CinematicGlowChild.sys.mjs" },
      matches: ["*://www.youtube.com/*"],
      messageManagerGroups: ["browsers"],
      safeForUntrustedWebProcess: true,
    });
  } catch (error) {
    if (error.name !== "NotSupportedError") console.error("[cinematic-glow]", error);
  }

  const start = () => {
    const host = document.getElementById("browser");
    if (!host || document.getElementById("cinematic-glow")) return;

    const XHTML = "http://www.w3.org/1999/xhtml";
    const canvas = document.createElementNS(XHTML, "canvas");
    canvas.id = "cinematic-glow";
    const anchor = document.getElementById("zen-browser-background");
    host.insertBefore(canvas, anchor ? anchor.nextSibling : host.firstChild);
    const context = canvas.getContext("2d");

    const sample = document.createElementNS(XHTML, "canvas");
    sample.width = SAMPLE.width;
    sample.height = SAMPLE.height;
    const sampleContext = sample.getContext("2d");

    let timer = 0;
    let lastRect = null;
    let stopped = false;

    const resize = () => {
      const width = Math.max(1, Math.ceil(window.innerWidth / DOWNSCALE));
      const height = Math.max(1, Math.ceil(window.innerHeight / DOWNSCALE));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        lastRect = null;
      }
    };

    const hide = () => {
      canvas.classList.remove("active");
      lastRect = null;
    };

    const valid = (frame) =>
      frame?.width === SAMPLE.width &&
      frame.height === SAMPLE.height &&
      Object.prototype.toString.call(frame.pixels) === "[object Uint8ClampedArray]" &&
      frame.pixels.length === SAMPLE.width * SAMPLE.height * 4 &&
      ["x", "y", "width", "height"].every(
        (key) => Number.isFinite(frame.rect?.[key]) && Math.abs(frame.rect[key]) < 1e5
      ) &&
      frame.rect.width > 0 &&
      frame.rect.height > 0;

    const query = async () => {
      const browser = gBrowser.selectedBrowser;
      const global = browser?.browsingContext?.currentWindowGlobal;
      if (!global || document.hidden) return null;
      let actor;
      try {
        actor = global.getActor(ACTOR);
      } catch {
        return null;
      }
      const frame = await actor.sendQuery("frame", SAMPLE);
      return valid(frame) ? { frame, browser } : null;
    };

    const draw = ({ frame, browser }) => {
      resize();
      sampleContext.putImageData(new ImageData(new Uint8ClampedArray(frame.pixels), frame.width, frame.height), 0, 0);

      const box = browser.getBoundingClientRect();
      const zoom = browser.fullZoom || 1;
      const width = (frame.rect.width * zoom * SPREAD) / DOWNSCALE;
      const height = (frame.rect.height * zoom * SPREAD) / DOWNSCALE;
      const x = (box.x + (frame.rect.x + frame.rect.width / 2) * zoom) / DOWNSCALE - width / 2;
      const y = (box.y + (frame.rect.y + frame.rect.height / 2) * zoom) / DOWNSCALE - height / 2;
      const rect = [x, y, width, height].map(Math.round).join();

      context.filter = "blur(8px)";
      context.imageSmoothingQuality = "high";
      if (rect !== lastRect) {
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.globalAlpha = 1;
        lastRect = rect;
      } else {
        context.globalAlpha = 0.35;
      }
      context.drawImage(sample, x, y, width, height);
      canvas.classList.add("active");
    };

    const tick = async () => {
      if (stopped) return;
      let delay = IDLE_DELAY;
      try {
        const result = await query();
        if (result) {
          draw(result);
          delay = result.frame.playing === true ? PLAYING_DELAY : PAUSED_DELAY;
        } else {
          hide();
        }
      } catch {
        hide();
      }
      if (!stopped) timer = setTimeout(tick, delay);
    };

    const kick = () => {
      clearTimeout(timer);
      timer = setTimeout(tick, 50);
    };

    gBrowser.tabContainer.addEventListener("TabSelect", kick);
    window.addEventListener("resize", kick);
    window.addEventListener(
      "unload",
      () => {
        stopped = true;
        clearTimeout(timer);
      },
      { once: true }
    );
    tick();
  };

  if (window.gBrowserInit?.delayedStartupFinished) {
    start();
  } else {
    const observer = (subject, topic) => {
      if (topic === "browser-delayed-startup-finished" && subject === window) {
        Services.obs.removeObserver(observer, topic);
        start();
      }
    };
    Services.obs.addObserver(observer, "browser-delayed-startup-finished");
  }
})();
