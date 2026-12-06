import clsx from 'clsx';
import Image from 'next/image';
import { type CSSProperties, type ReactElement, useState } from 'react';
import ContentWrapper from '@/components/layout/ContentWrapper';
import isEmptyNumber from '@/lib/common/helper/isEmptyNumber';
import isEmptyString from '@/lib/common/helper/isEmptyString';
import useLocale from '@/lib/common/hooks/useLocale';
import type { ImageRowBlockProps } from '@/types/payload/Blocks';
import HeadlineTag from '@blocks/headlineBlock/HeadlineTag';
import ImageLightbox, { type LightboxPicture } from '@blocks/imageLightbox/ImageLightbox';

const labels = {
    de: { open: 'Bild vergrößern' },
    en: { open: 'Enlarge image' },
};

const MAX_PER_ROW = 3;

/** Splits n items into evenly filled rows of at most MAX_PER_ROW, e.g. 5 -> [2, 3], 4 -> [2, 2], 7 -> [2, 2, 3]. */
const rowSizes = (count: number): Array<number> => {
    const rows = Math.ceil(count / MAX_PER_ROW);
    const base = Math.floor(count / rows);
    const larger = count % rows;

    return Array.from({ length: rows }, (_, index) => (index >= rows - larger ? base + 1 : base));
};

const ImageRowBlock = ({ headline, images, appearance, width }: ImageRowBlockProps): ReactElement | null => {
    const text = labels[useLocale() === 'en' ? 'en' : 'de'];
    const [current, setCurrent] = useState<number | null>(null);

    const pictures = images.flatMap(({ image, caption, id }, index): Array<LightboxPicture> => {
        if (typeof image === 'string' || isEmptyString(image.url) || isEmptyNumber(image.width) || isEmptyNumber(image.height)) {
            console.warn('Image row picture is not populated or incomplete, skipping it.', { index });

            return [];
        }

        return [{ key: id ?? `${image.id}-${index}`, url: image.url, alt: image.alt, width: image.width, height: image.height, caption }];
    });

    if (pictures.length === 0) {
        return null;
    }

    const isSquare = appearance === 'square';

    const content = (
        <>
            {!isEmptyString(headline) && (
                <div className="mb-3">
                    <HeadlineTag level="h3">{headline}</HeadlineTag>
                </div>
            )}

            <div className="flex flex-col gap-2">
                {rowSizes(pictures.length).map((size, rowIndex, sizes) => {
                    const start = sizes.slice(0, rowIndex).reduce((sum, value) => sum + value, 0);

                    const rowPictures = pictures.slice(start, start + size);
                    // Landscape rows would get tiny side by side on a phone, so they stack there. Portrait rows (e.g. menus) stay in one line.
                    const stacksOnMobile = !isSquare && rowPictures.reduce((sum, { width: w, height: h }) => sum + w / h, 0) / size >= 1;

                    return (
                        <ul key={start} className={clsx('flex gap-2', stacksOnMobile && 'flex-col sm:flex-row')}>
                            {rowPictures.map(({ key, url, alt, width: imageWidth, height: imageHeight, caption }, offset) => {
                                // Within a row the widths follow the aspect ratios, so all images share the same height.
                                const ratio = isSquare ? 1 : imageWidth / imageHeight;

                                return (
                                    <li
                                        key={key}
                                        className={clsx('min-w-0', stacksOnMobile && 'sm:[flex:var(--ratio)_1_0%]')}
                                        style={stacksOnMobile ? ({ '--ratio': ratio } as CSSProperties) : { flex: `${ratio} 1 0%` }}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => setCurrent(start + offset)}
                                            aria-label={`${text.open}: ${isEmptyString(caption) ? alt : caption}`}
                                            className="group relative block w-full overflow-hidden bg-neutral-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                                            style={{ aspectRatio: isSquare ? '1 / 1' : `${imageWidth} / ${imageHeight}` }}
                                        >
                                            <Image
                                                src={url}
                                                alt={alt}
                                                fill
                                                sizes="(min-width: 1024px) 30rem, 100vw"
                                                className={clsx(
                                                    'transition-transform duration-300 group-hover:scale-105',
                                                    isSquare ? 'object-cover' : 'object-contain',
                                                )}
                                            />
                                        </button>
                                        {!isEmptyString(caption) && <p className="mt-1 text-xs text-neutral-600 sm:text-sm">{caption}</p>}
                                    </li>
                                );
                            })}
                        </ul>
                    );
                })}
            </div>

            <ImageLightbox pictures={pictures} current={current} onChange={setCurrent} />
        </>
    );

    if (width === 'full') {
        return (
            <div className="p-4 md:px-8">
                <div className="mx-auto w-full max-w-[100rem]">{content}</div>
            </div>
        );
    }

    return <ContentWrapper className="my-2">{content}</ContentWrapper>;
};

export default ImageRowBlock;
