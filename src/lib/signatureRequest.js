// A document can point at a signature request the e-sign service no longer
// has (GET /signature/byid/:id answers 404 "Signature record not found").
// That is not a fault the client can fix, so say so plainly instead of
// "Error loading signature request.".

export const SIGNATURE_GONE = {
  title: "This signature request is no longer available.",
  description:
    "It may have been withdrawn or replaced. Please contact your firm if you still need to sign this document.",
};

export const isSignatureGone = (error) => error?.response?.status === 404;
