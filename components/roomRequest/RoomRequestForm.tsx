import { useCallback, useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import type { FormEvent, ReactElement } from 'react';
import { RoomRequestResult } from '@/components/roomRequest/RoomRequestResult';
import type { SubmitResult } from '@/components/roomRequest/RoomRequestResult';
import { StepFields } from '@/components/roomRequest/StepFields';
import { StepProgress } from '@/components/roomRequest/StepProgress';
import { TurnstileWidget } from '@/components/roomRequest/TurnstileWidget';
import { useRoomRequestDraft } from '@/hooks/roomRequest/useRoomRequestDraft';
import { useStepNavigation } from '@/hooks/roomRequest/useStepNavigation';
import { prefillStepFields } from '@/lib/roomRequest/formHelpers';
import { pickVisibleValues, validateSteps } from '@/lib/roomRequest/logic';
import type { StepConfig } from '@/lib/roomRequest/types';

export type { SubmitResult };

const errorMessage = 'Beim Senden ist leider ein Fehler aufgetreten. Bitte versucht es nochmal oder schreibt an raumanfragen@b-side.ms.';

const RoomRequestForm = (): ReactElement => {
    const { values, setValues, stepId, setStepId, maxStepIndex, setMaxStepIndex, hydrated, initialRestoredStepId, clearDraft } =
        useRoomRequestDraft();
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [result, setResult] = useState<SubmitResult | null>(null);
    const turnstileToken = useRef('');
    const [turnstileResetKey, setTurnstileResetKey] = useState(0);
    const scrollToError = useRef(false);

    const applyStepPrefill = useCallback(
        (target: StepConfig): void => {
            // Suggest answers for fields that are still empty, for example the income question from the entry fee.
            setValues((previous) => prefillStepFields(previous, target.fields).next);
        },
        [setValues],
    );

    const clearSubmitError = useCallback((): void => {
        setSubmitError(null);
    }, []);

    const { visibleSteps, stepIndex, highestStepIndex, step, isLast, goTo, handleBack, jumpToStep } = useStepNavigation({
        values,
        stepId,
        setStepId,
        maxStepIndex,
        setMaxStepIndex,
        hydrated,
        initialRestoredStepId,
        isSubmitted: result !== null,
        onBeforeStepEnter: applyStepPrefill,
        onStepChange: clearSubmitError,
    });

    // After a failed validation, jump to the first field with an error.
    useEffect(() => {
        if (!scrollToError.current || Object.keys(errors).length === 0) {
            return;
        }
        scrollToError.current = false;
        const first = document.querySelector<HTMLElement>('[data-error="true"]');
        first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        first?.querySelector<HTMLElement>('input, textarea, select')?.focus({ preventScroll: true });
    }, [errors]);

    const setToken = useCallback((token: string): void => {
        turnstileToken.current = token;
    }, []);

    const setValue = (id: string, value: string | Array<string>): void => {
        setValues((previous) => ({ ...previous, [id]: value }));
        setErrors((previous) => {
            const rest = { ...previous };
            delete rest[id];
            return rest;
        });
    };

    const handleFieldBlur = (id: string): void => {
        const { next, changed, filledIds } = prefillStepFields(values, step.fields, id);
        if (!changed) {
            return;
        }
        setValues(next);
        setErrors((previous) => {
            const rest = { ...previous };
            for (const filledId of filledIds) {
                delete rest[filledId];
            }
            return rest;
        });
    };

    const handleTabClick = (index: number): void => {
        if (submitting || index === stepIndex || index > highestStepIndex) {
            return;
        }
        goTo(index);
    };

    const focusFirstErrorStep = (validationErrors: Record<string, string>): void => {
        const errorStep = visibleSteps.find((candidate) => candidate.fields.some((field) => validationErrors[field.id] !== undefined));
        if (errorStep !== undefined && errorStep.id !== step.id) {
            jumpToStep(errorStep.id);
        }
        scrollToError.current = true;
    };

    const handleSubmit = async (event: FormEvent): Promise<void> => {
        event.preventDefault();

        const stepsToValidate = isLast ? visibleSteps : [step];
        const validationErrors = validateSteps(stepsToValidate, values);
        setErrors(validationErrors);
        if (Object.keys(validationErrors).length > 0) {
            focusFirstErrorStep(validationErrors);
            return;
        }
        if (!isLast) {
            goTo(stepIndex + 1);
            return;
        }

        if (turnstileToken.current === '') {
            setSubmitError('Bitte bestätigt kurz, dass ihr kein Bot seid.');
            return;
        }

        setSubmitting(true);
        setSubmitError(null);
        try {
            const response = await fetch('/api/room-request/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ values: pickVisibleValues(values), 'cf-turnstile-response': turnstileToken.current }),
            });
            if (response.status === 200) {
                clearDraft();
                setResult((await response.json()) as SubmitResult);
            } else {
                turnstileToken.current = '';
                setTurnstileResetKey((previous) => previous + 1);
                if (response.status === 400) {
                    const body = (await response.json()) as { errors?: Record<string, string> };
                    const serverErrors = body.errors ?? {};
                    focusFirstErrorStep(serverErrors);
                    setErrors(serverErrors);
                    setSubmitError('Bitte prüft eure Angaben noch einmal.');
                } else {
                    setSubmitError(errorMessage);
                }
            }
        } catch {
            turnstileToken.current = '';
            setTurnstileResetKey((previous) => previous + 1);
            setSubmitError(errorMessage);
        } finally {
            setSubmitting(false);
        }
    };

    if (result !== null) {
        return <RoomRequestResult result={result} />;
    }

    return (
        <>
            <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async={true} defer={true} />
            <form onSubmit={(event) => void handleSubmit(event)} noValidate={true} className="flex flex-col gap-6 py-6">
                <div>
                    <StepProgress
                        steps={visibleSteps}
                        stepIndex={stepIndex}
                        highestStepIndex={highestStepIndex}
                        disabled={submitting}
                        onSelectStep={handleTabClick}
                    />
                    <h2 className="pt-4 font-serif text-3xl">{step.title}</h2>
                    {step.intro !== undefined && <p className="mt-2 rounded bg-violet-50 p-4">{step.intro}</p>}
                </div>

                <StepFields
                    step={step}
                    values={values}
                    errors={errors}
                    disabled={submitting}
                    onChange={setValue}
                    onBlur={handleFieldBlur}
                />

                {isLast && <TurnstileWidget onToken={setToken} resetKey={turnstileResetKey} />}

                {submitError !== null && <div className="font-bold text-orange-700">{submitError}</div>}

                <div className="flex justify-between gap-4">
                    <button
                        type="button"
                        className="rounded border border-black px-5 py-2 disabled:opacity-40"
                        disabled={stepIndex === 0 || submitting}
                        onClick={handleBack}
                    >
                        Zurück
                    </button>
                    <button type="submit" className="rounded bg-black px-5 py-2 text-white disabled:opacity-40" disabled={submitting}>
                        {isLast ? (submitting ? 'Wird gesendet ...' : 'Anfrage absenden') : 'Weiter'}
                    </button>
                </div>
            </form>
        </>
    );
};

export default RoomRequestForm;
