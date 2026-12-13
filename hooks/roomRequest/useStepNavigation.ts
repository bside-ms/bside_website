import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/router';
import { getVisibleSteps } from '@/lib/roomRequest/logic';
import type { StepConfig, Values } from '@/lib/roomRequest/types';

interface UseStepNavigationOptions {
    values: Values;
    stepId: string;
    setStepId: React.Dispatch<React.SetStateAction<string>>;
    maxStepIndex: number;
    setMaxStepIndex: React.Dispatch<React.SetStateAction<number>>;
    hydrated: boolean;
    initialRestoredStepId: string | null;
    isSubmitted: boolean;
    onBeforeStepEnter: (target: StepConfig) => void;
    onStepChange?: () => void;
}

export interface StepNavigation {
    visibleSteps: Array<StepConfig>;
    stepIndex: number;
    highestStepIndex: number;
    step: StepConfig;
    isLast: boolean;
    goTo: (index: number) => void;
    handleBack: () => void;
    jumpToStep: (targetStepId: string) => void;
}

export const useStepNavigation = ({
    values,
    stepId,
    setStepId,
    maxStepIndex,
    setMaxStepIndex,
    hydrated,
    initialRestoredStepId,
    isSubmitted,
    onBeforeStepEnter,
    onStepChange,
}: UseStepNavigationOptions): StepNavigation => {
    const router = useRouter();
    const initialUrlSynced = useRef(false);
    const pendingUrlStep = useRef<string | null>(null);
    const visitedHistory = useRef<Array<string>>([]);

    useEffect(() => {
        if (initialRestoredStepId !== null && visitedHistory.current.length === 0) {
            visitedHistory.current = [initialRestoredStepId];
        }
    }, [initialRestoredStepId]);

    const visibleSteps = useMemo(() => getVisibleSteps(values), [values]);
    const stepIndex = Math.max(
        0,
        visibleSteps.findIndex((candidate) => candidate.id === stepId),
    );
    const highestStepIndex = Math.min(Math.max(maxStepIndex, stepIndex), visibleSteps.length - 1);
    const step = visibleSteps[stepIndex] as StepConfig;
    const isLast = stepIndex === visibleSteps.length - 1;

    const syncUrlStep = useCallback(
        (targetStepId: string, method: 'push' | 'replace'): void => {
            const nextQuery = { ...router.query };
            const firstStepId = visibleSteps[0]?.id;
            if (targetStepId === firstStepId) {
                delete nextQuery.step;
            } else {
                nextQuery.step = targetStepId;
            }
            const currentQueryStep = typeof router.query.step === 'string' ? router.query.step : undefined;
            const desiredQueryStep = typeof nextQuery.step === 'string' ? nextQuery.step : undefined;
            if (currentQueryStep === desiredQueryStep) {
                pendingUrlStep.current = null;
                return;
            }
            pendingUrlStep.current = targetStepId;
            const update = method === 'push' ? router.push : router.replace;
            void update({ pathname: router.pathname, query: nextQuery }, undefined, { shallow: true });
        },
        [router, visibleSteps],
    );

    useEffect(() => {
        const handlePopState = (): void => {
            pendingUrlStep.current = null;
        };
        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    // Sync step state with the URL query parameter (?step=...) for browser Back/Forward navigation.
    useEffect(() => {
        if (!router.isReady || !hydrated || isSubmitted) {
            return;
        }
        const queryStep = typeof router.query.step === 'string' ? router.query.step : undefined;

        if (!initialUrlSynced.current) {
            initialUrlSynced.current = true;
            if (visitedHistory.current.length === 0) {
                visitedHistory.current = [stepId];
            }
            if (queryStep === undefined) {
                if (stepIndex > 0) {
                    syncUrlStep(stepId, 'replace');
                }
                return;
            }
        }

        const firstStepId = visibleSteps[0]?.id ?? '';
        const desiredStepId = queryStep ?? firstStepId;

        if (pendingUrlStep.current !== null) {
            if (desiredStepId === pendingUrlStep.current) {
                pendingUrlStep.current = null;
            }
            return;
        }

        if (desiredStepId === stepId) {
            return;
        }

        const targetIndex = visibleSteps.findIndex((candidate) => candidate.id === desiredStepId);
        if (targetIndex === -1) {
            setStepId(firstStepId);
            syncUrlStep(firstStepId, 'replace');
            return;
        }

        if (targetIndex > highestStepIndex) {
            const allowedStep = visibleSteps[highestStepIndex];
            if (allowedStep !== undefined) {
                setStepId(allowedStep.id);
                syncUrlStep(allowedStep.id, 'replace');
            }
            return;
        }

        const target = visibleSteps[targetIndex];
        if (target === undefined) {
            return;
        }
        onBeforeStepEnter(target);
        setStepId(target.id);
        onStepChange?.();
        if (visitedHistory.current[visitedHistory.current.length - 2] === target.id) {
            visitedHistory.current.pop();
        } else {
            visitedHistory.current.push(target.id);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [
        router.isReady,
        router.query.step,
        hydrated,
        isSubmitted,
        stepId,
        stepIndex,
        highestStepIndex,
        visibleSteps,
        syncUrlStep,
        setStepId,
        onBeforeStepEnter,
        onStepChange,
    ]);

    const goTo = useCallback(
        (index: number): void => {
            const target = visibleSteps[index];
            if (target === undefined) {
                return;
            }
            onBeforeStepEnter(target);
            setStepId(target.id);
            setMaxStepIndex((previous) => Math.max(previous, index));
            onStepChange?.();
            visitedHistory.current.push(target.id);
            syncUrlStep(target.id, 'push');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        [visibleSteps, onBeforeStepEnter, setStepId, setMaxStepIndex, onStepChange, syncUrlStep],
    );

    const handleBack = useCallback((): void => {
        const previousStep = visibleSteps[stepIndex - 1];
        if (previousStep === undefined) {
            return;
        }
        // Reuse the browser history entry when returning to the immediately preceding step.
        if (visitedHistory.current.length > 1 && visitedHistory.current[visitedHistory.current.length - 2] === previousStep.id) {
            router.back();
            return;
        }
        goTo(stepIndex - 1);
    }, [visibleSteps, stepIndex, router, goTo]);

    const jumpToStep = useCallback(
        (targetStepId: string): void => {
            setStepId(targetStepId);
            syncUrlStep(targetStepId, 'replace');
        },
        [setStepId, syncUrlStep],
    );

    return {
        visibleSteps,
        stepIndex,
        highestStepIndex,
        step,
        isLast,
        goTo,
        handleBack,
        jumpToStep,
    };
};
