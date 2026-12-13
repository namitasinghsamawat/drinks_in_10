const Product = require("../models/Product");
const Seller = require("../models/Seller");

async function getProducts(req, res) {
    try {
        const { pincode } = req.query;

        if (
            typeof pincode !== "string" ||
            !/^[1-9]\d{5}$/.test(pincode)
        ) {
            return res.status(400).json({
                message: "Select a valid delivery pincode"
            });
        }

        const sellerQuery = {
            status: "approved",
            deliveryPincodes: pincode
        };


        const sellers = await Seller.find(sellerQuery).select("_id");
        const products = await Product.find({
            seller: { $in: sellers.map((seller) => seller._id) }
        });

        return res.status(200).json({
            message: "Products fetched successfully",
            count: products.length,
            products
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
}

async function getMyProducts(req, res) {
    try {
        const products = await Product.find({
            seller: req.user.id
        });
        return res.status(200).json({
            message: "Your product fetched successfully",
            count: products.length,
            products
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
}

async function addProducts(req, res) {
    try {
        console.log(req.body);
        const product = { ...req.body, seller: req.user.id };

        if (!product.name) {
            return res.status(400).send("Product name is required");
        }

        if (product.price <= 0) {
            return res.status(400).send("Product price must be greater than 0 ");
        }

        if (product.stock < 0) {
            return res.status(400).send("Product stock is required");
        }

        if (!product.category) {
            return res.status(400).send("Product category is required");
        }

        if (!product.brand) {
            return res.status(400).send("Product brand is required");
        }

        if (!product.volume) {
            return res.status(400).send("Product volume is required");
        }
        const savedProduct = await Product.create(product);

        res.status(201).json({
            message: "product added successfully",
            product: savedProduct
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}

async function getProductById(req, res) {
    try {
        const { pincode } = req.query;

        if (
            typeof pincode !== "string" ||
            !/^[1-9]\d{5}$/.test(pincode)
        ) {
            return res.status(400).json({
                message: "Enter a valid 6-digit pincode"
            });
        }

        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        const seller = await Seller.findById(product.seller).select(
            "status deliveryPincodes"
        );

        if (!seller || seller.status !== "approved") {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        if (!(seller.deliveryPincodes || []).includes(pincode)) {
            return res.status(404).json({
                message: "This product cannot be delivered to this pincode"
            });
        }

        return res.status(200).json(product);
    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
}
async function updateProductById(req, res) {
    try {
        const updatedProduct = await Product.findOneAndUpdate(
            {
                _id: req.params.id,
                seller: req.user.id
            },
            req.body,
            {
                returnDocument: "after"
            }

        );
        if (!updatedProduct) {
            return res.status(404).json({
                message: "product not found"
            });
        }
        res.status(200).json(updatedProduct);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
}
async function deleteProductById(req, res) {
    try {
        const deleteProduct = await Product.findOneAndDelete({
            _id: req.params.id,
            seller: req.user.id
        });

        if (!deleteProduct) {
            return res.status(404).json({
                message: "product not found"
            });
        }
        return res.status(200).json({
            message: "product deleted successfully"
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
}
module.exports = {
    getProducts,
    getMyProducts,
    addProducts,
    getProductById,
    updateProductById,
    deleteProductById
};