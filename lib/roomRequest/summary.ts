import isEmptyString from '@/lib/common/helper/isEmptyString';
import { roomRequestSteps } from '@/lib/roomRequest/config';
import { getVisibleFields, getVisibleSteps, list, one, pickVisibleValues, tariffLabels } from '@/lib/roomRequest/logic';
import type { FieldConfig, TariffSuggestion, Values } from '@/lib/roomRequest/types';
import type { CreatedTicket } from '@/lib/roomRequest/openProject';

interface SummaryItem {
    label: string;
    value: string;
}

interface SummarySection {
    heading: string;
    items: Array<SummaryItem>;
}

interface EmailLayoutOptions {
    heading: string;
    leadHtml: string;
    sections: Array<SummarySection>;
    highlightSection?: SummarySection;
    highlightWarm?: boolean;
    footerHtml: string;
}

const siteUrl = (isEmptyString(process.env.NEXT_PUBLIC_FRONTEND_URL) ? 'https://b-side.ms' : process.env.NEXT_PUBLIC_FRONTEND_URL).replace(
    /\/+$/,
    '',
);
const headingFont = "'American Typewriter', 'Courier Prime', 'Courier New', Georgia, serif";
const bodyFont = "'Mulish', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const escapeHtml = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const formatHtmlValue = (text: string): string => escapeHtml(text).replace(/\r\n|\r|\n/g, '<br>');

const optionLabel = (field: FieldConfig, value: string): string => field.options?.find((option) => option.value === value)?.label ?? value;

const formatAnswer = (field: FieldConfig, values: Values): string => {
    if (field.type === 'checkbox') {
        return 'Ja';
    }
    if (field.type === 'checkboxes') {
        return list(values, field.id)
            .map((entry) => optionLabel(field, entry))
            .join('; ');
    }
    if (field.type === 'date') {
        const [year, month, day] = one(values, field.id).split('-');
        return `${day}.${month}.${year}`;
    }
    return optionLabel(field, one(values, field.id));
};

const omittedRowTitles = new Set(['contactName', 'billing']);

const fieldTitle = (field: FieldConfig, allFields: Array<FieldConfig>): string => {
    const title =
        field.row !== undefined && !omittedRowTitles.has(field.row)
            ? allFields.find((candidate) => candidate.row === field.row && candidate.rowTitle !== undefined)?.rowTitle
            : undefined;
    return title !== undefined ? `${title}: ${field.label}` : field.label;
};

const buildAnswerSections = (rawValues: Values): Array<SummarySection> => {
    const values = pickVisibleValues(rawValues);
    const sections: Array<SummarySection> = [];
    for (const step of getVisibleSteps(values, roomRequestSteps)) {
        const visibleFields = getVisibleFields(step, values);
        const items: Array<SummaryItem> = [];
        for (const field of visibleFields) {
            if (field.type === 'notice' || field.id === 'privacy' || values[field.id] === undefined) {
                continue;
            }
            const value = formatAnswer(field, values);
            if (value !== '') {
                items.push({ label: fieldTitle(field, visibleFields), value });
            }
        }
        if (items.length > 0) {
            sections.push({ heading: step.title, items });
        }
    }
    return sections;
};

const buildTariffSection = (suggestion: TariffSuggestion): SummarySection => {
    const items: Array<SummaryItem> = [
        { label: 'Tarif', value: tariffLabels[suggestion.tariff] },
        ...suggestion.reasons.map((reason, index) => ({ label: index === 0 ? 'Begründung' : 'Hinweis', value: reason })),
    ];
    if (suggestion.flags.length > 0) {
        items.push({ label: 'Flags', value: suggestion.flags.join(' · ') });
    }
    return { heading: 'Tarif-Vorschlag', items };
};

const renderMarkdown = (sections: Array<SummarySection>): string =>
    sections
        .map((section) => [`## ${section.heading}`, ...section.items.map((item) => `- **${item.label}:** ${item.value}`)].join('\n'))
        .join('\n\n');

const renderPlainText = (sections: Array<SummarySection>, intro?: string): string => {
    const body = sections
        .map((section) => [section.heading, ...section.items.map((item) => `- ${item.label}: ${item.value}`)].join('\n'))
        .join('\n\n');
    return intro !== undefined ? `${intro}\n\n${body}` : body;
};

