import Lightbox, { type Labels } from 'yet-another-react-lightbox';
import Captions from 'yet-another-react-lightbox/plugins/captions';
import Counter from 'yet-another-react-lightbox/plugins/counter';
import Zoom from 'yet-another-react-lightbox/plugins/zoom';
import 'yet-another-react-lightbox/styles.css';
import 'yet-another-react-lightbox/plugins/captions.css';
import 'yet-another-react-lightbox/plugins/counter.css';
import type { ReactElement } from 'react';
import useLocale from '@/lib/common/hooks/useLocale';
import type { LightboxPicture } from '@blocks/imageLightbox/ImageLightbox';

interface Props {
    pictures: Array<LightboxPicture>;
    current: number | null;
    onChange: (index: number | null) => void;
}

// Widths the Next image optimizer offers; the lightbox picks the matching one and loads a sharper one when zooming in.
const imageWidths = [640, 1080, 1920, 3840];

const labels: Record<'de' | 'en', Labels> = {
    de: {
        Previous: 'Vorheriges Bild',
        Next: 'Nächstes Bild',
        Close: 'Schließen',
        'Zoom in': 'Vergrößern',
        'Zoom out': 'Verkleinern',
        Lightbox: 'Bildansicht',
        'Photo gallery': 'Bildergalerie',
    },
    en: {}, // Using default labels
};

const toSlide = ({ url, alt, width, height, caption }: LightboxPicture) => {
    const widths = imageWidths.filter((candidate) => candidate <= width);
    const usableWidths = widths.length > 0 ? widths : [imageWidths[0] ?? width];
    const srcSet = usableWidths.map((w) => ({
        src: `/_next/image?url=${encodeURIComponent(url)}&w=${w}&q=75`,
        width: w,
        height: Math.round((w * height) / width),
    }));

    return {
        src: srcSet[srcSet.length - 1]?.src ?? url,
        alt,
        width,
        height,
        srcSet,
        description: caption ?? undefined,
    };
};

const LightboxView = ({ pictures, current, onChange }: Props): ReactElement => {
    const locale = useLocale() === 'en' ? 'en' : 'de';

    return (
        <Lightbox
            open={current !== null}
            index={current ?? 0}
            close={() => onChange(null)}
            on={{ view: ({ index }) => onChange(index) }}
            slides={pictures.map(toSlide)}
            plugins={[Zoom, Captions, Counter]}
            zoom={{ maxZoomPixelRatio: 3, scrollToZoom: true }}
            captions={{ descriptionTextAlign: 'center' }}
            labels={labels[locale]}
            styles={{ container: { backgroundColor: '#000' } }}
            controller={{ closeOnBackdropClick: true }}
        />
    );
};

export default LightboxView;
