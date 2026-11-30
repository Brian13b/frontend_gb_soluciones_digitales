import { useEffect, useMemo, useRef } from "react"
import { addDays, parseISO, hm, toMinutes, fromMinutes, DEFAULT_DURATION } from "../../utils/calendar"

const HOUR_H = 56 // px por hora
const DAY_NAMES = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"]
const COLS = "grid-cols-[3.5rem_repeat(7,minmax(0,1fr))]"

const PRIORITY_BLOCK = {
  alta: "bg-red-400/15 border-red-400/40",
  media: "bg-amber-400/15 border-amber-400/40",
  baja: "bg-sky-400/15 border-sky-400/40",
}

/** Reparte tareas que se pisan en carriles lado a lado. */
function layoutDay(items) {
  const sorted = items.slice().sort((a, b) => a.start - b.start || b.end - a.end)
  const out = []
  let cluster = []
  let clusterEnd = -1

  const flush = () => {
    if (!cluster.length) return
    const lanes = []
    cluster.forEach((it) => {
      let lane = lanes.findIndex((end) => end <= it.start)
      if (lane === -1) {
        lane = lanes.length
        lanes.push(0)
      }
      lanes[lane] = it.end
      it.lane = lane
    })
    cluster.forEach((it) => out.push({ ...it, lanes: lanes.length }))
    cluster = []
  }

  for (const it of sorted) {
    if (cluster.length && it.start >= clusterEnd) {
      flush()
      clusterEnd = -1
    }
    cluster.push(it)
    clusterEnd = Math.max(clusterEnd, it.end)
  }
  flush()
  return out
}

