/** Plain patterns with no dependencies, so the parent pay site (apps/pay) can use the rules without zod. */

/** A UPI ID: name@handle. */
export const VPA_PATTERN = /^[\w.\-]{2,256}@[a-zA-Z][\w.\-]{1,63}$/;
