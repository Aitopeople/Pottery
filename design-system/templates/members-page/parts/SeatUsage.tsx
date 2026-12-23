import { Button } from "@/components/ui/button";
import { Meter } from "@/components/ui/meter";
import { useFormat } from "@/components/ui/pottery-provider";

export interface SeatUsageProps {
  /** Members plus invitations not yet accepted. */
  used: number;
  limit: number;
  /** Leads to where seats are bought (the billing page). Without it there is no button. */
  onManageSeats?: () => void;
}

const seats = { en: { one: "seat", other: "seats" }, ko: { noun: "좌석", counter: "석" } };

/**
 * How many of the plan's seats are taken, in numbers and words, and the way to more. Near the limit and at it
 * the meter says so in words beside the numbers; what happens at the limit (an invitation cannot go out) is
 * this part's sentence, not the meter's.
 */
export function SeatUsage({ used, limit, onManageSeats }: SeatUsageProps) {
  const f = useFormat();
  const left = Math.max(0, limit - used);
  return (
    <div className="flex flex-col gap-sm rounded-lg bg-surface-subtle p-md md:flex-row md:items-center md:justify-between">
      <div className="flex w-full flex-col gap-2xs md:max-w-(--container-md)">
        <Meter
          label={f.text({ en: "Seats", ko: "좌석" })}
          value={used}
          max={limit}
          warnAt={0.8}
          valueLabel={(value, max) => f.text({ en: `${value} of ${max} used`, ko: `${max}석 중 ${value}석 사용` })}
          // At the limit the meter's "near" says full: nothing more fits, though nothing is over yet.
          labels={
            left === 0
              ? f.text({ en: { near: "Full", over: "Over the limit" }, ko: { near: "다 찼어요", over: "한도를 넘었어요" } })
              : undefined
          }
        />
        <p className="text-label-sm text-fg-subtle break-keep">
          {left === 0
            ? f.text({ en: "No seats left: new invitations can't go out until a seat is free.", ko: "남은 좌석이 없어요. 좌석이 비어야 새 초대를 보낼 수 있어요." })
            : f.text({
                en: `${f.count(left, seats)} left. Invitations not yet accepted hold a seat.`,
                ko: `${left}석 남았어요. 아직 수락하지 않은 초대도 좌석을 차지해요.`,
              })}
        </p>
      </div>
      {onManageSeats && (
        <Button variant="secondary" size="sm" onClick={onManageSeats}>
          {f.text({ en: "Add seats", ko: "좌석 늘리기" })}
        </Button>
      )}
    </div>
  );
}
