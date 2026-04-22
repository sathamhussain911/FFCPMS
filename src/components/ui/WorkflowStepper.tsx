import { Check } from 'lucide-react'
import { cn, WORKFLOW_STAGES, STATUS_TO_STAGE_INDEX } from '@/lib/utils'
import type { PRStatus } from '@/types'

interface WorkflowStepperProps {
  status: PRStatus
  compact?: boolean
}

export function WorkflowStepper({ status, compact = false }: WorkflowStepperProps) {
  const currentIndex = STATUS_TO_STAGE_INDEX[status] ?? 0
  const isRejected = status === 'rejected'

  return (
    <div className={cn('flex items-center w-full overflow-x-auto pb-1', compact ? 'gap-0' : 'gap-0')}>
      {WORKFLOW_STAGES.map((stage, i) => {
        const isDone    = i < currentIndex && !isRejected
        const isCurrent = i === currentIndex
        const isUpcoming = i > currentIndex

        return (
          <div key={stage.key} className="flex items-center flex-1 min-w-0">
            {/* Step */}
            <div className={cn('flex flex-col items-center', compact ? 'min-w-[64px]' : 'min-w-[72px]')}>
              {/* Dot */}
              <div className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 flex-shrink-0',
                isDone    && 'bg-brand-logo text-white',
                isCurrent && !isRejected && 'bg-accent-orange text-white ring-4 ring-accent-orange/20',
                isCurrent && isRejected  && 'bg-red-500 text-white',
                isUpcoming && 'bg-brand-border text-brand-muted',
              )}>
                {isDone ? <Check size={14} strokeWidth={3} /> : i + 1}
              </div>
              {/* Label */}
              {!compact && (
                <span className={cn(
                  'text-[10px] font-semibold mt-1.5 text-center leading-tight px-0.5',
                  isDone    && 'text-brand-logo',
                  isCurrent && !isRejected && 'text-accent-dark',
                  isCurrent && isRejected  && 'text-red-600',
                  isUpcoming && 'text-brand-muted',
                )}>
                  {stage.label}
                </span>
              )}
            </div>

            {/* Connector line */}
            {i < WORKFLOW_STAGES.length - 1 && (
              <div className={cn(
                'flex-1 h-0.5 mb-4 transition-all duration-500',
                isDone ? 'bg-brand-logo' : 'bg-brand-border',
              )} />
            )}
          </div>
        )
      })}
    </div>
  )
}