export default function WeekGrid({ weekStart, tasks, today, selected, projectById, onSelectDay, onSlotClick, onTaskClick, onTaskDrop }) {
  const scrollRef = useRef(null)
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart])

  const { byDay, untimed, startHour, endHour } = useMemo(() => {
    const timed = {}
    const free = {}
    let minStart = 7 * 60
    let maxEnd = 21 * 60
    for (const t of tasks) {
      if (!t.due_date || !days.includes(t.due_date)) continue
      if (t.start_time) {
        const start = toMinutes(t.start_time)
        const end = start + (t.duration_minutes || DEFAULT_DURATION)
        minStart = Math.min(minStart, start)
        maxEnd = Math.max(maxEnd, end)
        ;(timed[t.due_date] ||= []).push({ task: t, start, end })
      } else {
        ;(free[t.due_date] ||= []).push(t)
      }
    }
    const byDay = {}
    for (const d of days) byDay[d] = layoutDay(timed[d] || [])
    return {
      byDay,
      untimed: free,
      startHour: Math.floor(minStart / 60),
      endHour: Math.min(24, Math.ceil(maxEnd / 60)),
    }
  }, [tasks, days])

  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i)
  const bodyHeight = hours.length * HOUR_H
  const yOf = (min) => ((min - startHour * 60) / 60) * HOUR_H

  // Al abrir la semana, el scroll queda cerca de la hora actual (o de las 8 si es de noche)
  const mountStart = useRef(startHour)
  useEffect(() => {
    const now = new Date()
    const nowMin = now.getHours() * 60 + now.getMinutes()
    const focus = nowMin >= 7 * 60 && nowMin <= 21 * 60 ? nowMin - 60 : 8 * 60
    if (scrollRef.current) scrollRef.current.scrollTop = Math.max(0, ((focus - mountStart.current * 60) / 60) * HOUR_H)
  }, [])

  const minuteAt = (e, snap) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const raw = startHour * 60 + ((e.clientY - rect.top) / HOUR_H) * 60
    const clamped = Math.min(Math.max(raw, startHour * 60), endHour * 60 - snap)
    return Math.floor(clamped / snap) * snap
  }

  const nowDate = new Date()
  const nowMin = nowDate.getHours() * 60 + nowDate.getMinutes()

  return (
    <div className="rounded-2xl border border-ink/[0.08] bg-charcoal-850 overflow-hidden">
      <div ref={scrollRef} className="overflow-auto max-h-[calc(100dvh-14.5rem)] min-h-[22rem]">
        <div className="min-w-[44rem]">
          <div className="sticky top-0 z-20 bg-charcoal-850 border-b border-ink/[0.08]">
            <div className={`grid ${COLS}`}>
              <div />
              {days.map((d, i) => {
                const isToday = d === today
                const isSel = d === selected
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onSelectDay(d)}
                    aria-pressed={isSel}
                    className={`py-2 text-center border-l border-ink/[0.06] transition-colors ${isSel ? "bg-gb-500/10" : "hover:bg-ink/[0.04]"}`}
                  >
                    <span className="block text-xs font-semibold text-ink/50">{DAY_NAMES[i]}</span>
                    <span
                      className={`mt-0.5 inline-flex size-7 items-center justify-center rounded-full text-sm tnum ${
                        isToday ? "bg-gb-500 text-white font-bold" : "text-ink/85"
                      }`}
                    >
                      {parseISO(d).getDate()}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className={`grid ${COLS} border-t border-ink/[0.06]`}>
              <div className="px-1.5 py-1.5 text-[11px] text-ink/45 text-right leading-tight">Sin hora</div>
              {days.map((d) => (
                <div key={d} className="min-h-8 p-1 border-l border-ink/[0.06] space-y-1">
                  {(untimed[d] || []).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onTaskClick(t)}
                      title={t.title}
                      className={`block w-full truncate rounded-md border px-1.5 py-0.5 text-left text-[11px] text-ink ${
                        t.status === "done" ? "bg-ink/[0.05] border-ink/10 line-through text-ink/45" : PRIORITY_BLOCK[t.priority] || PRIORITY_BLOCK.media
                      }`}
                    >
                      {t.title}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className={`grid ${COLS}`}>
            <div className="relative" style={{ height: bodyHeight }}>
              {hours.map((h, i) =>
                i === 0 ? null : (
                  <span key={h} className="absolute right-1.5 -translate-y-1/2 text-[11px] text-ink/45 tnum" style={{ top: i * HOUR_H }}>
                    {fromMinutes(h * 60)}
                  </span>
                )
              )}
            </div>

            {days.map((d) => (
              <div
                key={d}
                className={`relative border-l border-ink/[0.06] cursor-cell ${d === selected ? "bg-gb-500/[0.04]" : ""}`}
                style={{ height: bodyHeight }}
                onClick={(e) => onSlotClick(d, fromMinutes(minuteAt(e, 30)))}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  const id = e.dataTransfer.getData("text/plain")
                  if (id) onTaskDrop(id, d, fromMinutes(minuteAt(e, 15)))
                }}
              >
                {hours.map((h, i) => (
                  <div key={h} className="absolute inset-x-0 border-t border-ink/[0.06]" style={{ top: i * HOUR_H }} />
                ))}

                {byDay[d].map(({ task, start, end, lane, lanes }) => {
                  const height = Math.max(((end - start) / 60) * HOUR_H - 2, 22)
                  return (
                    <button
                      key={task.id}
                      type="button"
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", task.id)}
                      onClick={(e) => {
                        e.stopPropagation()
                        onTaskClick(task)
                      }}
                      title={`${hm(task.start_time)} · ${task.title}`}
                      className={`absolute overflow-hidden rounded-lg border px-1.5 py-1 text-left cursor-grab active:cursor-grabbing transition-colors hover:brightness-95 ${
                        task.status === "done" ? "bg-ink/[0.06] border-ink/10" : PRIORITY_BLOCK[task.priority] || PRIORITY_BLOCK.media
                      }`}
                      style={{
                        top: yOf(start) + 1,
                        height,
                        left: `calc(${(lane / lanes) * 100}% + 2px)`,
                        width: `calc(${100 / lanes}% - 4px)`,
                      }}
                    >
                      <span className={`block text-[11px] font-semibold leading-tight truncate ${task.status === "done" ? "text-ink/45 line-through" : "text-ink"}`}>
                        {task.title}
                      </span>
                      {height >= 38 && (
                        <span className="block text-[11px] leading-tight text-ink/55 tnum truncate">
                          {hm(task.start_time)}
                          {projectById.get(String(task.project_id)) ? ` · ${projectById.get(String(task.project_id)).title}` : ""}
                        </span>
                      )}
                    </button>
                  )
                })}

                {d === today && nowMin >= startHour * 60 && nowMin <= endHour * 60 && (
                  <div className="absolute inset-x-0 z-10 pointer-events-none" style={{ top: yOf(nowMin) }}>
                    <div className="h-px bg-red-400" />
                    <span className="absolute -left-1 -top-[3px] size-[7px] rounded-full bg-red-400" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
