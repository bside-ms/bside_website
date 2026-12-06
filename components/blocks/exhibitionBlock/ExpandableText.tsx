import { type ReactElement, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import useLocale from '@/lib/common/hooks/useLocale';
import { cn } from '@/lib/utils';

interface Props {
    children: ReactNode;
}

const labels = {
    de: { more: 'Weiterlesen', less: 'Weniger anzeigen' },
    en: { more: 'Read more', less: 'Show less' },
};

const collapsedRem = 9.5;

const ExpandableText = ({ children }: Props): ReactElement => {
    const locale = useLocale() === 'en' ? 'en' : 'de';
    const text = labels[locale];
    const id = useId();
    const contentRef = useRef<HTMLDivElement>(null);
    const [expanded, setExpanded] = useState(false);
    const [overflowing, setOverflowing] = useState(false);

    useEffect(() => {
        const element = contentRef.current;

        if (element === null) {
            return undefined;
        }

        const measure = (): void => {
            const limit = collapsedRem * parseFloat(getComputedStyle(document.documentElement).fontSize);
            setOverflowing(element.scrollHeight > limit + 8);
        };

        measure();

        const observer = new ResizeObserver(measure);
        observer.observe(element);

        return () => observer.disconnect();
    }, []);

    const collapsed = overflowing && !expanded;

    return (
        <div>
            <div id={id} ref={contentRef} className={cn('relative overflow-hidden', !expanded && 'max-h-[9.5rem]')}>
                {children}
                {collapsed && (
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white to-transparent"
                    />
                )}
            </div>

            {overflowing && (
                <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={id}
                    onClick={() => setExpanded(!expanded)}
                    className="mt-2 underline"
                >
                    {expanded ? text.less : text.more}
                </button>
            )}
        </div>
    );
};

export default ExpandableText;
