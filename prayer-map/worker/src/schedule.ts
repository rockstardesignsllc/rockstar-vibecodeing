import { LADIES_NIGHT, isLadiesNight, type NewPin } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface PinSchedule {
	createdAt: number;
	endsAt: number;
	showsAt: number;
}

/** When a new pin starts, ends and first shows on the map. Ladies Prayer Night pins follow the night, everyone else's start now. */
export function scheduleFor(pin: Pick<NewPin, 'focus' | 'days'>, now: number): PinSchedule {
	if (isLadiesNight(pin.focus)) return { createdAt: LADIES_NIGHT.startsAt, endsAt: LADIES_NIGHT.endsAt, showsAt: LADIES_NIGHT.showsAt };
	return { createdAt: now, endsAt: now + pin.days * DAY_MS, showsAt: now };
}
