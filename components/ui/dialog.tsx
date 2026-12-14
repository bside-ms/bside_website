'use client';

import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Cross2Icon } from '@radix-ui/react-icons';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const DRAG_DISMISS_THRESHOLD_PX = 80;
const DRAG_VELOCITY_MIN_DISTANCE_PX = 48;
const DRAG_DISMISS_VELOCITY_PX_PER_MS = 0.8;
const TAP_MOVEMENT_THRESHOLD_PX = 6;
const DRAG_CLOSE_DURATION_MS = 180;

interface DragState {
    pointerId: number;
    startY: number;
    lastY: number;
    lastTime: number;
    maxDeltaY: number;
    velocityY: number;
}

const mergeRefs = <T,>(...refs: Array<React.Ref<T> | undefined>): React.RefCallback<T> => {
    return (value) => {
        for (const ref of refs) {
            if (typeof ref === 'function') {
                ref(value);
            } else if (ref) {
                (ref as React.MutableRefObject<T | null>).current = value;
            }
        }
    };
};

const useSheetDragToDismiss = (enabled: boolean, onDismiss: () => void) => {
    const [dragOffset, setDragOffset] = React.useState(0);
    const [isDragging, setIsDragging] = React.useState(false);
    const [isSnappingBack, setIsSnappingBack] = React.useState(false);
    const [isClosingByDrag, setIsClosingByDrag] = React.useState(false);

    const contentRef = React.useRef<HTMLDivElement | null>(null);
    const closeTimerRef = React.useRef<number | null>(null);
    const snapTimerRef = React.useRef<number | null>(null);
    const dragStateRef = React.useRef<DragState | null>(null);
    const suppressClickRef = React.useRef(false);

    const clearTimers = React.useCallback(() => {
        if (closeTimerRef.current !== null) {
            window.clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
        if (snapTimerRef.current !== null) {
            window.clearTimeout(snapTimerRef.current);
            snapTimerRef.current = null;
        }
    }, []);

    const resetDragState = React.useCallback(() => {
        clearTimers();
        dragStateRef.current = null;
        suppressClickRef.current = false;
        setDragOffset(0);
        setIsDragging(false);
        setIsSnappingBack(false);
        setIsClosingByDrag(false);
    }, [clearTimers]);

    React.useEffect(() => clearTimers, [clearTimers]);

    const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>): void => {
        if (!enabled || event.button !== 0 || isClosingByDrag) {
            return;
        }
        suppressClickRef.current = false;
        event.currentTarget.setPointerCapture(event.pointerId);
        dragStateRef.current = {
            pointerId: event.pointerId,
            startY: event.clientY,
            lastY: event.clientY,
            lastTime: event.timeStamp,
            maxDeltaY: 0,
            velocityY: 0,
        };
        setIsDragging(true);
    };

    const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>): void => {
        const state = dragStateRef.current;
        if (!state || state.pointerId !== event.pointerId) {
            return;
        }
        const dt = event.timeStamp - state.lastTime;
        if (dt > 0) {
            state.velocityY = (event.clientY - state.lastY) / dt;
        }
        state.lastY = event.clientY;
        state.lastTime = event.timeStamp;
        const deltaY = Math.max(0, event.clientY - state.startY);
        state.maxDeltaY = Math.max(state.maxDeltaY, Math.abs(event.clientY - state.startY));
        setDragOffset(deltaY);
    };

    const finishDrag = (event: React.PointerEvent<HTMLButtonElement>, cancelled: boolean): void => {
        const state = dragStateRef.current;
        if (!state || state.pointerId !== event.pointerId) {
            return;
        }
        dragStateRef.current = null;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
        setIsDragging(false);

        if (cancelled) {
            setDragOffset(0);
            setIsSnappingBack(false);
            return;
        }

        suppressClickRef.current = true;

        const totalDelta = event.clientY - state.startY;
        if (state.maxDeltaY < TAP_MOVEMENT_THRESHOLD_PX && Math.abs(totalDelta) < TAP_MOVEMENT_THRESHOLD_PX) {
            setDragOffset(0);
            setIsSnappingBack(false);
            onDismiss();
            return;
        }

        const sheetHeight = contentRef.current?.offsetHeight ?? 0;
        const threshold = sheetHeight > 0 ? Math.min(DRAG_DISMISS_THRESHOLD_PX, sheetHeight * 0.25) : DRAG_DISMISS_THRESHOLD_PX;
        const isFastFlick = totalDelta >= DRAG_VELOCITY_MIN_DISTANCE_PX && state.velocityY >= DRAG_DISMISS_VELOCITY_PX_PER_MS;
        if (totalDelta >= threshold || isFastFlick) {
            setIsSnappingBack(false);
            setIsClosingByDrag(true);
            closeTimerRef.current = window.setTimeout(() => {
                closeTimerRef.current = null;
                onDismiss();
            }, DRAG_CLOSE_DURATION_MS);
            return;
        }

        setIsSnappingBack(true);
        setDragOffset(0);
        snapTimerRef.current = window.setTimeout(() => {
            snapTimerRef.current = null;
            setIsSnappingBack(false);
        }, DRAG_CLOSE_DURATION_MS);
    };

    const onLostPointerCapture = (): void => {
        if (!dragStateRef.current) {
            return;
        }
        dragStateRef.current = null;
        setIsDragging(false);
        setDragOffset(0);
        setIsSnappingBack(false);
    };

    const onClick = (): void => {
        if (suppressClickRef.current) {
            suppressClickRef.current = false;
            return;
        }
        onDismiss();
    };

    const dragStyle: React.CSSProperties | undefined = !enabled
        ? undefined
        : isClosingByDrag
          ? {
                transform: 'translateY(100%)',
                transition: `transform ${DRAG_CLOSE_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
            }
          : isDragging || isSnappingBack || dragOffset > 0
            ? {
                  transform: `translateY(${dragOffset}px)`,
                  transition: isDragging ? 'none' : `transform ${DRAG_CLOSE_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
              }
            : undefined;

    return {
        contentRef,
        dragStyle,
        resetDragState,
        handleProps: {
            onPointerDown,
            onPointerMove,
            onPointerUp: (event: React.PointerEvent<HTMLButtonElement>) => finishDrag(event, false),
            onPointerCancel: (event: React.PointerEvent<HTMLButtonElement>) => finishDrag(event, true),
            onLostPointerCapture,
            onClick,
        },
    };
};

