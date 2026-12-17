import type { OrderTimeline as OrderTimelineData } from "@/lib/orders/refund-request";

const DT = new Intl.DateTimeFormat("ko-KR", {
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Seoul",
});

function fmt(at: string | null): string | null {
  if (!at) return null;
  const d = new Date(at);
  return Number.isFinite(d.getTime()) ? DT.format(d) : null;
}

/**
 * 주문 진행 타임라인 (UX P8) — 결제 완료 → 제작 시작 → 발송 → 배송 완료.
 * 데이터는 lib/orders/refund-request.ts buildOrderTimeline 이 정본. 모바일에서는 세로, 넓은 화면에서는 가로.
 */
export default function OrderTimeline({ timeline }: { timeline: OrderTimelineData }) {
  const items = [
    ...timeline.steps.map((s) => ({
      key: s.key as string,
      label: s.label,
      at: fmt(s.at),
      state: s.state,
      ended: false,
    })),
    ...(timeline.ended
      ? [
          {
            key: timeline.ended.kind as string,
            label: timeline.ended.label,
            at: fmt(timeline.ended.at),
            state: "current" as const,
            ended: true,
          },
        ]
      : []),
  ];

  return (
    <section className="mt-6 rounded-2xl border bg-card p-4 sm:p-5" aria-labelledby="order-timeline-title">
      <h2 id="order-timeline-title" className="text-sm font-semibold">
        진행 상황
      </h2>
      <ol className="mt-4 flex flex-col gap-4 sm:flex-row sm:gap-0">
        {items.map((item, i) => {
          const reached = item.state !== "upcoming";
          const dot = item.ended
            ? "border-rose-500 bg-rose-500"
            : item.state === "current"
              ? "border-primary bg-primary ring-4 ring-primary/20"
              : reached
                ? "border-primary bg-primary"
                : "border-muted-foreground/40 bg-background";
          const isLast = i === items.length - 1;
          return (
            <li
              key={item.key}
              className="relative flex min-w-0 gap-3 sm:flex-1 sm:flex-col sm:items-center sm:gap-2 sm:text-center"
              aria-current={item.state === "current" ? "step" : undefined}
            >
              {/* 연결선 — 모바일 세로, sm 이상 가로 */}
              {!isLast ? (
                <span
                  aria-hidden="true"
                  className={
                    "absolute left-[7px] top-5 h-[calc(100%+0.25rem)] w-0.5 sm:left-1/2 sm:top-[7px] sm:h-0.5 sm:w-full " +
                    (items[i + 1]?.state !== "upcoming" ? "bg-primary" : "bg-muted-foreground/25")
                  }
                />
              ) : null}
              <span
                aria-hidden="true"
                className={"relative z-10 mt-0.5 h-4 w-4 shrink-0 rounded-full border-2 sm:mt-0 " + dot}
              />
              <div className="min-w-0">
                <p
                  className={
                    "text-sm " +
                    (item.ended
                      ? "font-semibold text-rose-700 dark:text-rose-300"
                      : item.state === "current"
                        ? "font-semibold text-foreground"
                        : reached
                          ? "text-foreground"
                          : "text-muted-foreground")
                  }
                >
                  {item.label}
                  <span className="sr-only">
                    {item.state === "upcoming" ? " (예정)" : item.state === "current" ? " (현재 단계)" : " (완료)"}
                  </span>
                </p>
                <p className="text-xs tabular-nums text-muted-foreground">
                  {item.at ?? (reached ? "—" : "예정")}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
