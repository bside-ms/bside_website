import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import type { ReactElement } from 'react';
import HeaderBanner from '@/components/layout/header/HeaderBanner';
import MobileNavigationOverlay from '@/components/layout/navigation/mobile/MobileNavigationOverlay';
import { useAppContext } from '@/components/layout/next/AppContext';
import BurgerHeart from '@/components/svg/BurgerHeart';
import Heart from '@/components/svg/Heart';
import { cn } from '@/lib/utils';

const SCROLL_THRESHOLD_PX = 10;

const HeaderBarMobile = (): ReactElement => {
    const { pathname, push } = useRouter();
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = (): void => {
            setIsScrolled(window.scrollY > SCROLL_THRESHOLD_PX);
        };

        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const handleClickOnHeart = useCallback(
        () => (pathname === '/' ? window.scrollTo({ top: 0, behavior: 'smooth' }) : push('/')),
        [pathname, push],
    );

    const { toggleNavigation } = useAppContext();

    return (
        <header className="pointer-events-none sticky inset-x-0 top-0 z-[60]">
            <div className="pointer-events-auto">
                <HeaderBanner />
            </div>

            <div className="relative">
                <div
                    aria-hidden="true"
                    className={cn(
                        'pointer-events-none absolute left-0 top-0 border-[50px] border-transparent border-l-white border-t-white transition-opacity duration-200',
                        isScrolled ? 'opacity-100' : 'opacity-0',
                    )}
                />
                <div
                    aria-hidden="true"
                    className={cn(
                        'pointer-events-none absolute right-0 top-0 border-[50px] border-transparent border-r-white border-t-white transition-opacity duration-200',
                        isScrolled ? 'opacity-100' : 'opacity-0',
                    )}
                />

                <div className="flex justify-between p-4">
                    <div className="pointer-events-auto z-[60] w-6" onClick={handleClickOnHeart}>
                        <Heart />
                    </div>

                    <div className="pointer-events-auto z-[60] w-6" onClick={toggleNavigation}>
                        <BurgerHeart />
                    </div>
                </div>
            </div>

            <MobileNavigationOverlay />
        </header>
    );
};

export default HeaderBarMobile;
