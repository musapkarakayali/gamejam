import React, { useEffect, useRef } from "react";
export function Landscape() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    let seed = 13;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rect = (
      x: number,
      y: number,
      w: number,
      h: number,
      color: string,
    ) => {
      c.fillStyle = color;
      c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
    };
    const sky = c.createLinearGradient(0, 0, 0, 112);
    ["#4335b4", "#9156ed", "#ef85ca", "#ffbf95", "#8658d5"].forEach((v, i) =>
      sky.addColorStop(i / 4, v),
    );
    c.fillStyle = sky;
    c.fillRect(0, 0, 480, 112);
    for (let i = 0; i < 130; i++) {
      let x = r() * 480,
        y = r() * 59;
      rect(x, y, 1, 1, "#fff9");
      if (i % 14 === 0) {
        rect(x - 1, y, 3, 1, "white");
        rect(x, y - 1, 1, 3, "white");
      }
    }
    for (let i = -24; i <= 24; i++) {
      let w = Math.sqrt(576 - i * i);
      rect(323 - w, i + 48, 2 * w, 1, i < 4 ? "#fff5cc" : "#ffdaa6");
    }
    for (let i = 0; i < 25; i++) {
      let x = r() * 480,
        y = 25 + r() * 45;
      for (let j = 0; j < 10; j++)
        rect(x + r() * 33, y - r() * 4, 6 + r() * 23, 1 + r() * 3, "#ffa5cd66");
    }
    for (let i = 0; i < 3; i++)
      for (let x = 0; x < 480; x++) {
        let y =
          62 +
          i * 11 +
          Math.sin(x * 0.053 + i * 2) * 8 +
          Math.sin(x * 0.13 + i) * 4 +
          r() * 2;
        rect(x, y, 1, 80, ["#aa5bcc", "#7445bd", "#4b3297"][i]);
        if (i === 2 && r() > 0.6) rect(x, y - r() * 5, 1, 7, "#4b3297");
      }
    const dark = "#201857",
      lit = "#6942b1";
    function pine(x: number, y: number, h: number, col: string) {
      rect(x, y - h, 1, h, col);
      for (let i = 2; i < h * 0.9; i++) {
        const a = (((i % 6) + i * 0.35) * h) / 76;
        rect(x - a, y - h + i, a * 2 + 1, 1, col);
      }
    }
    for (let x = 332; x < 480; x++) {
      let y = 72 + Math.abs(x - 384) * 0.65 + Math.sin(x * 0.28) * 2 + r() * 3;
      rect(x, y, 1, 65, dark);
      if (r() > 0.67) rect(x, y + 4, 1, r() * 22, "#35277a");
    }
    function tower(x: number, y: number, w: number, h: number) {
      rect(x - w / 2, y, w, h, dark);
      rect(x - w / 2, y, w * 0.32, h, lit);
      for (let i = 0; i < w * 1.65; i++) {
        let a = i * 0.38;
        rect(x - a, y - w * 1.65 + i, a * 2 + 1, 1, dark);
        rect(x - a, y - w * 1.65 + i, a * 0.65, 1, "#553199");
      }
      rect(x - w / 2 - 1, y, w + 3, 2, dark);
      for (let i = 5; i < h - 4; i += 7) rect(x, y + i, 1, 3, "#ffc594");
    }
    tower(384, 38, 12, 41);
    rect(384, 9, 1, 14, dark);
    rect(385, 9, 9, 4, "#ff779f");
    rect(392, 10, 5, 4, "#ff779f");
    tower(372, 49, 9, 28);
    tower(394, 48, 10, 32);
    rect(360, 61, 46, 18, dark);
    for (let x = 360; x < 406; x += 4) rect(x, 59, 2, 4, dark);
    tower(361, 58, 8, 24);
    tower(405, 57, 8, 28);
    tower(380, 57, 10, 20);
    for (let i = 0; i < 16; i++) pine(411 + r() * 55, 99, 18 + r() * 29, dark);
    for (let x = 0; x < 480; x++) {
      let y = 108 - 19 * Math.cos((x - 230) * 0.04) + r() * 2;
      rect(x, y, 1, 48, "#181546");
      if (r() > 0.79) pine(x, y + 3, r() * 31 + 8, "#181546");
    }
    for (let i = 0; i < 4; i++) {
      let x = 277 + i * 8,
        y = 46 + Math.sin(i * 3) * 3;
      rect(x, y, 2, 1, dark);
      rect(x + 2, y + 1, 1, 1, dark);
      rect(x + 3, y, 2, 1, dark);
    }
  }, []);
  return <canvas aria-hidden ref={ref} width="480" height="112" />;
}
