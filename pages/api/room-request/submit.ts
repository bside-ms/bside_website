import type { NextApiRequest, NextApiResponse } from 'next';
import { createTransport } from 'nodemailer';
import isEmptyString from '@/lib/common/helper/isEmptyString';
import validateRealUser from '@/lib/contact/validateRealUser';
import { applicantMailIntro, roomRequestSteps } from '@/lib/roomRequest/config';
import { one, pickVisibleValues, suggestTariff, validateSteps } from '@/lib/roomRequest/logic';
import { createWorkPackage, isOpenProjectConfigured } from '@/lib/roomRequest/openProject';
import { buildApplicantCopy, buildTicket } from '@/lib/roomRequest/summary';
import type { Values } from '@/lib/roomRequest/types';

interface Body {
    values?: unknown;
    'cf-turnstile-response'?: string;
}

/** Accepts only strings and lists of strings, everything else in the body is dropped. */
const sanitizeValues = (raw: Record<string, unknown>): Values => {
    const values: Values = {};
    for (const [key, value] of Object.entries(raw)) {
        if (typeof value === 'string') {
            values[key] = value;
        } else if (Array.isArray(value) && value.every((entry) => typeof entry === 'string')) {
            values[key] = value;
        }
    }
    return values;
};

export default async (req: NextApiRequest, res: NextApiResponse): Promise<void> => {
    if (req.method !== 'POST') {
        res.status(405).json({ message: 'Method not allowed.' });
        return;
    }

    const rawBody: unknown = req.body;
    if (rawBody === null || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
        res.status(400).json({ message: 'Bad request. Malformed body.' });
        return;
    }

    const body = rawBody as Body;
    if (
        body.values === undefined ||
        body.values === null ||
        typeof body.values !== 'object' ||
        Array.isArray(body.values) ||
        isEmptyString(body['cf-turnstile-response'])
    ) {
        res.status(400).json({ message: 'Bad request. Malformed body.' });
        return;
    }

    // Validate again on the server and drop everything that is not visible for these answers.
    const submitted = sanitizeValues(body.values as Record<string, unknown>);
    const errors = validateSteps(roomRequestSteps, submitted);
    if (Object.keys(errors).length > 0) {
        res.status(400).json({ message: 'Validation failed.', errors });
        return;
    }
    const values = pickVisibleValues(submitted);

    if (!(await validateRealUser(body['cf-turnstile-response'], req.headers['x-forwarded-for'] as string))) {
        res.status(401).json({ message: 'Unauthorized. Turnstile validation failed.' });
        return;
    }

    if (
        isEmptyString(process.env.MAIL_USER) ||
        isEmptyString(process.env.MAIL_PASS) ||
        isEmptyString(process.env.MAIL_HOST) ||
        isEmptyString(process.env.MAIL_PORT) ||
        isEmptyString(process.env.ROOM_REQUEST_MAIL_TO)
    ) {
        res.status(503).json({ message: 'Service unavailable. Mail configuration not set.' });
        return;
    }

    const showDemo = process.env.ROOM_REQUEST_DEMO === 'true';
    const testPrefix = showDemo ? '[TEST] ' : '';
    const suggestion = suggestTariff(values);
    const draftTicket = buildTicket(values, suggestion);
    const recipient = process.env.ROOM_REQUEST_MAIL_TO;

    // Create the ticket first so the internal mail can link to it, but never block mail delivery if OpenProject fails.
    let created: { id: number; url: string } | null = null;
    if (isOpenProjectConfigured()) {
        try {
            created = await createWorkPackage(`${testPrefix}${draftTicket.subject}`, draftTicket.description);
        } catch (error) {
            console.error('[room-request] OpenProject ticket creation failed:', error);
            created = null;
        }
    }

    const ticket = created !== null ? buildTicket(values, suggestion, created) : draftTicket;

    const transporter = createTransport({
        host: process.env.MAIL_HOST,
        port: Number(process.env.MAIL_PORT),
        auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
        secure: Number(process.env.MAIL_PORT) === 465,
    });

    try {
        await transporter.sendMail({
            from: process.env.MAIL_USER,
            to: recipient,
            replyTo: one(values, 'email'),
            subject: `${testPrefix}[b-side.ms - Raumanfrage] ${ticket.subject}`,
            text: ticket.mailText,
            html: ticket.mailHtml,
        });
    } catch {
        res.status(500).json({ message: 'Internal server error. Failed to send the mail.' });
        return;
    }

    // The applicants always get a copy of their answers, as promised in the confirmation text.
    const applicantCopy = buildApplicantCopy(values, applicantMailIntro);
    try {
        await transporter.sendMail({
            from: process.env.MAIL_USER,
            to: one(values, 'email'),
            subject: `${testPrefix}${applicantCopy.subject}`,
            text: applicantCopy.text,
            html: applicantCopy.html,
        });
    } catch {
        // The request itself is already delivered, so a failing copy is not worth an error.
    }

    res.status(200).json({
        demo: showDemo ? { suggestion, ticket: { created: created !== null, id: created?.id, url: created?.url, ...ticket } } : undefined,
    });
};
