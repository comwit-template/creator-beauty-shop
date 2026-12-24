"use client";
import { useState } from "react";
import { CalendarPlus, Copy, Trash2 } from "lucide-react";
import { Button } from "@/lib/components/ui/button";
import { DatePicker } from "@/lib/components/ui/date-picker";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import { TimePicker } from "@/lib/components/ui/time-picker";
import type { ProductInput, RoundInput } from "@/lib/commerce";
import { addDays, fromKst, kstDay, kstTime } from "@/lib/kst";

type Rounds = NonNullable<ProductInput["rounds"]>;
/** 시각이 아직 비어 있으면 기본 시각을 쓴다. 여는 시각은 오전 10시, 마감은 밤 11시 59분이다. */
const DEFAULT_TIME = { opensAt: "10:00", closesAt: "23:59" };

/**
 * 공동구매 일정. 날짜와 시각은 모두 한국 시간이고, 그 시각이 되면 저절로 열리고 닫힌다.
 * 일정이 하나도 없으면 늘 파는 상품이 된다.
 */
export function RoundEditor({
  rounds,
  waiting,
  onChange,
  onCopyPhones,
}: {
  rounds: Rounds;
  /** 다음에 열 때 알려 달라고 신청한 사람 수. */
  waiting?: number;
  onChange(rounds: Rounds): void;
  onCopyPhones?(): void;
}) {
  const [today] = useState(() => kstDay(new Date()));
  const update = (index: number, patch: Partial<RoundInput>) =>
    onChange(
      rounds.map((round, i) =>
        i === index ? ({ ...round, ...patch } as Rounds[number]) : round,
      ),
    );
  const moment = (
    index: number,
    key: "opensAt" | "closesAt",
    day: string,
    time: string,
  ) => {
    if (day)
      update(index, {
        [key]: fromKst(day, time || DEFAULT_TIME[key]).toISOString(),
      });
  };
  function add() {
    const last = rounds
      .map((round) => kstDay(new Date(round.closesAt)))
      .toSorted()
      .at(-1);
    const opens = addDays(last && last > today ? last : today, 1);
    onChange([
      ...rounds,
      {
        opensAt: fromKst(opens, DEFAULT_TIME.opensAt).toISOString(),
        closesAt: fromKst(
          addDays(opens, 4),
          DEFAULT_TIME.closesAt,
        ).toISOString(),
        shipsOn: addDays(opens, 8),
        customerLimit: null,
        totalLimit: null,
      },
    ]);
  }
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-title-lg">공동구매 일정</h2>
        <div className="flex items-center gap-2">
          {waiting ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onCopyPhones}
            >
              <Copy /> 알림 신청 {waiting}명
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={rounds.length >= 60}
            onClick={add}
          >
            <CalendarPlus /> 일정 추가
          </Button>
        </div>
      </div>
      {rounds.length === 0 && (
        <p className="text-body-sm text-muted-foreground">
          일정이 없으면 늘 파는 상품이에요.
        </p>
      )}
      {rounds.map((round, index) => {
        const name = `일정 ${index + 1}`;
        return (
          <div
            key={round.id ?? index}
            role="group"
            aria-label={name}
            className="grid gap-3 border border-border p-3 sm:grid-cols-2"
          >
            {(
              [
                ["opensAt", "여는 날"],
                ["closesAt", "마감하는 날"],
              ] as const
            ).map(([key, label]) => {
              const date = new Date(round[key]);
              const day = kstDay(date);
              const time = kstTime(date);
              return (
                <TextField key={key} label={label}>
                  <div className="grid grid-cols-[1.4fr_1fr] gap-2">
                    <DatePicker
                      value={day}
                      onChange={(value) => moment(index, key, value, time)}
                      triggerProps={{ "aria-label": `${name} ${label}` }}
                    />
                    <TimePicker
                      value={time}
                      onChange={(value) => moment(index, key, day, value)}
                    />
                  </div>
                </TextField>
              );
            })}
            <TextField label="보내는 날">
              <DatePicker
                value={round.shipsOn}
                min={kstDay(new Date(round.closesAt))}
                onChange={(shipsOn) => shipsOn && update(index, { shipsOn })}
                triggerProps={{ "aria-label": `${name} 보내는 날` }}
              />
            </TextField>
            <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
              {(
                [
                  ["customerLimit", "한 사람 최대", 99],
                  ["totalLimit", "전체 수량", 1_000_000],
                ] as const
              ).map(([key, label, max]) => (
                <TextField key={key} label={label}>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={max}
                    placeholder="제한 없음"
                    value={round[key] ?? ""}
                    onChange={(event) =>
                      update(index, {
                        [key]: event.target.value
                          ? Number(event.target.value)
                          : null,
                      })
                    }
                  />
                </TextField>
              ))}
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={`${name} 지우기`}
                onClick={() => onChange(rounds.filter((_, i) => i !== index))}
              >
                <Trash2 />
              </Button>
            </div>
          </div>
        );
      })}
    </section>
  );
}
