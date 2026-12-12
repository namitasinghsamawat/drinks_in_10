const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Seller = require("../models/Seller");

async function restoreStock(items) {
    for (const item of items) {
        await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } }
        );
    }
}

async function placeOrder(req, res) {
    const decremented = [];
    const createdOrderIds = [];

    try {
        const userId = req.user.id;
        const { deliveryAddress, paymentMethod } = req.body;
        const requiredFields = [
            "recipientName",
            "phone",
            "addressLine",
            "city",
            "state",
            "postalCode"
        ];

        if (!deliveryAddress || requiredFields.some((field) =>
            typeof deliveryAddress[field] !== "string" ||
            !deliveryAddress[field].trim()
        )
        ) {
            return res.status(400).json({
                message: "Please provide all delivery address fields"
            });
        }
        const postalCode = deliveryAddress.postalCode.trim();

        if (!/^[1-9]\d{5}$/.test(postalCode)) {
            return res.status(400).json({
                message: "Enter a valid 6-digit pincode"
            });
        }
        if (paymentMethod !== "cod") {
            return res.status(400).json({
                message: "Currently, only cash on delivery is available"
            });
        }

        const cleanDeliveryAddress = Object.fromEntries(
            requiredFields.map((field) => [
                field,
                deliveryAddress[field].trim()
            ])
        );
        const cart = await Cart.findOne({ user: userId });

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({
                message: "Cart is empty"
            });
        }

        const quantityByProduct = new Map();
        for (const item of cart.items) {
            const productId = item.product.toString();
            quantityByProduct.set(
                productId,
                (quantityByProduct.get(productId) || 0) + item.quantity
            );
        }

        const prepared = [];
        for (const [productId, quantity] of quantityByProduct) {
            const product = await Product.findById(productId);

            if (!product) {
                return res.status(404).json({
                    message: "Product not found"
                });
            }

            const seller = await Seller.findById(product.seller).select(
                "status deliveryPincodes"
            );
            if (!seller || seller.status !== "approved") {
                return res.status(400).json({
                    message: `${product.name} is no longer available`
                });
            }
            const sellerPincodes = seller.deliveryPincodes || [];

            if (!sellerPincodes.includes(postalCode)) {
                return res.status(400).json({
                    message: `${product.name} cannot be delivered to pincode ${postalCode}`
                });
            }

            if (quantity > product.stock) {
                return res.status(400).json({
                    message: `Insufficient stock for ${product.name}`
                });
            }

            prepared.push({ product, quantity });
        }

        for (const { product, quantity } of prepared) {
            const updated = await Product.findOneAndUpdate(
                { _id: product._id, stock: { $gte: quantity } },
                { $inc: { stock: -quantity } },
                { returnDocument: "after" }
            );

            if (!updated) {
                const error = new Error(`Insufficient stock for ${product.name}`);
                error.statusCode = 400;
                throw error;
            }

            decremented.push({ id: product._id, quantity });
        }

        const groups = new Map();
        for (const { product, quantity } of prepared) {
            const sellerId = product.seller.toString();
            if (!groups.has(sellerId)) {
                groups.set(sellerId, []);
            }
            groups.get(sellerId).push({
                product: product._id,
                quantity,
                price: product.price
            });
        }

        const orders = [];
        for (const [sellerId, items] of groups) {
            const totalAmount = items.reduce(
                (sum, item) => sum + item.price * item.quantity,
                0
            );
            const order = await Order.create({
                user: userId,
                seller: sellerId,
                items,
                totalAmount,
                deliveryAddress: cleanDeliveryAddress,
                paymentMethod: "cod",
                paymentStatus: "pending"
            });
            createdOrderIds.push(order._id);
            orders.push(order);
        }

        cart.items = [];
        await cart.save();

        return res.status(201).json({
            message: orders.length > 1
                ? "Orders placed successfully"
                : "Order placed successfully",
            count: orders.length,
            orders
        });
    } catch (error) {
        if (createdOrderIds.length > 0) {
            await Order.deleteMany({ _id: { $in: createdOrderIds } });
        }

        for (const item of decremented) {
            await Product.updateOne(
                { _id: item.id },
                { $inc: { stock: item.quantity } }
            );
        }

        if (error.statusCode === 400) {
            return res.status(400).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
}

async function getMyOrders(req, res) {
    try {
        const userId = req.user.id;

        const orders = await Order.find({ user: userId })
            .populate("items.product")
            .populate("seller", "shopName")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Orders fetched successfully",
            count: orders.length,
            orders
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
}

async function cancelOrder(req, res) {
    try {
        const { orderId } = req.params;

        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        if (order.user.toString() !== req.user.id.toString()) {
            return res.status(403).json({
                message: "you are not authorized to cancel the order"
            });
        }

        if (["shipped", "delivered", "cancelled"].includes(order.status)) {
            return res.status(400).json({
                message: `Order cannot be cancelled when status is ${order.status}`
            });
        }

        const cancellable = await Order.findOneAndUpdate(
            {
                _id: orderId,
                status: { $in: ["pending", "confirmed"] }
            },
            { status: "cancelled" },
            { returnDocument: "before" }
        );

        if (!cancellable) {
            return res.status(400).json({
                message: "Order cannot be cancelled"
            });
        }

        await restoreStock(cancellable.items);
        cancellable.status = "cancelled";

        return res.status(200).json({
            message: "Order cancelled successfully",
            order: cancellable
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
}

module.exports = {
    placeOrder,
    getMyOrders,
    cancelOrder
};