const renderKeyValueTable = (items: Array<SummaryItem>, borderColor: string): string => {
    const rows = items
        .map(
            (item, index) =>
                `<tr>` +
                `<td style="width:38%;padding:8px 12px 8px 0;vertical-align:top;font-family:${bodyFont};font-size:13px;font-weight:600;color:#52525b;${
                    index < items.length - 1 ? `border-bottom:1px solid ${borderColor};` : ''
                }">${escapeHtml(item.label)}</td>` +
                `<td style="padding:8px 0;vertical-align:top;font-family:${bodyFont};font-size:14px;color:#000000;${
                    index < items.length - 1 ? `border-bottom:1px solid ${borderColor};` : ''
                }">${formatHtmlValue(item.value)}</td>` +
                `</tr>`,
        )
        .join('');
    return `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">${rows}</table>`;
};

const renderEmailLayout = ({
    heading,
    leadHtml,
    sections,
    highlightSection,
    highlightWarm = false,
    footerHtml,
}: EmailLayoutOptions): string => {
    const sectionsHtml = sections
        .map(
            (section) =>
                `<h2 style="margin:26px 0 8px;padding-bottom:6px;font-family:${headingFont};font-size:16px;font-weight:700;color:#000000;border-bottom:2px solid #000000;">${escapeHtml(section.heading)}</h2>` +
                renderKeyValueTable(section.items, '#e4e4e7'),
        )
        .join('');

    const highlightHtml =
        highlightSection !== undefined
            ? `<div style="margin-top:26px;padding:14px 16px;background-color:${
                  highlightWarm ? '#fff7ed' : '#fafafa'
              };border:2px solid ${highlightWarm ? '#f97316' : '#000000'};">` +
              `<h2 style="margin:0 0 8px;font-family:${headingFont};font-size:16px;font-weight:700;color:#000000;">${escapeHtml(highlightSection.heading)}</h2>` +
              renderKeyValueTable(highlightSection.items, highlightWarm ? '#fed7aa' : '#d4d4d8') +
              `</div>`
            : '';

    const escapedSiteUrl = escapeHtml(siteUrl);

    return (
        `<!DOCTYPE html><html lang="de"><head>` +
        `<meta charset="utf-8">` +
        `<meta name="viewport" content="width=device-width,initial-scale=1">` +
        `<meta name="color-scheme" content="light">` +
        `<meta name="supported-color-schemes" content="light">` +
        `<style>` +
        `@font-face{font-family:'American Typewriter';src:url('${escapedSiteUrl}/fonts/American%20Typewriter%20Bold.ttf') format('truetype');font-weight:700;font-style:normal;}` +
        `@font-face{font-family:'Mulish';src:url('${escapedSiteUrl}/fonts/Mulish-Regular.ttf') format('truetype');font-weight:400;font-style:normal;}` +
        `</style></head>` +
        `<body style="margin:0;padding:0;background-color:#f5f5f4;font-family:${bodyFont};color:#000000;line-height:1.55;">` +
        `<div style="margin:0;padding:24px 12px;background-color:#f5f5f4;">` +
        `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;max-width:640px;margin:0 auto;background-color:#ffffff;border:2px solid #000000;border-collapse:collapse;">` +
        `<tr><td style="padding:16px 24px;background-color:#000000;border-bottom:3px solid #f97316;">` +
        `<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;"><tr>` +
        `<td style="vertical-align:middle;padding-right:10px;"><img src="${escapedSiteUrl}/assets/herz-white.png" alt="B-Side" width="24" height="24" style="display:block;width:24px;height:24px;border:0;"></td>` +
        `<td style="vertical-align:middle;font-family:${headingFont};font-size:15px;font-weight:700;letter-spacing:0.04em;color:#ffffff;">B-Side Münster · Raumanfrage</td>` +
        `</tr></table>` +
        `</td></tr>` +
        `<tr><td style="padding:20px 24px 16px;border-bottom:1px solid #000000;">` +
        `<h1 style="margin:0;font-family:${headingFont};font-size:22px;font-weight:700;line-height:1.25;color:#000000;">${escapeHtml(heading)}</h1>` +
        `</td></tr>` +
        `<tr><td style="padding:20px 24px 24px;">${leadHtml}${sectionsHtml}${highlightHtml}</td></tr>` +
        `<tr><td style="padding:14px 24px;background-color:#fafafa;border-top:1px solid #000000;font-family:${bodyFont};font-size:12px;color:#52525b;">${footerHtml}</td></tr>` +
        `</table></div></body></html>`
    );
};

