import Head from 'next/head';
import type { GetServerSideProps } from 'next';
import type { ReactElement } from 'react';
import Footer from '@/components/common/Footer';
import ContentWrapper from '@/components/layout/ContentWrapper';
import HeaderBar from '@/components/layout/header/HeaderBar';
import NextHead from '@/components/layout/next/NextHead';
import RoomRequestForm from '@/components/roomRequest/RoomRequestForm';
import { formIntro } from '@/lib/roomRequest/config';

interface Props {
    isDemo: boolean;
}

export const getServerSideProps: GetServerSideProps<Props> = () =>
    Promise.resolve({
        props: {
            isDemo: process.env.ROOM_REQUEST_DEMO === 'true',
        },
    });

// Hidden prototype page: not linked anywhere, not indexed, not part of the CMS.
export default ({ isDemo }: Props): ReactElement => {
    return (
        <main className="flex min-h-screen flex-col justify-between">
            <NextHead title="Raumanfrage (Prototyp) | B-Side Münster" />
            <Head>
                <meta name="robots" content="noindex, nofollow" />
            </Head>
            <HeaderBar />

            <main id="content">
                <ContentWrapper className="max-w-3xl">
                    <h1 className="pt-4 font-serif text-4xl">Räume für eure Ideen</h1>
                    <p className="pt-3">{formIntro}</p>
                    {isDemo && (
                        <div className="mt-4 rounded border border-dashed border-gray-500 p-3 text-sm">
                            <strong>Testversion:</strong> Dieses Formular befindet sich noch im Testbetrieb. Eingaben dienen nur zum
                            Ausprobieren.
                        </div>
                    )}
                    <RoomRequestForm />
                </ContentWrapper>
            </main>

            <Footer />
        </main>
    );
};
