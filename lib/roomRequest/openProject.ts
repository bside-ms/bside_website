import isEmptyString from '@/lib/common/helper/isEmptyString';

export interface CreatedTicket {
    id: number;
    url: string;
}

export const isOpenProjectConfigured = (): boolean =>
    !isEmptyString(process.env.OPENPROJECT_API_TOKEN) && !isEmptyString(process.env.OPENPROJECT_PROJECT);

/**
 * Creates a work package. Needs a token of a dedicated OpenProject user that may only
 * add work packages in the target project. Never use an administrator token here.
 */
export const createWorkPackage = async (subject: string, description: string): Promise<CreatedTicket> => {
    const baseUrl = (process.env.OPENPROJECT_URL ?? 'https://project.b-side.ms').replace(/\/$/, '');
    const project = process.env.OPENPROJECT_PROJECT as string;

    const body: Record<string, unknown> = {
        subject,
        description: { format: 'markdown', raw: description },
    };

    const response = await fetch(`${baseUrl}/api/v3/projects/${encodeURIComponent(project)}/work_packages`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Basic ${Buffer.from(`apikey:${process.env.OPENPROJECT_API_TOKEN}`).toString('base64')}`,
        },
        body: JSON.stringify(body),
    });

    if (response.status !== 201) {
        const detail = await response.text().catch(() => '');
        throw new Error(`OpenProject answered with ${response.status}${detail ? `: ${detail}` : '.'}`);
    }

    const created = (await response.json()) as { id: number };
    return { id: created.id, url: `${baseUrl}/work_packages/${created.id}` };
};
