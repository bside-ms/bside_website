'use client';

import Image from 'next/image';
import Link from 'next/link';
import { type ReactElement, useState } from 'react';
import type { IconType } from 'react-icons';
import { LuActivity, LuArrowRight, LuBuilding2, LuCoffee, LuDoorOpen, LuFrame, LuUsers, LuUtensils } from 'react-icons/lu';
import ContentWrapper from '@/components/layout/ContentWrapper';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import isEmptyString from '@/lib/common/helper/isEmptyString';
import { cn } from '@/lib/utils';
import type { RoomOverviewBlockProps } from '@/types/payload/Blocks';
import RoomDetailDialog, { buildRoomRequestHref, type RoomItem } from '@blocks/roomOverviewBlock/RoomDetailDialog';

const roomIcons: Record<string, IconType> = {
    saal: LuBuilding2,
    wohnzimmer: LuCoffee,
    gruppenraum1: LuUsers,
    gruppenraum23: LuUsers,
    kueche: LuUtensils,
    bewegung: LuActivity,
    foyer: LuFrame,
};

const RoomCard = ({ room, onSelect }: { room: RoomItem; onSelect: (room: RoomItem) => void }): ReactElement => {
    const image =
        room.image && typeof room.image !== 'string' && typeof room.image.url === 'string' && room.image.url !== '' ? room.image : null;
    const imageUrl = image?.url ?? null;
    const PlaceholderIcon = (room.formRoomId ? roomIcons[room.formRoomId] : undefined) ?? LuDoorOpen;
    const isBookable = room.kind !== 'publicSpace';

    return (
        <Card className="flex flex-col overflow-hidden rounded-none border-2 border-black shadow-none transition-shadow hover:shadow-md">
            <button
                type="button"
                onClick={() => onSelect(room)}
                aria-label={`${room.name}: Details und Preise öffnen`}
                className="group relative aspect-[16/10] w-full overflow-hidden border-b border-black bg-neutral-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
                {imageUrl !== null ? (
                    <Image
                        src={imageUrl}
                        alt={image && !isEmptyString(image.alt) ? image.alt : room.name}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    />
                ) : (
                    <div className="flex size-full flex-col items-center justify-center gap-2 text-neutral-500">
                        <PlaceholderIcon className="size-8" aria-hidden="true" />
                        <span className="text-xs font-medium uppercase tracking-wider">Foto folgt</span>
                    </div>
                )}
            </button>

            <CardHeader className="pb-3">
                <CardTitle className="font-serif text-xl leading-snug md:text-2xl">{room.name}</CardTitle>
            </CardHeader>

            <CardContent className="flex grow flex-col gap-3 pb-4">
                <p className="text-sm leading-relaxed text-neutral-700 md:text-base">{room.shortDescription}</p>

                {(!isEmptyString(room.capacitySummary) || !isEmptyString(room.startingPriceLabel)) && (
                    <div className="mt-auto flex flex-wrap gap-2 pt-1">
                        {!isEmptyString(room.capacitySummary) && (
                            <Badge variant="secondary" className="font-normal">
                                {room.capacitySummary}
                            </Badge>
                        )}
                        {!isEmptyString(room.startingPriceLabel) && (
                            <Badge variant="outline" className="border-neutral-300 font-medium">
                                {room.startingPriceLabel}
                            </Badge>
                        )}
                    </div>
                )}
            </CardContent>

            <CardFooter className="flex flex-wrap gap-2 border-t border-neutral-200 bg-neutral-50/70 px-4 py-3.5 sm:px-5 xl:px-6">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onSelect(room)}
                    className="flex-1 rounded-none border-black bg-white text-sm text-black hover:bg-neutral-100"
                >
                    Details &amp; Preise
                </Button>
                {isBookable && (
                    <Button asChild size="sm" className="flex-1 gap-1.5 rounded-none text-sm">
                        <Link href={buildRoomRequestHref(room)}>
                            Anfragen
                            <LuArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                    </Button>
                )}
            </CardFooter>
        </Card>
    );
};

const RoomOverviewBlock = ({ publicSpacesHeadline, rooms }: RoomOverviewBlockProps): ReactElement | null => {
    const [selectedRoom, setSelectedRoom] = useState<RoomItem | null>(null);

    if (!rooms || rooms.length === 0) {
        return null;
    }

    const bookableRooms = rooms.filter((room) => room.kind !== 'publicSpace');
    const publicSpaces = rooms.filter((room) => room.kind === 'publicSpace');

    return (
        <ContentWrapper className="my-6 md:my-10">
            {bookableRooms.length > 0 && (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {bookableRooms.map((room, index) => (
                        <RoomCard key={room.id ?? `${room.name}-${index}`} room={room} onSelect={setSelectedRoom} />
                    ))}
                </div>
            )}

            {publicSpaces.length > 0 && (
                <section className={cn(bookableRooms.length > 0 && 'mt-12')}>
                    {!isEmptyString(publicSpacesHeadline) && (
                        <h3 className="mb-5 font-serif text-xl leading-tight md:text-2xl">{publicSpacesHeadline}</h3>
                    )}
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        {publicSpaces.map((room, index) => (
                            <RoomCard key={room.id ?? `${room.name}-${index}`} room={room} onSelect={setSelectedRoom} />
                        ))}
                    </div>
                </section>
            )}

            <RoomDetailDialog room={selectedRoom} onOpenChange={(open) => !open && setSelectedRoom(null)} />
        </ContentWrapper>
    );
};

export default RoomOverviewBlock;
