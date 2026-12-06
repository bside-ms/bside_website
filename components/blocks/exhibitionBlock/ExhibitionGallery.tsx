import Image from 'next/image';
import { type ReactElement, useState } from 'react';
import isEmptyString from '@/lib/common/helper/isEmptyString';
import useLocale from '@/lib/common/hooks/useLocale';
import ImageLightbox, { type LightboxPicture } from '@blocks/imageLightbox/ImageLightbox';

export type ExhibitionPicture = LightboxPicture;

interface Props {
    pictures: Array<ExhibitionPicture>;
}

const visibleThumbnails = 3;

const labels = {
    de: { open: 'Bild vergrößern' },
    en: { open: 'Enlarge image' },
};

const ExhibitionGallery = ({ pictures }: Props): ReactElement | null => {
    const locale = useLocale() === 'en' ? 'en' : 'de';
    const text = labels[locale];
    const [current, setCurrent] = useState<number | null>(null);

    if (pictures.length === 0) {
        return null;
    }

    const hiddenCount = pictures.length - visibleThumbnails;

    return (
        <>
            <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0">
                {pictures.map(({ key, url, alt, caption }, index) => {
                    const isLastVisible = index === visibleThumbnails - 1 && hiddenCount > 0;

                    return (
                        <li key={key} className={index >= visibleThumbnails ? 'shrink-0 md:hidden' : 'shrink-0'}>
                            <button
                                type="button"
                                onClick={() => setCurrent(index)}
                                aria-label={`${text.open}: ${isEmptyString(caption) ? alt : caption}`}
                                className="relative block size-28 overflow-hidden bg-neutral-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black md:aspect-square md:size-auto md:w-full"
                            >
                                <Image
                                    src={url}
                                    alt={alt}
                                    fill
                                    sizes="(min-width: 768px) 12rem, 7rem"
                                    className="object-cover transition-transform duration-200 hover:scale-105"
                                />
                                {isLastVisible && (
                                    <span className="absolute inset-0 hidden items-center justify-center bg-black/60 text-xl text-white md:flex">
                                        +{hiddenCount}
                                    </span>
                                )}
                            </button>
                        </li>
                    );
                })}
            </ul>

            <ImageLightbox pictures={pictures} current={current} onChange={setCurrent} />
        </>
    );
};

export default ExhibitionGallery;
