import { CalendarDays, ChevronRight } from "lucide-react"
import { TASK_PRIORITIES, TASK_COLUMNS } from "../../utils/constants"
import { formatDay, todayISO } from "../../utils/formatters"
import { hm } from "../../utils/calendar"

export default function TaskCard({ task, project, onOpen, onAdvance, dragProps }) {
  const prio = TASK_PRIORITIES[task.priority] || TASK_PRIORITIES.media
  const overdue = task.due_date && task.status !== "done" && task.due_date < todayISO()
  const nextCol = TASK_COLUMNS[TASK_COLUMNS.findIndex((c) => c.id === task.status) + 1]

  return (
    <div
      {...dragProps}
      className="group rounded-xl border border-ink/[0.08] bg-charcoal-850 hover:border-gb-500/40 p-3 cursor-grab active:cursor-grabbing shadow-soft transition-colors"
    >
      <button type="button" onClick={onOpen} className="block w-full text-left">
        <div className="flex items-start gap-2">
          <span className={`mt-1.5 size-2 rounded-full shrink-0 ${prio.dot}`} title={`Prioridad ${prio.label.toLowerCase()}`} />
          <p className={`text-sm font-medium leading-snug ${task.status === "done" ? "text-ink/40 line-through" : "text-ink"}`}>
            {task.title}
          </p>
        </div>
        {(project || task.due_date) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2.5 pl-4 text-xs">
            {project && <span className="text-ink/55 truncate max-w-[10rem]">{project.title}</span>}
            {task.due_date && (
              <span className={`inline-flex items-center gap-1 tnum ${overdue ? "text-red-300 font-semibold" : "text-ink/45"}`}>
                <CalendarDays size={12} />{formatDay(task.due_date, false)}{task.start_time && ` · ${hm(task.start_time)}`}
              </span>
            )}
          </div>
        )}
      </button>
      {nextCol && (
        <button
          type="button"
          onClick={onAdvance}
          className="mt-2 ml-4 inline-flex items-center gap-1 text-xs text-ink/40 hover:text-gb-400 transition-colors md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100"
        >
          Pasar a {nextCol.label.toLowerCase()} <ChevronRight size={12} />
        </button>
      )}
    </div>
  )
}
