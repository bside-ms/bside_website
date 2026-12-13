import type { ReactElement } from 'react';
import { confirmationText } from '@/lib/roomRequest/config';
import { tariffLabels } from '@/lib/roomRequest/logic';
import type { TariffSuggestion } from '@/lib/roomRequest/types';

export interface SubmitResult {
    // Only present in demo mode. Applicants never see the tariff suggestion, it goes into the ticket.
    demo?: {
        suggestion: TariffSuggestion;
        ticket: { created: boolean; id?: number; url?: string; subject: string; description: string };
    };
}

export const RoomRequestResult = ({ result }: { result: SubmitResult }): ReactElement => (
    <div className="flex flex-col gap-6 py-6">
        <div className="rounded bg-emerald-50 p-4">{confirmationText}</div>
        {result.demo !== undefined && (
            <div className="rounded border border-dashed border-gray-500 p-4 text-sm">
                <div className="font-bold">Nur Demo, intern: Vorschlag fürs Event-Ticket</div>
                <div className="pt-1">
                    Tarif-Vorschlag: <strong>{tariffLabels[result.demo.suggestion.tariff]}</strong>
                    {result.demo.suggestion.flags.length > 0 && <> · Flags: {result.demo.suggestion.flags.join(', ')}</>}
                </div>
                {result.demo.ticket.created ? (
                    <div className="pt-1">
                        OpenProject-Ticket angelegt:{' '}
                        <a className="underline" href={result.demo.ticket.url}>
                            #{result.demo.ticket.id}
                        </a>
                    </div>
                ) : (
                    <div className="pt-1">
                        OpenProject ist hier nicht angebunden. So würde das Ticket aussehen:
                        <pre className="mt-2 overflow-x-auto whitespace-pre-wrap bg-gray-100 p-2">
                            {result.demo.ticket.subject}
                            {'\n\n'}
                            {result.demo.ticket.description}
                        </pre>
                    </div>
                )}
            </div>
        )}
    </div>
);
