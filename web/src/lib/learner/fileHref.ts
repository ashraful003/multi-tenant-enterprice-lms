/** Download URL for a learner resource / generated file. */
export const fileHref = (id: string) => `/api/learner/files/${encodeURIComponent(id)}`;
