const mongoose = require("mongoose");

const sellerSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true
        },
        email: {
            type: String,
            required: true,
            unique: true
        },
        password: {
            type: String,
            required: true
        },
        phone: {
            type: String,
            required: true
        },
        licenseNumber: {
            type: String,
            required: true
        },
        licenseVerified: {
            type: Boolean,
            default: false
        },

        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending"
        },

        rejectionReason: {
            type: String,
            default: null
        },

        shopName: {
            type: String,
            required: true
        },

        address: {
            type: String,
            required: true
        },
        deliveryPincodes: {
            type: [{ type: String, trim: true }],
            default: [],
            validate: {
                validator: (pincodes) =>
                    pincodes.every((pincode) => /^[1-9]\d{5}$/.test(pincode)),
                message: "Delivery pincodes must be valid 6-digit pincodes"
            }
        },

        role: {
            type: String,
            required: true
        }


    }
);

const Seller = mongoose.model("Seller", sellerSchema);

module.exports = Seller;