const Dialog = DialogPrimitive.Root;

const DialogTrigger = DialogPrimitive.Trigger;

const DialogPortal = DialogPrimitive.Portal;

const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
    React.ElementRef<typeof DialogPrimitive.Overlay>,
    React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
    <DialogPrimitive.Overlay
        ref={ref}
        className={cn(
            'fixed inset-0 z-[70] overflow-hidden overscroll-contain bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
            className,
        )}
        {...props}
    />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const dialogContentVariants = cva(
    'fixed z-[70] overscroll-contain border bg-background duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
    {
        variants: {
            variant: {
                default:
                    'left-1/2 top-1/2 grid w-full max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 p-6 shadow-lg data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg',
                sheet: 'inset-x-0 bottom-0 flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-2xl shadow-xl data-[state=closed]:duration-200 data-[state=open]:duration-200 data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[85dvh] sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:data-[state=closed]:zoom-out-95 sm:data-[state=open]:zoom-in-95 sm:data-[state=closed]:slide-out-to-left-1/2 sm:data-[state=closed]:slide-out-to-top-[48%] sm:data-[state=open]:slide-in-from-left-1/2 sm:data-[state=open]:slide-in-from-top-[48%]',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    },
);

export interface DialogContentProps
    extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>,
        VariantProps<typeof dialogContentVariants> {
    closeLabel?: string;
}

const DialogContent = React.forwardRef<React.ElementRef<typeof DialogPrimitive.Content>, DialogContentProps>(
    ({ className, children, variant = 'default', closeLabel = 'Close', style, onOpenAutoFocus, ...props }, ref) => {
        const isSheet = variant === 'sheet';
        const closeRef = React.useRef<HTMLButtonElement | null>(null);
        const { contentRef, dragStyle, resetDragState, handleProps } = useSheetDragToDismiss(isSheet, () => {
            closeRef.current?.click();
        });

        return (
            <DialogPortal>
                <DialogOverlay />
                <DialogPrimitive.Content
                    ref={mergeRefs(ref, contentRef)}
                    style={dragStyle ? { ...style, ...dragStyle } : style}
                    onOpenAutoFocus={(event) => {
                        resetDragState();
                        onOpenAutoFocus?.(event);
                    }}
                    className={cn(dialogContentVariants({ variant }), className)}
                    {...props}
                >
                    {isSheet && (
                        <button
                            type="button"
                            aria-label={closeLabel}
                            {...handleProps}
                            className="flex cursor-grab touch-none select-none justify-center py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing sm:hidden"
                        >
                            <span className="h-1.5 w-12 rounded-full bg-neutral-300" aria-hidden="true" />
                        </button>
                    )}

                    {children}

                    <DialogPrimitive.Close
                        ref={closeRef}
                        className={
                            isSheet
                                ? 'absolute right-4 top-4 z-10 rounded-full bg-white/90 p-1.5 text-black shadow-sm transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                                : 'absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground'
                        }
                    >
                        <Cross2Icon className="size-4" />
                        <span className="sr-only">{closeLabel}</span>
                    </DialogPrimitive.Close>
                </DialogPrimitive.Content>
            </DialogPortal>
        );
    },
);
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
    <div className={cn('flex flex-col space-y-1.5 text-center sm:text-left', className)} {...props} />
);
DialogHeader.displayName = 'DialogHeader';

const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
    <div className={cn('flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2', className)} {...props} />
);
DialogFooter.displayName = 'DialogFooter';

const DialogTitle = React.forwardRef<
    React.ElementRef<typeof DialogPrimitive.Title>,
    React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
    <DialogPrimitive.Title ref={ref} className={cn('text-lg font-semibold leading-none tracking-tight', className)} {...props} />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
    React.ElementRef<typeof DialogPrimitive.Description>,
    React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
    <DialogPrimitive.Description ref={ref} className={cn('text-sm text-muted-foreground', className)} {...props} />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
    Dialog,
    DialogPortal,
    DialogOverlay,
    DialogTrigger,
    DialogClose,
    DialogContent,
    DialogHeader,
    DialogFooter,
    DialogTitle,
    DialogDescription,
};
