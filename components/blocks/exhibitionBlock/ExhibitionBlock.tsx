import type { ReactElement } from 'react';
import ContentWrapper from '@/components/layout/ContentWrapper';
import isEmptyNumber from '@/lib/common/helper/isEmptyNumber';
import isEmptyString from '@/lib/common/helper/isEmptyString';
import useLocale from '@/lib/common/hooks/useLocale';
import type { ExhibitionBlockProps } from '@/types/payload/Blocks';
import ExhibitionGallery from '@blocks/exhibitionBlock/ExhibitionGallery';
import ExpandableText from '@blocks/exhibitionBlock/ExpandableText';
import formatExhibitionDates from '@blocks/exhibitionBlock/formatExhibitionDates';
import HeadlineTag from '@blocks/headlineBlock/HeadlineTag';
import RichText from '@blocks/richTextBlock/RichText';

const isExternal = (url: string): boolean => /^https?:\/\//.test(url);

const ExhibitionBlock = ({
    title,
    subtitle,
    dateFrom,
    dateTo,
    location,
    images,
    richText,
    links,
    isFirst = false,
}: ExhibitionBlockProps & { isFirst?: boolean }): ReactElement => {
    const locale = useLocale();
    const dates = formatExhibitionDates(dateFrom, dateTo, locale === 'en' ? 'en' : 'de');

    const pictures = images.flatMap(({ image, caption, id }, index) => {
        if (typeof image === 'string' || isEmptyString(image.url) || isEmptyNumber(image.width) || isEmptyNumber(image.height)) {
            console.warn('Exhibition image is not populated or incomplete, skipping it.', { title, index });

            return [];
        }

        return [{ key: id ?? `${image.id}-${index}`, url: image.url, alt: image.alt, width: image.width, height: image.height, caption }];
    });

    return (
        <ContentWrapper className="my-6 md:my-10">
            <header
                className={`flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between md:gap-6 ${isFirst ? '' : 'border-t-[3px] border-black pt-3'}`}
            >
                <div>
                    <HeadlineTag level="h3">{title}</HeadlineTag>
                    {!isEmptyString(subtitle) && <p className="font-serif text-base md:text-lg">{subtitle}</p>}
                </div>
                {(dates !== null || !isEmptyString(location)) && (
                    <div className="shrink-0 text-sm text-neutral-600 md:text-right md:text-base">
                        {dates !== null && <p>{dates}</p>}
                        {!isEmptyString(location) && <p>{location}</p>}
                    </div>
                )}
            </header>

            <div className="mt-4 grid grid-cols-12 gap-x-8 gap-y-4">
                <div className="col-span-12 md:col-span-5 lg:col-span-4">
                    <ExhibitionGallery pictures={pictures} />

                    {links !== undefined && links !== null && links.length > 0 && (
                        <ul className="mt-3 text-sm md:text-base">
                            {links?.map(({ label, url, id }) => (
                                <li key={id ?? url}>
                                    <a
                                        href={url}
                                        className="underline"
                                        {...(isExternal(url) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                    >
                                        {label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="col-span-12 md:col-span-7 lg:col-span-8">
                    <ExpandableText>
                        <RichText content={richText} />
                    </ExpandableText>
                </div>
            </div>
        </ContentWrapper>
    );
};

export default ExhibitionBlock;
