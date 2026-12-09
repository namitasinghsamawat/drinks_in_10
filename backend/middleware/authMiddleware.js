const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return res.status(401).json({
            message: "access denied. no token provided."
        });
    }
    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(
            token, 
            process.env.JWT_SECRET
        );
        // console.log("DECODED JWT:",decoded);

        if (!decoded.exp) {
            return res.status(401).json({
                message: "Invalid or expired token."
            });
        }

        req.user = decoded;
        next();
    } 
    catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token."
        });
    }

};
module.exports = authMiddleware;