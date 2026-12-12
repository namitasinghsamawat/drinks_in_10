const Seller = require("../models/Seller");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

function withoutPassword(doc) {
    const obj = doc.toObject();
    delete obj.password;
    return obj;
}

async function registerSeller(req, res) {
    try {
        const {
            name,
            email,
            password,
            phone,
            licenseNumber,
            shopName,
            address
        } = req.body;
        // validate fields
        if (
            !name ||
            !email ||
            !password ||
            !phone ||
            !licenseNumber ||
            !shopName ||
            !address
        ) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }
        // email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email)) {
            return res.status(400).json({
                message: "Please enter a valid email address"
            });
        }

        //check email 
        const existingSeller = await Seller.findOne({ email });

        if (existingSeller) {
            return res.status(409).json({
                message: "email already registered"
            });
        }

        //password validation
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

        if (!passwordRegex.test(password)) {
            return res.status(400).json({
                message: "Password must be at least 8 characters and contain uppercase, lowercase and a number"
            });
        }

        // phone validation 
        const phoneRegex = /^[6-9][0-9]{9}$/;

        if (!phoneRegex.test(phone)) {
            return res.status(400).json({
                message: "Please enter a valid phone number"
            });
        }

        const licenseRegex = /^[A-Za-z0-9\/-]{5,50}$/;


        // license number validation
        if (!licenseRegex.test(licenseNumber)) {
            return res.status(400).json({
                message: "Please enter a valid license number"
            });
        }
        // hash password
        const hashPassword = await bcrypt.hash(password, 10);

        // create user
        const seller = await Seller.create({
            name,
            email,
            password: hashPassword,
            phone,
            licenseNumber,
            shopName,
            address,
            role: "seller",
            status: "pending"
        });
        return res.status(201).json({
            message: "Seller registered successfully",
            seller: withoutPassword(seller)
        });


    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
}
async function updateDeliveryPincodes(req, res) {
    try {
        const { deliveryPincodes } = req.body;

        if (!Array.isArray(deliveryPincodes)) {
            return res.status(400).json({
                message: "Delivery pincodes must be provided as a list"
            });
        }

        const normalizedPincodes = [
            ...new Set(
                deliveryPincodes.map((pincode) =>
                    typeof pincode === "string" ? pincode.trim() : ""
                )
            )
        ];

        if (normalizedPincodes.some((pincode) => !/^[1-9]\d{5}$/.test(pincode))) {
            return res.status(400).json({
                message: "Each delivery pincode must be a valid 6-digit pincode"
            });
        }

        const seller = await Seller.findById(req.user.id);

        if (!seller) {
            return res.status(404).json({
                message: "Seller not found"
            });
        }

        seller.deliveryPincodes = normalizedPincodes;
        await seller.save();

        return res.status(200).json({
            message: "Delivery pincodes updated",
            deliveryPincodes: seller.deliveryPincodes
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
}

async function getDeliveryPincodes(req, res) {
    try {
        const seller = await Seller.findById(req.user.id).select("deliveryPincodes");

        if (!seller) {
            return res.status(404).json({
                message: "Seller not found"
            });
        }

        return res.status(200).json({
            deliveryPincodes: seller.deliveryPincodes || []
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
}

async function loginSeller(req, res) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const seller = await Seller.findOne({ email });

        if (!seller) {
            return res.status(401).json({
                message: "Invalid id or password"
            });
        }

        const isMatch = await bcrypt.compare(password, seller.password);

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        if (seller.role !== "admin" && seller.status !== "approved") {
            return res.status(403).json({
                message: seller.status === "rejected"
                    ? "Your seller account was rejected"
                    : "Your seller account is pending approval"
            });
        }

        const token = jwt.sign(
            {
                id: seller._id,
                role: seller.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.status(200).json({
            message: "login successfull",
            token: token
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
}

module.exports = {
    registerSeller,
    loginSeller,
    updateDeliveryPincodes,
    getDeliveryPincodes
};