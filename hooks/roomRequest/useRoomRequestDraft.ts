import { useCallback, useEffect, useState } from 'react';
import { roomRequestSteps } from '@/lib/roomRequest/config';
import { defaultValues } from '@/lib/roomRequest/formHelpers';
import { getVisibleSteps } from '@/lib/roomRequest/logic';
import type { Values } from '@/lib/roomRequest/types';

const DRAFT_STORAGE_KEY = 'bside-room-request-draft';
const PREFILLABLE_ROOMS = new Set(['saal', 'wohnzimmer', 'gruppenraum1', 'gruppenraum23', 'kueche', 'bewegung', 'foyer']);

interface StoredDraft {
    values?: Values;
    stepId?: string;
    maxStepIndex?: number;
}

export interface RoomRequestDraftState {
    values: Values;
    setValues: React.Dispatch<React.SetStateAction<Values>>;
    stepId: string;
    setStepId: React.Dispatch<React.SetStateAction<string>>;
    maxStepIndex: number;
    setMaxStepIndex: React.Dispatch<React.SetStateAction<number>>;
    hydrated: boolean;
    initialRestoredStepId: string | null;
    clearDraft: () => void;
}

export const useRoomRequestDraft = (): RoomRequestDraftState => {
    const [values, setValues] = useState<Values>(defaultValues);
    const [stepId, setStepId] = useState<string>(roomRequestSteps[0]?.id ?? '');
    const [maxStepIndex, setMaxStepIndex] = useState(0);
    const [hydrated, setHydrated] = useState(false);
    const [initialRestoredStepId, setInitialRestoredStepId] = useState<string | null>(null);

    useEffect(() => {
        try {
            const queryRoom = new URLSearchParams(window.location.search).get('raum');
            const validQueryRoom = queryRoom !== null && PREFILLABLE_ROOMS.has(queryRoom) ? queryRoom : null;

            const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
            if (raw !== null) {
                const parsed = JSON.parse(raw) as StoredDraft;
                const restoredValues = parsed.values !== undefined ? { ...defaultValues(), ...parsed.values } : defaultValues();
                if (validQueryRoom !== null && (!Array.isArray(restoredValues.room) || restoredValues.room.length === 0)) {
                    restoredValues.room = [validQueryRoom];
                }
                if (parsed.values !== undefined || validQueryRoom !== null) {
                    setValues(restoredValues);
                }
                const restoredSteps = getVisibleSteps(restoredValues);
                const restoredIndex =
                    parsed.stepId !== undefined && parsed.stepId !== ''
                        ? Math.max(
                              0,
                              restoredSteps.findIndex((candidate) => candidate.id === parsed.stepId),
                          )
                        : 0;
                if (parsed.stepId !== undefined && parsed.stepId !== '') {
                    setStepId(parsed.stepId);
                    setInitialRestoredStepId(parsed.stepId);
                }
                setMaxStepIndex(Math.max(restoredIndex, parsed.maxStepIndex ?? 0));
            } else if (validQueryRoom !== null) {
                setValues((previous) => ({ ...previous, room: [validQueryRoom] }));
            }
        } catch {
            // Ignore corrupted draft data and start with a clean form.
        }
        setHydrated(true);
    }, []);

    useEffect(() => {
        if (!hydrated) {
            return;
        }
        try {
            window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ values, stepId, maxStepIndex }));
        } catch {
            // Storage might be disabled or full; the form still works without persistence.
        }
    }, [hydrated, values, stepId, maxStepIndex]);

    const clearDraft = useCallback((): void => {
        try {
            window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        } catch {
            // Ignore storage errors.
        }
    }, []);

    return {
        values,
        setValues,
        stepId,
        setStepId,
        maxStepIndex,
        setMaxStepIndex,
        hydrated,
        initialRestoredStepId,
        clearDraft,
    };
};
