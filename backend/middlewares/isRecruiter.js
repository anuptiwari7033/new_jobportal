import { User } from "../models/user.model.js";
import { serverError } from "../utils/serverError.js";

// Use after isAuthenticated. Hiding recruiter pages in the UI does not stop
// someone from calling the API directly, so the role is checked here too.
const isRecruiter = async (req, res, next) => {
    try {
        const user = await User.findById(req.id).select("role");
        if (user?.role !== "recruiter") {
            return res.status(403).json({
                message: "Only recruiters can do this.",
                success: false,
            });
        }
        next();
    } catch (error) {
        return serverError(res, error);
    }
};

export default isRecruiter;
