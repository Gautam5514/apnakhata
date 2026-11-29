/** Screens a notification may open. Anything else from the server is ignored. */
export const pushDestination = (data) => (/^\/(account|party\/[A-Za-z0-9-]{1,64})$/.test(data?.path || '') ? data.path : null);
