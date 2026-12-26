// Log the real error on the server and send the client a safe, consistent reply.
// Without this, a failed request never got a response and the browser kept waiting.
export const serverError = (res, error) => {
    console.error(error);
    if (res.headersSent) return;
    if (error?.name === "CastError") {
        return res.status(400).json({ message: "Invalid id.", success: false });
    }
    if (error?.name === "ValidationError") {
        return res.status(400).json({ message: error.message, success: false });
    }
    return res.status(500).json({ message: "Internal server error", success: false });
};
