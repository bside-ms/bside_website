import { Obfuscate } from '@south-paw/react-obfuscate-ts';
import Link from 'next/link';
import type { ReactElement } from 'react';
import isEmptyString from '@/lib/common/helper/isEmptyString';
import { toKebabCase } from '@/lib/common/toKebabCase';
import { parseMailtoHref, replaceSpamDomain } from '@/lib/common/url';

interface Props {
    title: string;
    text: string;
    href: string;
    target?: '_blank' | '_self';
}

const buttonClassName =
    'block bg-black py-1 text-lg font-bold text-white md:cursor-pointer md:py-3 md:hover:bg-orange-500 md:hover:text-black';

const InlineButton = ({ title, href, text, target = '_self' }: Props): ReactElement => {
    const mail = parseMailtoHref(href);

    return (
        <span key={!isEmptyString(title) ? `cta-${toKebabCase(title)}` : ''} className="mx-auto py-4 text-center">
            {!isEmptyString(title) && <div className="mb-1 font-serif text-xl font-bold md:mb-3 md:text-2xl">{title}</div>}

            {mail !== null ? (
                <Obfuscate email={mail} className={buttonClassName}>
                    {replaceSpamDomain(text)}
                </Obfuscate>
            ) : (
                <Link href={href} target={target} className={buttonClassName}>
                    {text}
                </Link>
            )}
        </span>
    );
};

export default InlineButton;
