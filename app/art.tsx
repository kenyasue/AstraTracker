import { useEffect, useRef } from "react";
export function Cover({ id = 0 }: { id?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    let s = 132 + id * 173;
    const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const rect = (
      x: number,
      y: number,
      w: number,
      h: number,
      color: string,
    ) => {
      c.fillStyle = color;
      c.fillRect(Math.floor(x), Math.floor(y), w, h);
    };
    const bg = c.createLinearGradient(0, 0, 0, 96);
    ["#100f3a", "#322181", "#7f44d5", "#fd89bd", "#4933a1", "#141535"].forEach(
      (v, i) => bg.addColorStop(i * 0.2, v),
    );
    c.fillStyle = bg;
    c.fillRect(0, 0, 96, 96);
    for (let i = 0; i < 130; i++) {
      const x = rand() * 96,
        y = rand() * 52;
      rect(x, y, 1, 1, "#eedbff99");
      if (i % 20 === 0) {
        rect(x - 1, y, 3, 1, "#fff");
        rect(x, y - 2, 1, 5, "#fff");
      }
    }
    for (let i = 0; i < 15; i++)
      rect(
        56 - i,
        8 + i * 0.72,
        2,
        1,
        "rgba(188,234,255," + (1 - i / 15) + ")",
      );
    for (let y = -13; y <= 13; y++) {
      const w = Math.round(Math.sqrt(175 - y * y));
      rect(57 - w, 38 + y, w * 2, 1, y < 0 ? "#fff5dc" : "#ffe1d4");
    }
    for (let i = 0; i < 32; i++)
      rect(rand() * 96, 37 + rand() * 19, 3 + ~~(rand() * 25), 1, "#ffb7d57a");
    for (let l = 0; l < 3; l++) {
      let noise = 0;
      for (let x = 0; x < 96; x++) {
        noise = noise * 0.8 + rand() * 4 - 2;
        const y = Math.floor(
          48 +
            6 * l -
            7 * Math.sin(x / 8 + l * 2) -
            Math.abs(50 - x) * 0.2 +
            noise,
        );
        rect(x, y, 1, 65 - y, ["#9251be", "#523493", "#25205e"][l]);
        if (l === 1) rect(x, y, 1, 1, "#ce83e7");
      }
    }
    for (let y = 65; y < 96; y++)
      for (let i = 0; i < 30; i++) {
        const x = rand() * 96;
        rect(
          x,
          y,
          1 + ~~(rand() * 8),
          1,
          Math.abs(x - 54) < rand() * 19 ? "#ffaadb" : "#9271fb88",
        );
      }
    for (let x = 0; x < 96; x++) {
      const y =
        95 - Math.floor(Math.max(0, 31 - x, x - 71) * 0.73 + rand() * 3);
      rect(x, y, 1, 96 - y, "#0e1030");
      if (rand() < 0.4 && (x < 25 || x > 76)) {
        const h = 3 + ~~(rand() * 24);
        for (let k = 0; k < h; k++) {
          const w = ~~(k * 0.19 * rand());
          rect(x - w, y - h + k, 1 + 2 * w, 1, "#0e1030");
        }
      }
    }
  }, [id]);
  return (
    <canvas
      className="cover"
      style={{
        filter: "hue-rotate(" + [0, 155, 300, 65, 215][id % 5] + "deg)",
      }}
      width="96"
      height="96"
      ref={ref}
    />
  );
}
export function Wave({
  data,
  color = "#51deca",
}: {
  data?: Float32Array;
  color?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.clearRect(0, 0, 600, 100);
    if (!data) return;
    c.fillStyle = color;
    for (let i = 0; i < 600; i++) {
      let hi = 0,
        lo = 0;
      for (
        let j = Math.floor((i * data.length) / 600);
        j < ((i + 1) * data.length) / 600;
        j++
      ) {
        hi = Math.max(hi, data[j]);
        lo = Math.min(lo, data[j]);
      }
      c.fillRect(i, 50 - hi * 47, 1, 1 + (hi - lo) * 47);
    }
  }, [data, color]);
  return <canvas className="wave" ref={ref} width="600" height="100" />;
}
