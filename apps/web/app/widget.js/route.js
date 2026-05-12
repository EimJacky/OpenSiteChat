import { NextResponse } from "next/server";

export function GET(request) {
  const origin = request.nextUrl.origin;
  const source = `
(() => {
  if (window.OpenSiteChat && window.OpenSiteChat.mount) {
    return;
  }

  const script = document.currentScript;
  const dataset = script ? script.dataset : {};
  const baseUrl = (dataset && dataset.baseUrl) || ${JSON.stringify(origin)};
  const position = (dataset && dataset.position) || "right";
  const title = (dataset && dataset.title) || "AI Assistant";
  const initialOpen = (dataset && dataset.open) === "true";
  const primaryColor = (dataset && dataset.color) || "#4f46e5";
  let docked = false;
  let fullscreen = false;

  const root = document.createElement("div");
  root.id = "opensitechat-root";
  document.body.appendChild(root);

  const panel = document.createElement("div");
  const iframe = document.createElement("iframe");
  const launcher = document.createElement("button");
  const caption = document.createElement("div");
  const launcherIcon = document.createElement("span");
  const launcherDotOne = document.createElement("span");
  const launcherDotTwo = document.createElement("span");
  const launcherDotThree = document.createElement("span");

  const side = position === "left" ? "left" : "right";

  Object.assign(root.style, {
    position: "fixed",
    inset: "0",
    pointerEvents: "none",
    zIndex: "2147483000"
  });

  Object.assign(panel.style, {
    position: "fixed",
    bottom: "92px",
    [side]: "24px",
    width: "min(460px, calc(100vw - 24px))",
    height: "min(704px, calc(100vh - 116px))",
    borderRadius: "22px",
    overflow: "hidden",
    background: "rgba(255,255,255,0.92)",
    boxShadow: "0 32px 80px rgba(15, 23, 42, 0.28)",
    border: "1px solid rgba(148,163,184,0.20)",
    opacity: initialOpen ? "1" : "0",
    transform: initialOpen ? "translateY(0) scale(1)" : "translateY(24px) scale(0.98)",
    transformOrigin: side === "right" ? "bottom right" : "bottom left",
    transition: "opacity 180ms ease, transform 180ms ease",
    pointerEvents: initialOpen ? "auto" : "none",
    backdropFilter: "blur(14px)"
  });

  iframe.src = baseUrl.replace(/\\/$/, "") + "/widget?embed=1";
  iframe.title = title;
  Object.assign(iframe.style, {
    width: "100%",
    height: "100%",
    border: "0",
    display: "block",
    background: "transparent"
  });

  Object.assign(launcher.style, {
    position: "fixed",
    bottom: "24px",
    [side]: "24px",
    width: "60px",
    height: "60px",
    borderRadius: "999px",
    border: "none",
    background: "linear-gradient(135deg, " + primaryColor + " 0%, #3b82f6 55%, #f472b6 100%)",
    color: "#fff",
    cursor: "pointer",
    boxShadow: "0 20px 40px rgba(79, 70, 229, 0.32)",
    pointerEvents: "auto",
    display: "grid",
    placeItems: "center",
    transition: "transform 160ms ease, box-shadow 160ms ease"
  });
  launcher.type = "button";
  launcher.setAttribute("aria-label", "Open chat");

  Object.assign(launcherIcon.style, {
    width: "30px",
    height: "22px",
    border: "2px solid rgba(255,255,255,0.92)",
    borderRadius: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "3px",
    position: "relative"
  });

  [launcherDotOne, launcherDotTwo, launcherDotThree].forEach((dot) => {
    Object.assign(dot.style, {
      width: "4px",
      height: "4px",
      borderRadius: "999px",
      background: "#fff",
      display: "block"
    });
    launcherIcon.appendChild(dot);
  });

  launcher.addEventListener("mouseenter", () => {
    launcher.style.transform = "translateY(-2px)";
    launcher.style.boxShadow = "0 24px 48px rgba(79, 70, 229, 0.38)";
  });

  launcher.addEventListener("mouseleave", () => {
    launcher.style.transform = "translateY(0)";
    launcher.style.boxShadow = "0 20px 40px rgba(79, 70, 229, 0.32)";
  });

  Object.assign(caption.style, {
    position: "fixed",
    bottom: "90px",
    [side]: "24px",
    fontFamily: "Arial, sans-serif",
    fontSize: "12px",
    color: "#475569",
    background: "rgba(255,255,255,0.9)",
    border: "1px solid rgba(148,163,184,0.18)",
    borderRadius: "999px",
    padding: "8px 10px",
    boxShadow: "0 10px 24px rgba(15,23,42,0.08)",
    pointerEvents: "none",
    opacity: initialOpen ? "0" : "1",
    transition: "opacity 160ms ease"
  });
  caption.textContent = title;

  function setOpen(isOpen) {
    panel.style.opacity = isOpen ? "1" : "0";
    panel.style.transform = isOpen ? "translateY(0) scale(1)" : "translateY(24px) scale(0.98)";
    panel.style.pointerEvents = isOpen ? "auto" : "none";
    caption.style.opacity = isOpen ? "0" : "1";
    launcher.setAttribute("aria-label", isOpen ? "Close chat" : "Open chat");
    launcherIcon.style.borderRadius = isOpen ? "999px" : "10px";
    launcherDotOne.style.transform = isOpen ? "translateX(7px) rotate(45deg)" : "none";
    launcherDotOne.style.width = isOpen ? "16px" : "4px";
    launcherDotOne.style.height = isOpen ? "2px" : "4px";
    launcherDotTwo.style.opacity = isOpen ? "0" : "1";
    launcherDotThree.style.transform = isOpen ? "translateX(-7px) rotate(-45deg)" : "none";
    launcherDotThree.style.width = isOpen ? "16px" : "4px";
    launcherDotThree.style.height = isOpen ? "2px" : "4px";
  }

  function applyWindowMode() {
    if (fullscreen) {
      Object.assign(panel.style, {
        inset: "16px",
        width: "auto",
        height: "auto",
        bottom: "16px",
        right: "16px",
        left: "16px",
        borderRadius: "18px",
        transformOrigin: "center"
      });
      return;
    }

    if (docked) {
      Object.assign(panel.style, {
        top: "0",
        bottom: "0",
        [side]: "0",
        width: "min(460px, 100vw)",
        height: "100vh",
        borderRadius: "0",
        transformOrigin: side === "right" ? "right center" : "left center"
      });
      if (side === "right") {
        panel.style.left = "auto";
      } else {
        panel.style.right = "auto";
      }
      return;
    }

    Object.assign(panel.style, {
      top: "auto",
      bottom: "92px",
      [side]: "24px",
      width: "min(460px, calc(100vw - 24px))",
      height: "min(704px, calc(100vh - 116px))",
      borderRadius: "22px",
      transformOrigin: side === "right" ? "bottom right" : "bottom left"
    });
    if (side === "right") {
      panel.style.left = "auto";
    } else {
      panel.style.right = "auto";
    }
  }

  function syncWindowModeToIframe() {
    try {
      iframe.contentWindow && iframe.contentWindow.postMessage(
        {
          source: "opensitechat-host",
          type: "window_mode",
          mode: fullscreen ? "fullscreen" : docked ? "docked" : "floating"
        },
        "*"
      );
    } catch {}
  }

  launcher.addEventListener("click", () => {
    const isOpen = panel.style.pointerEvents === "auto";
    setOpen(!isOpen);
  });

  window.addEventListener("message", (event) => {
    if (!event.data || event.data.source !== "opensitechat") {
      return;
    }

    if (event.data.action === "close") {
      setOpen(false);
      return;
    }

    if (event.data.action === "dock") {
      docked = !docked;
      fullscreen = false;
      applyWindowMode();
      syncWindowModeToIframe();
      setOpen(true);
      return;
    }

    if (event.data.action === "fullscreen") {
      fullscreen = !fullscreen;
      docked = false;
      applyWindowMode();
      syncWindowModeToIframe();
      setOpen(true);
    }
  });

  iframe.addEventListener("load", () => {
    syncWindowModeToIframe();
  });

  panel.appendChild(iframe);
  launcher.appendChild(launcherIcon);
  root.appendChild(panel);
  root.appendChild(caption);
  root.appendChild(launcher);

  window.OpenSiteChat = {
    open() {
      setOpen(true);
    },
    close() {
      setOpen(false);
    },
    mount() {
      return root;
    }
  };
})();
  `.trim();

  return new NextResponse(source, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
