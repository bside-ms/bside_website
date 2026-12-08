import dynamic from 'next/dynamic';
import { type ReactElement, useState } from 'react';

export interface LightboxPicture {
    key: string;
    url: string;
    alt: string;
    width: number;
    height: number;
    caption?: string | null;
}

interface Props {
    pictures: Array<LightboxPicture>;
    current: number | null;
    onChange: (index: number | null) => void;
}

const LightboxView = dynamic(() => import('@blocks/imageLightbox/LightboxView'), { ssr: false });

const ImageLightbox = ({ pictures, current, onChange }: Props): ReactElement | null => {
    const [wasOpened, setWasOpened] = useState(false);

    if (current !== null && !wasOpened) {
        setWasOpened(true);
    }

    if (current === null && !wasOpened) {
        return null;
    }

    return <LightboxView pictures={pictures} current={current} onChange={onChange} />;
};

export default ImageLightbox;