export interface TicketPayload {
    subject: string;
    description: string;
    mailText: string;
    mailHtml: string;
}

/** Formats all answers in form order with the internal tariff suggestion at the end. */
export const buildTicket = (rawValues: Values, suggestion: TariffSuggestion, createdTicket?: CreatedTicket | null): TicketPayload => {
    const values = pickVisibleValues(rawValues);
    const name = `${one(values, 'firstName')} ${one(values, 'lastName')}`.trim();
    const email = one(values, 'email');
    const title = one(values, 'title');
    const who = one(values, 'organisation') !== '' ? one(values, 'organisation') : name;
    const answerSections = buildAnswerSections(values);
    const tariffSection = buildTariffSection(suggestion);

    const openProjectLeadHtml =
        createdTicket !== undefined && createdTicket !== null
            ? `<p style="margin:0 0 8px;font-size:14px;line-height:1.55;color:#000000;">OpenProject-Ticket: <a href="${escapeHtml(createdTicket.url)}" style="color:#000000;font-weight:700;text-decoration:underline;text-underline-offset:3px;">#${createdTicket.id}</a></p>`
            : '';

    const leadHtml =
        `<p style="margin:0 0 8px;font-size:14px;line-height:1.55;color:#000000;">` +
        `Neue Raumanfrage von <strong>${escapeHtml(name)}</strong>` +
        (email !== ''
            ? ` (<a href="mailto:${escapeHtml(email)}" style="color:#000000;text-decoration:underline;text-underline-offset:3px;">${escapeHtml(email)}</a>)`
            : '') +
        `. Mit „Antworten“ schreibt ihr direkt zurück.</p>` +
        openProjectLeadHtml;

    const plainTextIntro =
        createdTicket !== undefined && createdTicket !== null ? `OpenProject-Ticket #${createdTicket.id}: ${createdTicket.url}` : undefined;

    return {
        subject: `Raumanfrage: ${title} (${who})`,
        description: renderMarkdown([...answerSections, tariffSection]),
        mailText: renderPlainText([...answerSections, tariffSection], plainTextIntro),
        mailHtml: renderEmailLayout({
            heading: `${title} (${who})`,
            leadHtml,
            sections: answerSections,
            highlightSection: tariffSection,
            highlightWarm: suggestion.flags.length > 0,
            footerHtml:
                `<a href="${escapeHtml(siteUrl)}" style="color:#000000;font-weight:700;text-decoration:underline;text-underline-offset:3px;">b-side.ms</a>` +
                ` · Antworten geht direkt an die anfragende Person.`,
        }),
    };
};

/** Formats the applicant confirmation copy in form order without internal tariff notes. */
export const buildApplicantCopy = (rawValues: Values, intro: string): { subject: string; text: string; html: string } => {
    const values = pickVisibleValues(rawValues);
    const firstName = one(values, 'firstName');
    const title = one(values, 'title');
    const sections = buildAnswerSections(values);
    const greeting = firstName !== '' ? `Hallo ${firstName},` : 'Hallo zusammen,';

    const leadHtml =
        `<p style="margin:0 0 12px;font-size:14px;line-height:1.55;color:#000000;">${escapeHtml(greeting)}</p>` +
        `<p style="margin:0 0 14px;font-size:14px;line-height:1.55;color:#000000;">${formatHtmlValue(intro)}</p>` +
        `<p style="margin:0 0 4px;font-size:14px;line-height:1.55;color:#52525b;">Hier ist noch einmal eure Anfrage im Überblick:</p>`;

    return {
        subject: title !== '' ? `Eure Raumanfrage bei der B-Side: ${title}` : 'Eure Raumanfrage bei der B-Side',
        text: renderPlainText(sections, `${greeting}\n\n${intro}`),
        html: renderEmailLayout({
            heading: title !== '' ? title : 'Eure Raumanfrage bei der B-Side',
            leadHtml,
            sections,
            footerHtml:
                `Falls ihr noch etwas ergänzen möchtet, antwortet einfach auf diese E-Mail oder schreibt an ` +
                `<a href="mailto:raumanfragen@b-side.ms" style="color:#000000;text-decoration:underline;text-underline-offset:3px;">raumanfragen@b-side.ms</a>` +
                ` · <a href="${escapeHtml(siteUrl)}" style="color:#000000;font-weight:700;text-decoration:underline;text-underline-offset:3px;">b-side.ms</a>`,
        }),
    };
};
