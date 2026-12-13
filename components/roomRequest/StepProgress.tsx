import type { ReactElement } from 'react';
import type { IconType } from 'react-icons';
import { LuCalendar, LuCheck, LuDoorOpen, LuHeartHandshake, LuLightbulb, LuSend, LuUsers } from 'react-icons/lu';
import type { StepConfig } from '@/lib/roomRequest/types';

const stepIcons: Record<string, IconType> = {
    vorhaben: LuLightbulb,
    teilnahme: LuUsers,
    termin: LuCalendar,
    raum: LuDoorOpen,
    soli: LuHeartHandshake,
    kontakt: LuSend,
};

interface StepProgressProps {
    steps: Array<StepConfig>;
    stepIndex: number;
    highestStepIndex: number;
    disabled: boolean;
    onSelectStep: (index: number) => void;
}

export const StepProgress = ({ steps, stepIndex, highestStepIndex, disabled, onSelectStep }: StepProgressProps): ReactElement => (
    <nav aria-label="Fortschritt">
        <ol className="flex w-full gap-1 sm:gap-2">
            {steps.map((candidate, index) => {
                const isCurrent = index === stepIndex;
                const isPrevious = index < stepIndex;
                const isReached = index <= highestStepIndex;
                const StepIcon = stepIcons[candidate.id] ?? LuLightbulb;
                const DesktopIcon = isPrevious ? LuCheck : StepIcon;
                const stateClass = isCurrent
                    ? 'border-black text-black font-bold'
                    : isPrevious
                      ? 'border-gray-400 text-gray-700 hover:border-black hover:text-black cursor-pointer'
                      : isReached
                        ? 'border-gray-300 text-gray-600 hover:border-black hover:text-black cursor-pointer'
                        : 'border-gray-200 text-gray-300 cursor-not-allowed';

                return (
                    <li key={candidate.id} className="min-w-0 flex-1">
                        <button
                            type="button"
                            disabled={isCurrent || !isReached || disabled}
                            aria-current={isCurrent ? 'step' : undefined}
                            aria-label={`Schritt ${index + 1}: ${candidate.shortTitle}`}
                            title={candidate.shortTitle}
                            onClick={() => onSelectStep(index)}
                            className={`flex w-full items-center justify-center gap-1.5 border-b-2 pb-2 text-sm transition-colors ${stateClass}`}
                        >
                            <StepIcon className="size-4 shrink-0 sm:hidden" aria-hidden="true" />
                            <DesktopIcon className="hidden size-4 shrink-0 sm:block" aria-hidden="true" />
                            <span className="hidden truncate sm:inline">{candidate.shortTitle}</span>
                        </button>
                    </li>
                );
            })}
        </ol>
    </nav>
);
