const Order = require("../models/Order");
const Product = require("../models/Product");

async function getSellerOrders(req, res) {
    try {
        const sellerId = req.user.id;

        const sellerProducts = await Product.find({ seller: sellerId });

        const productIds = sellerProducts.map(product => product._id);

        const orders = await Order.find({
            $or: [
                { seller: sellerId },
                { seller: null, "items.product": { $in: productIds } }
            ]
        }).populate("items.product");

        const visibleOrders = orders.map((order) => {
            const plain = order.toObject();
            if (plain.seller && plain.seller.toString() === sellerId.toString()) {
                return plain;
            }

            plain.items = plain.items.filter((item) => {
                const productId = item.product?._id || item.product;
                return productIds.some((id) => id.toString() === productId?.toString());
            });
            plain.totalAmount = plain.items.reduce(
                (sum, item) => sum + item.price * item.quantity,
                0
            );
            return plain;
        });

        const sellerOrders = visibleOrders.filter((order) => order.items.length > 0);

        return res.status(200).json({
            message: "Seller order fetched successfully",
            count: sellerOrders.length,
            orders: sellerOrders
        });

    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
}

async function updateOrderStatus(req, res) {
    try {
        const { orderId } = req.params;
        const { status } = req.body;

        const validStatuses = [
            "pending",
            "confirmed",
            "shipped",
            "delivered",
            "cancelled"
        ];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid order status"
            });
        }

        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        const sellerId = req.user.id;

        const sellerProducts = await Product.find({
            seller: sellerId
        });

        const productIds = sellerProducts.map(product => product._id);

        const sellerOwnsOrder = order.seller
            ? order.seller.toString() === sellerId.toString()
            : order.items.some(item =>
                productIds.some(productId =>
                    productId.toString() === item.product.toString()
                )
            );

        if (!sellerOwnsOrder) {
            return res.status(403).json({
                message: "You are not authorized to update this order"
            });
        }

        const currentStatus = order.status;

        if (
            (currentStatus === "pending" && !["confirmed", "cancelled"].includes(status)) ||
            (currentStatus === "confirmed" && !["shipped", "cancelled"].includes(status)) ||
            (currentStatus === "shipped" && status !== "delivered") ||
            (currentStatus === "delivered" || currentStatus === "cancelled")
        ) {
            return res.status(400).json({
                message: `Cannot change order status from ${currentStatus} to ${status}`
            });
        }

        const updatedOrder = await Order.findOneAndUpdate(
            { _id: orderId, status: currentStatus },
            { status },
            { returnDocument: "after" }
        );

        if (!updatedOrder) {
            return res.status(400).json({
                message: "Order status has already changed"
            });
        }

        if (status === "cancelled") {
            for (const item of order.items) {
                await Product.updateOne(
                    { _id: item.product },
                    { $inc: { stock: item.quantity } }
                );
            }
        }

        return res.status(200).json({
            message: "Order status updated successfully",
            order: updatedOrder
        });

    } catch (error) {

        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
}

module.exports = {
    getSellerOrders,
    updateOrderStatus
}