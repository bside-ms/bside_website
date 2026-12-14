'use client';

import Image from 'next/image';
import Link from 'next/link';
import { type ReactElement, useState } from 'react';
import { LuAccessibility, LuArrowRight, LuBuilding2, LuInfo, LuMaximize2, LuUsers } from 'react-icons/lu';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import isEmptyString from '@/lib/common/helper/isEmptyString';
import type { RoomOverviewBlockProps } from '@/types/payload/Blocks';

export type RoomItem = NonNullable<RoomOverviewBlockProps['rooms']>[number];

interface RoomDetailDialogProps {
    room: RoomItem | null;
    onOpenChange: (open: boolean) => void;
}

export const buildRoomRequestHref = (room: RoomItem): string => {
    const base = typeof room.ctaHref === 'string' && room.ctaHref.trim() !== '' ? room.ctaHref.trim() : '/raumanfrage-test';
    if (room.formRoomId && !base.includes('?')) {
        return `${base}?raum=${encodeURIComponent(room.formRoomId)}`;
    }
    return base;
};

const RoomDetailDialog = ({ room, onOpenChange }: RoomDetailDialogProps): ReactElement => {
    // Keep the last selected room rendered while the close animation finishes.
    const [cachedRoom, setCachedRoom] = useState<RoomItem | null>(room);
    if (room !== null && room !== cachedRoom) {
        setCachedRoom(room);
    }
    const activeRoom = room ?? cachedRoom;

    const image =
        activeRoom?.image && typeof activeRoom.image !== 'string' && typeof activeRoom.image.url === 'string' && activeRoom.image.url !== ''
            ? activeRoom.image
            : null;
    const imageUrl = image?.url ?? null;
    const setups = activeRoom?.setups?.filter((setup) => !isEmptyString(setup.label)) ?? [];
    const pricingRows = activeRoom?.pricingRows ?? [];
    const hasFacts =
        !isEmptyString(activeRoom?.capacitySummary) || !isEmptyString(activeRoom?.size) || !isEmptyString(activeRoom?.accessibility);

    return (
        <Dialog open={room !== null} onOpenChange={onOpenChange}>
            <DialogContent variant="sheet" closeLabel="Schließen" className="sm:max-w-2xl">
                {activeRoom !== null && (
                    <>
                        <div className="overflow-y-auto px-5 pb-6 pt-1 sm:px-6 sm:pt-6">
                            <div className="relative mb-5 aspect-[16/9] w-full overflow-hidden rounded-lg border bg-neutral-100">
                                {imageUrl !== null ? (
                                    <Image
                                        src={imageUrl}
                                        alt={image && !isEmptyString(image.alt) ? image.alt : activeRoom.name}
                                        fill
                                        className="object-cover"
                                        sizes="(max-width: 640px) 100vw, 640px"
                                    />
                                ) : (
                                    <div className="flex size-full flex-col items-center justify-center gap-2 text-neutral-500">
                                        <LuBuilding2 className="size-8" aria-hidden="true" />
                                        <span className="text-xs font-medium uppercase tracking-wider">Foto folgt</span>
                                    </div>
                                )}
                            </div>

                            <DialogTitle className="font-serif text-2xl leading-tight md:text-3xl">{activeRoom.name}</DialogTitle>
                            <DialogDescription className="mt-2 text-base leading-relaxed text-neutral-700">
                                {activeRoom.shortDescription}
                            </DialogDescription>

                            {hasFacts && (
                                <dl className="mt-5 grid grid-cols-1 gap-3 rounded-lg border bg-neutral-50 p-4 text-sm sm:grid-cols-2">
                                    {!isEmptyString(activeRoom.capacitySummary) && (
                                        <div className="flex items-start gap-2.5">
                                            <LuUsers className="mt-0.5 size-4 shrink-0 text-neutral-600" aria-hidden="true" />
                                            <div>
                                                <dt className="font-semibold text-neutral-900">Kapazität</dt>
                                                <dd className="text-neutral-700">{activeRoom.capacitySummary}</dd>
                                            </div>
                                        </div>
                                    )}
                                    {!isEmptyString(activeRoom.size) && (
                                        <div className="flex items-start gap-2.5">
                                            <LuMaximize2 className="mt-0.5 size-4 shrink-0 text-neutral-600" aria-hidden="true" />
                                            <div>
                                                <dt className="font-semibold text-neutral-900">Größe</dt>
                                                <dd className="text-neutral-700">{activeRoom.size}</dd>
                                            </div>
                                        </div>
                                    )}
                                    {!isEmptyString(activeRoom.accessibility) && (
                                        <div className="flex items-start gap-2.5 sm:col-span-2">
                                            <LuAccessibility className="mt-0.5 size-4 shrink-0 text-neutral-600" aria-hidden="true" />
                                            <div>
                                                <dt className="font-semibold text-neutral-900">Barrierefreiheit</dt>
                                                <dd className="text-neutral-700">{activeRoom.accessibility}</dd>
                                            </div>
                                        </div>
                                    )}
                                </dl>
                            )}

                            {setups.length > 0 && (
                                <div className="mt-5">
                                    <h4 className="text-sm font-semibold uppercase tracking-wide text-neutral-600">Mögliche Aufbauten</h4>
                                    <ul className="mt-2 flex flex-wrap gap-2">
                                        {setups.map((setup, index) => (
                                            <li key={setup.id ?? `${setup.label}-${index}`}>
                                                <Badge variant="secondary" className="font-normal">
                                                    {setup.label}
                                                </Badge>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {!isEmptyString(activeRoom.equipment) && (
                                <div className="mt-5">
                                    <h4 className="text-sm font-semibold uppercase tracking-wide text-neutral-600">Ausstattung</h4>
                                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-neutral-800">
                                        {activeRoom.equipment}
                                    </p>
                                </div>
                            )}

                            {!isEmptyString(activeRoom.goodToKnow) && (
                                <div className="mt-5 rounded-lg border border-neutral-200 bg-neutral-50 p-3.5">
                                    <h4 className="flex items-center gap-1.5 text-sm font-semibold text-neutral-900">
                                        <LuInfo className="size-4 shrink-0" aria-hidden="true" />
                                        Gut zu wissen
                                    </h4>
                                    <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-neutral-700">
                                        {activeRoom.goodToKnow}
                                    </p>
                                </div>
                            )}

                            {pricingRows.length > 0 && (
                                <div className="mt-6">
                                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                                        <h4 className="text-sm font-semibold uppercase tracking-wide text-neutral-600">Preise</h4>
                                        <span className="text-xs text-neutral-500">Bruttopreise inkl. 19 % MwSt.</span>
                                    </div>
                                    <div className="mt-2 overflow-x-auto rounded-lg border">
                                        <table className="w-full text-left text-sm">
                                            <thead className="border-b bg-neutral-100 text-xs uppercase text-neutral-700">
                                                <tr>
                                                    <th className="px-3 py-2 font-semibold">Zeitraum</th>
                                                    <th className="px-3 py-2 font-semibold">Dauer</th>
                                                    <th className="px-3 py-2 font-semibold">Soli</th>
                                                    <th className="px-3 py-2 font-semibold">Standard</th>
                                                    <th className="px-3 py-2 font-semibold">Förder</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y">
                                                {pricingRows.map((row, index) => (
                                                    <tr key={row.id ?? `${row.period}-${row.duration}-${index}`} className="bg-white">
                                                        <td className="px-3 py-2 text-neutral-700">{row.period}</td>
                                                        <td className="px-3 py-2 text-neutral-700">{row.duration}</td>
                                                        <td className="px-3 py-2 font-medium text-neutral-900">{row.soli}</td>
                                                        <td className="px-3 py-2 font-semibold text-black">{row.standard}</td>
                                                        <td className="px-3 py-2 text-neutral-700">{row.foerder}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="border-t bg-white px-5 py-3.5 sm:px-6">
                            <Button asChild className="w-full gap-2">
                                <Link href={buildRoomRequestHref(activeRoom)} onClick={() => onOpenChange(false)}>
                                    {!isEmptyString(activeRoom.ctaLabel) ? activeRoom.ctaLabel : 'Diesen Raum anfragen'}
                                    <LuArrowRight className="size-4" aria-hidden="true" />
                                </Link>
                            </Button>
                        </div>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default RoomDetailDialog;
