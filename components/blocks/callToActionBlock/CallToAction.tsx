import { Obfuscate } from '@south-paw/react-obfuscate-ts';
import Link from 'next/link';
import type { ReactElement } from 'react';
import Chevron from '@/components/svg/Chevron';
import isEmptyString from '@/lib/common/helper/isEmptyString';
import { toKebabCase } from '@/lib/common/toKebabCase';
import { parseMailtoHref, replaceSpamDomain } from '@/lib/common/url';
import { cn } from '@/lib/utils';

interface Props {
    title?: string | null;
    text: string;
    href: string;
    withArrows?: boolean;
}

const linkClassName = 'block bg-black py-1 text-lg text-white md:cursor-pointer md:py-3 md:hover:bg-orange-500 md:hover:text-black';

const CallToAction = ({ title, href, text, withArrows = true }: Props): ReactElement => {
    const key = !isEmptyString(title) ? `cta-${toKebabCase(title)}` : `cta-${toKebabCase(text)}`;
    const mail = parseMailtoHref(href);

    return (
        <div key={key} className={cn('relative mx-auto border-4 border-black px-6 py-4 text-center', withArrows ? 'w-[94%]' : 'w-full')}>
            {withArrows && (
                <div className="absolute right-[102%] top-1/2 w-4 -translate-y-1/2 md:w-6">
                    <Chevron />
                </div>
            )}

            {!isEmptyString(title) && <div className="mb-1 font-serif text-xl font-bold md:mb-3 md:text-2xl">{title}</div>}

            {mail !== null ? (
                <Obfuscate email={mail} className={linkClassName}>
                    {replaceSpamDomain(text)}
                </Obfuscate>
            ) : (
                <Link href={href} className={linkClassName}>
                    {text}
                </Link>
            )}

            {withArrows && (
                <div className="absolute left-[102%] top-1/2 w-4 -translate-y-1/2 -scale-x-100 md:w-6">
                    <Chevron />
                </div>
            )}
        </div>
    );
};

export default CallToAction;
