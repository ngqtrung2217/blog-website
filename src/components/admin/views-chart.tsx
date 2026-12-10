const NUMBER = new Intl.NumberFormat("vi-VN");
const COMPACT = new Intl.NumberFormat("vi-VN", { notation: "compact" });
const SHORT_DATE = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
});
const FULL_DATE = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const MONTH_LABEL = new Intl.DateTimeFormat("vi-VN", {
  month: "2-digit",
  year: "2-digit",
});

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00`);
}

function niceMax(value: number): number {
  if (value <= 5) return 5;
  const power = Math.pow(10, Math.floor(Math.log10(value)));
  const normalized = value / power;
  const step =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return step * power;
}

function barPath(
  x: number,
  y: number,
  width: number,
  height: number,
  baseline: number,
  radius = 4,
): string {
  if (height <= 0.5) return "";
  const r = Math.min(radius, width / 2, height);
  return [
    `M${x},${baseline}`,
    `L${x},${y + r}`,
    `Q${x},${y} ${x + r},${y}`,
    `L${x + width - r},${y}`,
    `Q${x + width},${y} ${x + width},${y + r}`,
    `L${x + width},${baseline}`,
    "Z",
  ].join(" ");
}

export function ViewsChart({
  data,
  periodLabel,
  granularity = "day",
}: {
  data: { date: string; count: number }[];
  periodLabel: string;
  granularity?: "day" | "month";
}) {
  const width = 760;
  const height = 230;
  const pad = { top: 26, right: 10, bottom: 30, left: 44 };
  const plotWidth = width - pad.left - pad.right;
  const plotHeight = height - pad.top - pad.bottom;
  const baseline = pad.top + plotHeight;

  const counts = data.map((point) => point.count);
  const max = Math.max(1, ...counts);
  const top = niceMax(max);
  const slot = plotWidth / Math.max(1, data.length);
  const barWidth = Math.max(6, Math.min(28, slot * 0.55));
  const tickY = top / 4;

  let maxIndex = 0;
  counts.forEach((count, index) => {
    if (count > counts[maxIndex]) maxIndex = index;
  });

  const tickEvery = Math.max(1, Math.ceil(data.length / 4));

  return (
    <figure className="min-w-0">
      <figcaption className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Lượt xem {periodLabel}</h2>
          <p className="mt-0.5 text-xs text-muted">
            Tổng lượt xem trang bài viết theo{" "}
            {granularity === "month" ? "tháng" : "ngày"}, cả hai ngôn ngữ.
          </p>
        </div>
        <span className="font-mono text-[11px] text-muted">
          {NUMBER.format(counts.reduce((sum, value) => sum + value, 0))} lượt
        </span>
      </figcaption>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[560px]"
          role="img"
          aria-label={`Biểu đồ cột lượt xem ${periodLabel}`}
        >
          {/* Recessive gridlines */}
          {[0, 1, 2, 3, 4].map((step) => {
            const value = top - step * tickY;
            const y = pad.top + (plotHeight * step) / 4;
            return (
              <g key={step}>
                <line
                  x1={pad.left}
                  x2={width - pad.right}
                  y1={y}
                  y2={y}
                  stroke="#e4e4e7"
                  strokeWidth={1}
                  strokeDasharray={step === 4 ? undefined : "3 5"}
                />
                <text
                  x={pad.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize={10}
                  fill="#71717a"
                  fontFamily="ui-monospace, monospace"
                >
                  {COMPACT.format(value)}
                </text>
              </g>
            );
          })}

          {data.map((point, index) => {
            const x =
              pad.left + index * slot + (slot - barWidth) / 2;
            const y = baseline - (point.count / top) * plotHeight;
            const isMax = index === maxIndex && point.count > 0;

            return (
              <g key={point.date} className="group">
                <title>
                  {(granularity === "month"
                    ? MONTH_LABEL
                    : FULL_DATE
                  ).format(toDate(point.date))}
                  : {NUMBER.format(point.count)} lượt xem
                </title>
                <path
                  d={barPath(
                    x,
                    y,
                    barWidth,
                    baseline - y,
                    baseline,
                  )}
                  fill="#4f46e5"
                  className="transition-opacity group-hover:opacity-75"
                />
                {isMax && (
                  <text
                    x={x + barWidth / 2}
                    y={y - 6}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={600}
                    fill="#18181b"
                    fontFamily="ui-monospace, monospace"
                  >
                    {NUMBER.format(point.count)}
                  </text>
                )}
                {(index % tickEvery === 0 || index === data.length - 1) && (
                  <text
                    x={x + barWidth / 2}
                    y={height - 8}
                    textAnchor="middle"
                    fontSize={10}
                    fill="#71717a"
                    fontFamily="ui-monospace, monospace"
                  >
                    {(granularity === "month"
                      ? MONTH_LABEL
                      : SHORT_DATE
                    ).format(toDate(point.date))}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <details className="mt-3">
        <summary className="cursor-pointer text-xs text-muted hover:text-foreground">
          Xem dạng bảng
        </summary>
        <table className="mt-2 w-full text-left text-xs">
          <thead>
            <tr className="text-muted">
              <th className="py-1 font-medium">
                {granularity === "month" ? "Tháng" : "Ngày"}
              </th>
              <th className="py-1 text-right font-medium">Lượt xem</th>
            </tr>
          </thead>
          <tbody>
            {data.map((point) => (
              <tr key={point.date} className="border-t border-border">
                <td className="py-1 font-mono">
                  {(granularity === "month"
                    ? MONTH_LABEL
                    : FULL_DATE
                  ).format(toDate(point.date))}
                </td>
                <td className="py-1 text-right font-mono tabular-nums">
                  {NUMBER.format(point.count)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
