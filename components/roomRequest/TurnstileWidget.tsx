import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';

interface TurnstileApi {
    render: (container: HTMLElement, options: Record<string, unknown>) => string;
    reset: (widgetId: string) => void;
    remove: (widgetId: string) => void;
}

interface TurnstileWidgetProps {
    onToken: (token: string) => void;
    resetKey: number;
}

// The widget is mounted only on the last step, so it has to be rendered explicitly.
export const TurnstileWidget = ({ onToken, resetKey }: TurnstileWidgetProps): ReactElement => {
    const containerRef = useRef<HTMLDivElement>(null);
    const widgetIdRef = useRef<string | undefined>(undefined);

    useEffect(() => {
        const timer = window.setInterval(() => {
            const turnstile = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
            if (turnstile === undefined || containerRef.current === null || widgetIdRef.current !== undefined) {
                return;
            }
            window.clearInterval(timer);
            widgetIdRef.current = turnstile.render(containerRef.current, {
                sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
                language: 'de',
                callback: (token: string) => onToken(token),
                'expired-callback': () => onToken(''),
            });
        }, 200);

        return () => {
            window.clearInterval(timer);
            const turnstile = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
            if (widgetIdRef.current !== undefined) {
                turnstile?.remove(widgetIdRef.current);
                widgetIdRef.current = undefined;
            }
        };
    }, [onToken]);

    useEffect(() => {
        if (resetKey === 0 || widgetIdRef.current === undefined) {
            return;
        }
        const turnstile = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
        turnstile?.reset(widgetIdRef.current);
    }, [resetKey]);

    return <div ref={containerRef} />;
};
